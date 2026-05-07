import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardKpis(businessId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [currentMonthSales, lastMonthSales, yearSales, totalCustomers, activeProducts, recentSales] =
      await Promise.all([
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
        this.prisma.sale.aggregate({
          where: { businessId, status: 'COMPLETED', soldAt: { gte: startOfYear } },
          _sum: { total: true },
          _count: true,
        }),
        this.prisma.customer.count({ where: { businessId, isActive: true } }),
        this.prisma.product.count({ where: { businessId, isActive: true } }),
        this.prisma.sale.findMany({
          where: { businessId, status: 'COMPLETED' },
          take: 5,
          orderBy: { soldAt: 'desc' },
          include: {
            customer: { select: { firstName: true, lastName: true } },
            _count: { select: { items: true } },
          },
        }),
      ]);

    const currentRevenue = Number(currentMonthSales._sum.total || 0);
    const lastRevenue = Number(lastMonthSales._sum.total || 0);
    const revenueGrowth = lastRevenue > 0 ? ((currentRevenue - lastRevenue) / lastRevenue) * 100 : 0;

    const currentCount = currentMonthSales._count;
    const lastCount = lastMonthSales._count;
    const salesGrowth = lastCount > 0 ? ((currentCount - lastCount) / lastCount) * 100 : 0;

    const avgTicketCurrent = currentCount > 0 ? currentRevenue / currentCount : 0;
    const avgTicketLast = lastCount > 0 ? lastRevenue / lastCount : 0;
    const avgTicketGrowth = avgTicketLast > 0 ? ((avgTicketCurrent - avgTicketLast) / avgTicketLast) * 100 : 0;

    return {
      revenue: {
        current: currentRevenue,
        previous: lastRevenue,
        growth: parseFloat(revenueGrowth.toFixed(1)),
        yearly: Number(yearSales._sum.total || 0),
      },
      sales: {
        current: currentCount,
        previous: lastCount,
        growth: parseFloat(salesGrowth.toFixed(1)),
        yearly: yearSales._count,
      },
      avgTicket: {
        current: parseFloat(avgTicketCurrent.toFixed(2)),
        previous: parseFloat(avgTicketLast.toFixed(2)),
        growth: parseFloat(avgTicketGrowth.toFixed(1)),
      },
      customers: { total: totalCustomers },
      products: { active: activeProducts },
      recentSales,
    };
  }

  async getRevenueChart(businessId: string, period: 'week' | 'month' | 'year' = 'month') {
    const now = new Date();
    let startDate: Date;
    let groupBy: 'day' | 'week' | 'month';

    if (period === 'week') {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 6);
      groupBy = 'day';
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      groupBy = 'day';
    } else {
      startDate = new Date(now.getFullYear(), 0, 1);
      groupBy = 'month';
    }

    const sales = await this.prisma.sale.findMany({
      where: { businessId, status: 'COMPLETED', soldAt: { gte: startDate } },
      select: { total: true, soldAt: true },
      orderBy: { soldAt: 'asc' },
    });

    const grouped = new Map<string, { revenue: number; count: number }>();

    for (const sale of sales) {
      let key: string;
      if (groupBy === 'day') {
        key = sale.soldAt.toISOString().split('T')[0];
      } else {
        key = `${sale.soldAt.getFullYear()}-${String(sale.soldAt.getMonth() + 1).padStart(2, '0')}`;
      }

      const existing = grouped.get(key) || { revenue: 0, count: 0 };
      grouped.set(key, {
        revenue: parseFloat((existing.revenue + Number(sale.total)).toFixed(2)),
        count: existing.count + 1,
      });
    }

    return Array.from(grouped.entries()).map(([date, data]) => ({
      date,
      revenue: data.revenue,
      sales: data.count,
    }));
  }

  async getTopProducts(businessId: string, limit = 10) {
    const result = await this.prisma.saleItem.groupBy({
      by: ['productId'],
      where: {
        sale: { businessId, status: 'COMPLETED' },
      },
      _sum: { totalPrice: true, quantity: true },
      _count: true,
      orderBy: { _sum: { totalPrice: 'desc' } },
      take: limit,
    });

    const productIds = result.map((r) => r.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, category: true, price: true },
    });

    return result.map((r) => {
      const product = products.find((p) => p.id === r.productId);
      return {
        product,
        totalRevenue: Number(r._sum.totalPrice || 0),
        totalQuantity: r._sum.quantity || 0,
        totalOrders: r._count,
      };
    });
  }

  async getSalesByDayOfWeek(businessId: string) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const sales = await this.prisma.sale.findMany({
      where: { businessId, status: 'COMPLETED', soldAt: { gte: thirtyDaysAgo } },
      select: { total: true, soldAt: true },
    });

    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const grouped = new Array(7).fill(null).map((_, i) => ({
      day: days[i],
      revenue: 0,
      count: 0,
    }));

    for (const sale of sales) {
      const dayIndex = sale.soldAt.getDay();
      grouped[dayIndex].revenue = parseFloat((grouped[dayIndex].revenue + Number(sale.total)).toFixed(2));
      grouped[dayIndex].count++;
    }

    return grouped;
  }

  async getSalesByHour(businessId: string) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const sales = await this.prisma.sale.findMany({
      where: { businessId, status: 'COMPLETED', soldAt: { gte: thirtyDaysAgo } },
      select: { total: true, soldAt: true },
    });

    const grouped = new Array(24).fill(null).map((_, i) => ({
      hour: i,
      label: `${String(i).padStart(2, '0')}:00`,
      revenue: 0,
      count: 0,
    }));

    for (const sale of sales) {
      const hour = sale.soldAt.getHours();
      grouped[hour].revenue = parseFloat((grouped[hour].revenue + Number(sale.total)).toFixed(2));
      grouped[hour].count++;
    }

    return grouped.filter((h) => h.count > 0);
  }
}
