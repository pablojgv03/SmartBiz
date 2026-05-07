import { PrismaClient, SaleStatus } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const PRODUCTS = [
  { name: 'Café Espresso', category: 'Bebidas', price: 1.8, cost: 0.4, sku: 'BEB-001' },
  { name: 'Café con Leche', category: 'Bebidas', price: 2.2, cost: 0.5, sku: 'BEB-002' },
  { name: 'Cappuccino', category: 'Bebidas', price: 2.5, cost: 0.6, sku: 'BEB-003' },
  { name: 'Té Verde', category: 'Bebidas', price: 2.0, cost: 0.3, sku: 'BEB-004' },
  { name: 'Zumo de Naranja', category: 'Bebidas', price: 3.0, cost: 0.8, sku: 'BEB-005' },
  { name: 'Croissant', category: 'Bollería', price: 2.0, cost: 0.7, sku: 'BOL-001' },
  { name: 'Napolitana Chocolate', category: 'Bollería', price: 2.2, cost: 0.75, sku: 'BOL-002' },
  { name: 'Tostada con Mantequilla', category: 'Desayunos', price: 1.5, cost: 0.4, sku: 'DES-001' },
  { name: 'Tostada con Tomate', category: 'Desayunos', price: 2.0, cost: 0.5, sku: 'DES-002' },
  { name: 'Bocadillo Jamón', category: 'Bocadillos', price: 4.5, cost: 1.8, sku: 'BOC-001' },
  { name: 'Bocadillo Mixto', category: 'Bocadillos', price: 4.0, cost: 1.5, sku: 'BOC-002' },
  { name: 'Ensalada César', category: 'Platos', price: 8.5, cost: 3.2, sku: 'PLA-001' },
  { name: 'Tortilla Española', category: 'Platos', price: 3.5, cost: 1.2, sku: 'PLA-002' },
  { name: 'Agua Mineral 50cl', category: 'Bebidas', price: 1.2, cost: 0.3, sku: 'BEB-006' },
  { name: 'Refresco Lata', category: 'Bebidas', price: 2.0, cost: 0.5, sku: 'BEB-007' },
];

const CUSTOMERS = [
  { firstName: 'María', lastName: 'García López', email: 'maria.garcia@email.com', phone: '611234567', city: 'Madrid' },
  { firstName: 'Carlos', lastName: 'Martínez Ruiz', email: 'carlos.martinez@email.com', phone: '622345678', city: 'Madrid' },
  { firstName: 'Ana', lastName: 'Rodríguez Sánchez', email: 'ana.rodriguez@email.com', phone: '633456789', city: 'Alcalá' },
  { firstName: 'Luis', lastName: 'Fernández Torres', email: 'luis.fernandez@email.com', phone: '644567890', city: 'Madrid' },
  { firstName: 'Carmen', lastName: 'López Jiménez', email: 'carmen.lopez@email.com', phone: '655678901', city: 'Madrid' },
  { firstName: 'Miguel', lastName: 'Sánchez Pérez', email: 'miguel.sanchez@email.com', phone: '666789012', city: 'Getafe' },
  { firstName: 'Laura', lastName: 'Pérez González', email: 'laura.perez@email.com', phone: '677890123', city: 'Leganés' },
  { firstName: 'David', lastName: 'González Moreno', email: 'david.gonzalez@email.com', phone: '688901234', city: 'Madrid' },
  { firstName: 'Elena', lastName: 'Moreno Muñoz', email: 'elena.moreno@email.com', phone: '699012345', city: 'Madrid' },
  { firstName: 'Pablo', lastName: 'Jiménez Álvarez', email: 'pablo.jimenez@email.com', phone: '600123456', city: 'Pozuelo' },
  { firstName: 'Sofía', lastName: 'Álvarez Romero', email: 'sofia.alvarez@email.com', phone: '601234567', city: 'Madrid' },
  { firstName: 'Javier', lastName: 'Romero Gutiérrez', email: 'javier.romero@email.com', phone: '602345678', city: 'Madrid' },
  { firstName: 'Marta', lastName: 'Gutiérrez Díaz', email: 'marta.gutierrez@email.com', phone: '603456789', city: 'Alcorcón' },
  { firstName: 'Roberto', lastName: 'Díaz Navarro', email: 'roberto.diaz@email.com', phone: '604567890', city: 'Madrid' },
  { firstName: 'Isabel', lastName: 'Navarro Ramos', email: null, phone: '605678901', city: 'Madrid' },
];

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(2));
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// Daily multiplier to simulate weekly patterns (Tue-Thu peak)
function getDayMultiplier(date: Date): number {
  const day = date.getDay();
  const multipliers = [0.6, 0.9, 1.2, 1.3, 1.1, 1.4, 0.8]; // Sun-Sat
  return multipliers[day];
}

