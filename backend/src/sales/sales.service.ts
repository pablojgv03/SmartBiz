import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SaleStatus } from '@prisma/client';

interface SaleQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: SaleStatus;
  from?: string;
  to?: string;
}

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(businessId: string, dto: CreateSaleDto) {
    if (!dto.items?.length) throw new BadRequestException('La venta debe tener al menos un item');

    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, businessId, isActive: true },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException('Uno o más productos no son válidos');
    }

    const items = dto.items.map((item) => {
      const totalPrice = parseFloat((item.unitPrice * item.quantity).toFixed(2));
      return { ...item, totalPrice };
    });

    const subtotal = items.reduce((sum, i) => sum + i.totalPrice, 0);
    const discount = dto.discount || 0;
    const taxRate = dto.taxRate ?? 0.1;
    const tax = parseFloat(((subtotal - discount) * taxRate).toFixed(2));
    const total = parseFloat((subtotal - discount + tax).toFixed(2));

    const count = await this.prisma.sale.count({ where: { businessId } });
    const reference = `VTA-${String(count + 1).padStart(6, '0')}`;

    const sale = await this.prisma.sale.create({
      data: {
        reference,
        businessId,
        customerId: dto.customerId || null,
        subtotal,
        tax,
        discount,
        total,
        notes: dto.notes,
        soldAt: dto.soldAt ? new Date(dto.soldAt) : new Date(),
        items: { create: items },
      },
      include: {
        items: { include: { product: { select: { name: true, sku: true } } } },
        customer: { select: { firstName: true, lastName: true } },
      },
    });

    if (dto.customerId) {
      await this.prisma.customer.update({
        where: { id: dto.customerId },
        data: {
          totalOrders: { increment: 1 },
          totalSpent: { increment: total },
        },
      });
    }

    return sale;
  }

  async findAll(businessId: string, query: SaleQuery) {
    const { page = 1, limit = 20, search, status, from, to } = query;
    const skip = (page - 1) * limit;

    const where = {
      businessId,
      ...(status && { status }),
      ...(from || to
        ? {
            soldAt: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to) }),
            },
          }
        : {}),
      ...(search && {
        OR: [
          { reference: { contains: search, mode: 'insensitive' as const } },
          { customer: { firstName: { contains: search, mode: 'insensitive' as const } } },
        ],
      }),
    };

    const [items, total] = await Promise.all([
      this.prisma.sale.findMany({
        where,
        skip,
        take: limit,
        orderBy: { soldAt: 'desc' },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true } },
          items: {
            include: { product: { select: { name: true } } },
          },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.sale.count({ where }),
    ]);

    return {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(businessId: string, id: string) {
    const sale = await this.prisma.sale.findFirst({
      where: { id, businessId },
      include: {
        items: { include: { product: true } },
        customer: true,
      },
    });

    if (!sale) throw new NotFoundException('Venta no encontrada');
    return sale;
  }

  async cancel(businessId: string, id: string) {
    const sale = await this.findOne(businessId, id);
    if (sale.status === 'CANCELLED') throw new BadRequestException('La venta ya está cancelada');

    const updated = await this.prisma.sale.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    if (sale.customerId) {
      await this.prisma.customer.update({
        where: { id: sale.customerId },
        data: {
          totalOrders: { decrement: 1 },
          totalSpent: { decrement: parseFloat(sale.total.toString()) },
        },
      });
    }

    return updated;
  }
}
