import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface UpdateBusinessDto {
  name?: string;
  description?: string;
  industry?: string;
  currency?: string;
  phone?: string;
  address?: string;
  city?: string;
  website?: string;
  logoUrl?: string;
}

@Injectable()
export class BusinessService {
  constructor(private readonly prisma: PrismaService) {}

  async findByOwner(userId: string) {
    const business = await this.prisma.business.findUnique({
      where: { ownerId: userId },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    return business;
  }

  async update(businessId: string, userId: string, dto: UpdateBusinessDto) {
    const business = await this.prisma.business.findUnique({ where: { id: businessId } });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (business.ownerId !== userId) throw new ForbiddenException('Sin permisos para modificar este negocio');

    return this.prisma.business.update({ where: { id: businessId }, data: dto });
  }
}
