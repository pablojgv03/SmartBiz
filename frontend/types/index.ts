export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  businessId: string;
  avatar?: string;
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  description?: string;
  industry?: string;
  currency: string;
  city?: string;
  logoUrl?: string;
  phone?: string;
  address?: string;
  website?: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  price: number;
  cost?: number;
  stock: number;
  minStock: number;
  category?: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  city?: string;
  totalSpent: number;
  totalOrders: number;
  isActive: boolean;
  createdAt: string;
}

export interface SaleItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  product?: { name: string; sku?: string };
}

export interface Sale {
  id: string;
  reference: string;
  status: 'COMPLETED' | 'PENDING' | 'CANCELLED' | 'REFUNDED';
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  soldAt: string;
  customer?: { id: string; firstName: string; lastName: string } | null;
  items: SaleItem[];
  _count?: { items: number };
}

export interface Insight {
  id: string;
  type: 'TREND' | 'ALERT' | 'RECOMMENDATION' | 'PREDICTION';
  severity: 'INFO' | 'WARNING' | 'SUCCESS' | 'CRITICAL';
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardKpis {
  revenue: { current: number; previous: number; growth: number; yearly: number };
  sales: { current: number; previous: number; growth: number; yearly: number };
  avgTicket: { current: number; previous: number; growth: number };
  customers: { total: number };
  products: { active: number };
  recentSales: Sale[];
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  sales: number;
}

export interface TopProduct {
  product: { id: string; name: string; category?: string; price: number };
  totalRevenue: number;
  totalQuantity: number;
  totalOrders: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: User;
}
