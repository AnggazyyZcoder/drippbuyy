export interface PriceOption {
  days: string;
  price: number;
}

export type ResellerTier = 'Silver' | 'Gold' | 'Platinum';
export type ProductStatus = 'UNDETECTED' | 'TESTING' | 'UPDATING' | 'MAINTENANCE';

export interface User {
  username: string;
  password?: string;
  balance: number;
  role: 'admin' | 'user' | 'reseller';
  resellerTier?: ResellerTier;
  whatsapp?: string;
  securityQuestion?: string;
  securityAnswer?: string;
  isBanned?: boolean;
  createdAt?: string;
  storeSettings?: {
    storeName: string;
    storeLogo: string;
    storeDescription: string;
  };
}

export interface Product {
  id: string;
  name: string;
  image: string;
  description: string;
  features: string[];
  prices: PriceOption[];
  status: ProductStatus;
  stock?: string[];
  autoDelivery?: boolean;
  downloadLink?: string;
}

export interface Promo {
  code: string;
  percent: number;
  maxUsage: number;
  usedCount: number;
  usedBy: string[];
}

export interface Transaction {
  id: string;
  username: string;
  productId?: string;
  productName: string;
  plan: string;
  price: number;
  status: 'waiting' | 'approved' | 'rejected';
  paymentMethod?: 'balance' | 'qris';
  qrisData?: string;
  date: string;
  whatsapp: string;
  keys: string[];
  isReviewed?: boolean;
  expiryDate?: string;
}

export interface Settings {
  runningText: string;
  runningTextOn: boolean;
  resetKeyOn: boolean;
  qrisActive: boolean;
  resellerDiscounts: {
    Silver: number;
    Gold: number;
    Platinum: number;
  };
  apkDownloadLink: string;
  apkVersion: string;
}

export interface Review {
  id: string;
  username: string;
  productId: string;
  rating: number;
  comment: string;
  date: string;
}

export interface FlashSale {
  id: string;
  productId: string;
  discountPercent: number;
  endTime: string;
  isActive: boolean;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  date: string;
  type: 'info' | 'warning' | 'success';
}

export interface ResellerAction {
  id: string;
  resellerName: string;
  targetUser: string;
  productName: string;
  key: string;
  price: number;
  date: string;
}

export interface DatabaseSchema {
  users: User[];
  products: Product[];
  promos: Promo[];
  transactions: Transaction[];
  settings: Settings;
  notifications: Notification[];
  resellerActions: ResellerAction[];
  reviews: Review[];
  flashSales: FlashSale[];
}