// Monthly trend: gradual growth over time
function getMonthMultiplier(monthsAgo: number): number {
  return 1 - monthsAgo * 0.06;
}

async function main() {
  console.log('Seeding database...');

  await prisma.insight.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.business.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await argon2.hash('password123');

  const user = await prisma.user.create({
    data: {
      email: 'demo@smartbiz.ai',
      passwordHash,
      firstName: 'Alex',
      lastName: 'Rivera',
      role: 'OWNER',
    },
  });

  const business = await prisma.business.create({
    data: {
      name: 'Café Central Madrid',
      slug: 'cafe-central-madrid',
      description: 'Cafetería y restaurante en el corazón de Madrid',
      industry: 'Hostelería',
      currency: 'EUR',
      timezone: 'Europe/Madrid',
      phone: '910 123 456',
      address: 'Calle Mayor 45',
      city: 'Madrid',
      country: 'ES',
      ownerId: user.id,
    },
  });

  const products = await Promise.all(
    PRODUCTS.map((p) =>
      prisma.product.create({
        data: {
          ...p,
          price: p.price,
          cost: p.cost,
          stock: randomBetween(20, 150),
          minStock: 10,
          businessId: business.id,
          isActive: true,
        },
      }),
    ),
  );

  const customers = await Promise.all(
    CUSTOMERS.map((c) =>
      prisma.customer.create({
        data: { ...c, businessId: business.id },
      }),
    ),
  );

  // Generate 6 months of sales data with realistic patterns
  const sales: Array<{ id: string; total: number; customerId: string | null }> = [];
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  let saleCounter = 1;

  for (let daysAgo = 180; daysAgo >= 0; daysAgo--) {
    const saleDate = new Date(today);
    saleDate.setDate(saleDate.getDate() - daysAgo);
    saleDate.setHours(0, 0, 0, 0);

    const monthsAgo = Math.floor(daysAgo / 30);
    const dayMultiplier = getDayMultiplier(saleDate);
    const monthMultiplier = getMonthMultiplier(monthsAgo);

    // Base 15-40 sales per day, adjusted by patterns
    const baseSales = randomBetween(15, 40);
    const dailySaleCount = Math.max(1, Math.round(baseSales * dayMultiplier * monthMultiplier));

    for (let i = 0; i < dailySaleCount; i++) {
      const saleHour = randomBetween(7, 21);
      const saleMinute = randomBetween(0, 59);
      const soldAt = new Date(saleDate);
      soldAt.setHours(saleHour, saleMinute, 0, 0);

      const customer = Math.random() > 0.4 ? customers[randomBetween(0, customers.length - 1)] : null;
      const itemCount = randomBetween(1, 4);
      const selectedProducts = [...products].sort(() => Math.random() - 0.5).slice(0, itemCount);

      const items = selectedProducts.map((p) => {
        const quantity = randomBetween(1, 3);
        const unitPrice = parseFloat(p.price.toString());
        return {
          productId: p.id,
          quantity,
          unitPrice,
          totalPrice: parseFloat((unitPrice * quantity).toFixed(2)),
        };
      });

      const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
      const tax = parseFloat((subtotal * 0.1).toFixed(2));
      const discount = Math.random() > 0.85 ? parseFloat((subtotal * randomFloat(0.05, 0.15)).toFixed(2)) : 0;
      const total = parseFloat((subtotal + tax - discount).toFixed(2));

      const statuses: SaleStatus[] = ['COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'PENDING', 'CANCELLED'];
      const status = statuses[randomBetween(0, statuses.length - 1)];

      const sale = await prisma.sale.create({
        data: {
          reference: `VTA-${String(saleCounter).padStart(6, '0')}`,
          status,
          subtotal,
          tax,
          discount,
          total,
          soldAt,
          businessId: business.id,
          customerId: customer?.id ?? null,
          items: { create: items },
        },
      });

      sales.push({ id: sale.id, total, customerId: customer?.id ?? null });
      saleCounter++;
    }
  }

  // Update customer totals
  for (const customer of customers) {
    const customerSales = sales.filter((s) => s.customerId === customer.id);
    const totalSpent = customerSales.reduce((sum, s) => sum + s.total, 0);
    await prisma.customer.update({
      where: { id: customer.id },
      data: {
        totalSpent: parseFloat(totalSpent.toFixed(2)),
        totalOrders: customerSales.length,
      },
    });
  }

  // Generate initial insights
  const insights = [
    {
      type: 'TREND' as const,
      severity: 'SUCCESS' as const,
      title: 'Ventas en tendencia positiva',
      message: 'Tus ventas han aumentado un 14% respecto al mes anterior. El ticket medio ha subido de €12.40 a €14.10.',
      data: { growth: 14, previousAvg: 12.4, currentAvg: 14.1 },
    },
    {
      type: 'RECOMMENDATION' as const,
      severity: 'INFO' as const,
      title: 'Mejor día de la semana: Viernes',
      message: 'Los viernes concentran el 22% de tus ventas semanales. Considera ampliar el equipo ese día para mejorar el servicio.',
      data: { bestDay: 'Viernes', percentage: 22 },
    },
    {
      type: 'ALERT' as const,
      severity: 'WARNING' as const,
      title: 'Stock bajo en 3 productos',
      message: 'Croissant, Napolitana Chocolate y Agua Mineral están por debajo del stock mínimo. Revisar pedido.',
      data: { products: ['Croissant', 'Napolitana Chocolate', 'Agua Mineral 50cl'] },
    },
    {
      type: 'PREDICTION' as const,
      severity: 'INFO' as const,
      title: 'Previsión próxima semana',
      message: 'Basándose en el historial, se esperan entre 180 y 220 ventas la próxima semana con ingresos estimados de €2.800–€3.200.',
      data: { minSales: 180, maxSales: 220, minRevenue: 2800, maxRevenue: 3200 },
    },
    {
      type: 'RECOMMENDATION' as const,
      severity: 'INFO' as const,
      title: 'Producto estrella: Café con Leche',
      message: 'El Café con Leche representa el 18% de tus ingresos. Es tu producto más rentable con un margen del 77%.',
      data: { product: 'Café con Leche', revenueShare: 18, margin: 77 },
    },
  ];

  await Promise.all(
    insights.map((insight) =>
      prisma.insight.create({
        data: { ...insight, businessId: business.id },
      }),
    ),
  );

  const totalSales = sales.length;
  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);

  console.log(`✅ Seed completed:`);
  console.log(`   - 1 user (demo@smartbiz.ai / password123)`);
  console.log(`   - 1 business (${business.name})`);
  console.log(`   - ${products.length} products`);
  console.log(`   - ${customers.length} customers`);
  console.log(`   - ${totalSales} sales over 6 months`);
  console.log(`   - Total revenue: €${totalRevenue.toFixed(2)}`);
  console.log(`   - 5 insights generated`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
