import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InsightType, InsightSeverity } from '@prisma/client';

@Injectable()
export class InsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(businessId: string, unreadOnly = false) {
    return this.prisma.insight.findMany({
      where: {
        businessId,
        ...(unreadOnly ? { isRead: false } : {}),
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  async markAsRead(businessId: string, id: string) {
    return this.prisma.insight.updateMany({
      where: { id, businessId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(businessId: string) {
    return this.prisma.insight.updateMany({
      where: { businessId, isRead: false },
      data: { isRead: true },
    });
  }

  async generate(businessId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [currentMonth, lastMonth, lowStockProducts, topProduct, salesByDay] = await Promise.all([
      this.prisma.sale.aggregate({
        where: { businessId, status: 'COMPLETED', soldAt: { gte: startOfMonth } },
        _sum: { total: true },
        _count: true,
      }),
      this.prisma.sale.aggregate({
        where: { businessId, status: 'COMPLETED', soldAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
        _sum: { total: true },
        _count: true,
      }),
      this.prisma.product.findMany({
        where: { businessId, isActive: true, stock: { lte: this.prisma.product.fields.minStock as unknown as number } },
        select: { name: true, stock: true, minStock: true },
        take: 5,
      }),
      this.prisma.saleItem.groupBy({
        by: ['productId'],
        where: { sale: { businessId, status: 'COMPLETED', soldAt: { gte: thirtyDaysAgo } } },
        _sum: { totalPrice: true },
        orderBy: { _sum: { totalPrice: 'desc' } },
        take: 1,
      }),
      this.prisma.sale.findMany({
        where: { businessId, status: 'COMPLETED', soldAt: { gte: thirtyDaysAgo } },
        select: { soldAt: true, total: true },
      }),
    ]);

    const newInsights: Array<{
      type: InsightType;
      severity: InsightSeverity;
      title: string;
      message: string;
      data?: object;
    }> = [];

    // Revenue trend insight
    const currentRevenue = Number(currentMonth._sum.total || 0);
    const lastRevenue = Number(lastMonth._sum.total || 0);
    if (lastRevenue > 0) {
      const growth = ((currentRevenue - lastRevenue) / lastRevenue) * 100;
      const isPositive = growth > 0;

      newInsights.push({
        type: 'TREND',
        severity: isPositive ? 'SUCCESS' : 'WARNING',
        title: isPositive ? `Ventas al alza: +${growth.toFixed(1)}%` : `Ventas en descenso: ${growth.toFixed(1)}%`,
        message: isPositive
          ? `Tus ventas este mes son €${currentRevenue.toFixed(2)}, un ${growth.toFixed(1)}% más que el mes anterior (€${lastRevenue.toFixed(2)}).`
          : `Tus ventas este mes (€${currentRevenue.toFixed(2)}) han bajado un ${Math.abs(growth).toFixed(1)}% respecto al mes anterior.`,
        data: { growth: parseFloat(growth.toFixed(1)), currentRevenue, lastRevenue },
      });
    }

    // Best day of week
    const dayTotals = new Array(7).fill(0).map(() => ({ revenue: 0, count: 0 }));
    const dayNames = ['Domingos', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábados'];
    for (const sale of salesByDay) {
      const day = sale.soldAt.getDay();
      dayTotals[day].revenue += Number(sale.total);
      dayTotals[day].count++;
    }
    const bestDayIndex = dayTotals.reduce((best, curr, i) => (curr.revenue > dayTotals[best].revenue ? i : best), 0);
    const totalRevenue = dayTotals.reduce((sum, d) => sum + d.revenue, 0);
    const bestDayPercent = totalRevenue > 0 ? (dayTotals[bestDayIndex].revenue / totalRevenue) * 100 : 0;

    if (bestDayPercent > 0) {
      newInsights.push({
        type: 'RECOMMENDATION',
        severity: 'INFO',
        title: `Mejor día: ${dayNames[bestDayIndex]}`,
        message: `Los ${dayNames[bestDayIndex]} concentran el ${bestDayPercent.toFixed(0)}% de tus ingresos semanales. Asegúrate de tener el equipo y stock preparados.`,
        data: { bestDay: dayNames[bestDayIndex], percentage: parseFloat(bestDayPercent.toFixed(1)) },
      });
    }

    // Low stock alert
    const lowStock = await this.prisma.product.findMany({
      where: {
        businessId,
        isActive: true,
        stock: { lte: 10 },
        minStock: { lte: 10 },
      },
      select: { name: true, stock: true },
      take: 5,
    });

    if (lowStock.length > 0) {
      const names = lowStock.map((p) => p.name).join(', ');
      newInsights.push({
        type: 'ALERT',
        severity: 'WARNING',
        title: `Stock bajo en ${lowStock.length} producto${lowStock.length > 1 ? 's' : ''}`,
        message: `Los siguientes productos tienen stock reducido: ${names}. Considera realizar un pedido pronto.`,
        data: { products: lowStock },
      });
    }

    // Top product insight
    if (topProduct.length > 0 && totalRevenue > 0) {
      const topProductData = topProduct[0];
      const productInfo = await this.prisma.product.findUnique({
        where: { id: topProductData.productId },
        select: { name: true, price: true, cost: true },
      });

      if (productInfo) {
        const productRevenue = Number(topProductData._sum.totalPrice || 0);
        const share = (productRevenue / totalRevenue) * 100;
        const margin = productInfo.cost
          ? ((Number(productInfo.price) - Number(productInfo.cost)) / Number(productInfo.price)) * 100
          : null;

        newInsights.push({
          type: 'RECOMMENDATION',
          severity: 'SUCCESS',
          title: `Producto estrella: ${productInfo.name}`,
          message:
            `"${productInfo.name}" representa el ${share.toFixed(0)}% de tus ingresos este mes` +
            (margin ? ` con un margen del ${margin.toFixed(0)}%.` : '.'),
          data: { productName: productInfo.name, revenueShare: parseFloat(share.toFixed(1)), margin },
        });
      }
    }

    // Deactivate old auto-generated insights
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + 7);

    const created = await Promise.all(
      newInsights.map((insight) =>
        this.prisma.insight.create({
          data: { ...insight, businessId, expiresAt },
        }),
      ),
    );

    return { generated: created.length, insights: created };
  }
}
