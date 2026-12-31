export type UserRole = 'hub' | 'admin' | 'barista' | 'client';

export type ProductCategory = 'cafe' | 'boissons' | 'patisseries';

export interface Product {
  id: string;
  name: string;
  nameAr: string;
  category: ProductCategory;
  price: number;
  cost: number;
  description: string;
  available: boolean;
  isNew: boolean;
  stockCount: number;
  accentTone?: 'noir' | 'forest' | 'cream';
  createdAt: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  ticketNumber: number;
  customerId?: string;
  customerName: string;
  items: OrderItem[];
  total: number;
  paymentMethod: 'cash' | 'card' | 'subscription' | 'loyalty';
  source: 'barista' | 'client' | 'qr';
  tableLabel?: string;
  status: OrderStatus;
  createdAt: string;
  notes?: string;
}

export interface Purchase {
  id: string;
  supplier: string;
  itemName: string;
  category: 'grains' | 'lait' | 'patisserie' | 'emballage' | 'sirops' | 'autre';
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  date: string;
  status: 'received' | 'ordered';
}

export interface InventoryItem {
  id: string;
  name: string;
  nameAr: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  lastUpdated: string;
  alertSentByBarista?: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  price: number;
  monthlyCredits: number;
  periodDays: number;
  perks: string[];
  highlighted?: boolean;
  active: boolean;
}

export interface CustomerSubscription {
  planId: string;
  planName: string;
  remainingCredits: number;
  totalCredits: number;
  startedAt: string;
  expiresAt: string;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  qrCode: string;
  stamps: number;
  totalCoffees: number;
  freeRewardsAvailable: number;
  lastVisitAt: string;
  joinedAt: string;
  lastRemindedAt?: string;
  subscription?: CustomerSubscription;
}

export type NotificationKind =
  | 'new_product'
  | 'passage_offer'
  | 'reminder_inactive'
  | 'loyalty'
  | 'order_ready'
  | 'subscription'
  | 'stock_alert';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  audience: 'all' | 'client' | 'barista' | 'admin';
  targetCustomerId?: string;
  createdAt: string;
  read: boolean;
  actionLabel?: string;
  actionTab?: string;
}

export type QRCampaignType = 'passage' | 'install' | 'menu' | 'table';

export interface QRCampaign {
  id: string;
  type: QRCampaignType;
  label: string;
  labelAr: string;
  tableNumber?: string;
  promoTitle: string;
  promoMessage: string;
  scans: number;
  active: boolean;
  createdAt: string;
}

export interface ShopSettings {
  shopName: string;
  shopNameAr: string;
  sloganAr: string;
  sloganFr: string;
  currency: string;
  address: string;
  phone: string;
  loyaltyTarget: number;
  inactivityReminderDays: number;
  adminPin: string;
  baristaPin: string;
  pushEnabled: boolean;
}

export interface AtharState {
  products: Product[];
  orders: Order[];
  purchases: Purchase[];
  inventory: InventoryItem[];
  plans: SubscriptionPlan[];
  customers: Customer[];
  notifications: AppNotification[];
  qrCampaigns: QRCampaign[];
  settings: ShopSettings;
  activeCustomerId: string;
  nextTicketNumber: number;
}
