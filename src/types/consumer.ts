export type OrderType = "delivery" | "takeaway" | "table";
export type OrderStatus =
  | "pending"
  | "preparing"
  | "ready"
  | "on_the_way"
  | "completed"
  | "cancelled";

export type GuestBookingArea = "main" | "terrace" | "vip_hall" | "private_room";

export type ConsumerPaymentMethod =
  | "wallet"
  | "sadad"
  | "edfali"
  | "card"
  | "cash";

export interface LandingRestaurantCard {
  slug: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  theme: string;
  coverImage: string;
  logoEmoji: string;
  logoImage?: string;
  rating: number;
  tablesCount: number;
  itemsCount: number;
  isDemo?: boolean;
}

export interface ModifierOption {
  id: string;
  labelAr: string;
  labelEn: string;
  priceDelta: number;
}

export interface MenuOptionGroup {
  id: string;
  nameAr: string;
  nameEn: string;
  required?: boolean;
  maxSelect?: number;
  options: ModifierOption[];
}

export interface MenuCategory {
  id: string;
  nameAr: string;
  nameEn: string;
  icon?: string;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  price: number;
  image?: string;
  available: boolean;
  popular?: boolean;
  modifiers?: ModifierOption[];
  optionGroups?: MenuOptionGroup[];
}

export interface DeliveryZone {
  id: string;
  nameAr: string;
  nameEn?: string;
  fee: number;
  minOrder?: number;
}

export interface PublicRestaurant {
  slug: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  cuisineAr: string;
  cuisineEn: string;
  theme: string;
  accentColor: string;
  coverImage: string;
  logoEmoji: string;
  logoImage?: string;
  city: string;
  addressAr: string;
  hours: string;
  deliveryZones?: DeliveryZone[];
  defaultDeliveryFee?: number;
  phone: string;
  whatsapp: string;
  currency: string;
  tablesCount: number;
  rating: number;
  isOpen: boolean;
  isDemo?: boolean;
  enabledOrderTypes?: {
    table?: boolean;
    takeaway?: boolean;
    delivery?: boolean;
  };
  reservationSettings?: {
    enabled?: boolean;
    allowPreOrder?: boolean;
    maxPartySize?: number;
  };
  hotelConfig?: {
    enabled?: boolean;
    allowRoomCharge?: boolean;
  };
  categories: MenuCategory[];
  items: MenuItem[];
}

export interface CartItem {
  key: string;
  restaurantSlug: string;
  restaurantNameAr: string;
  currency: string;
  itemId: string;
  nameAr: string;
  unitPrice: number;
  quantity: number;
  selectedModifiers: string[];
  note?: string;
}

export interface TrackedOrder {
  id: string;
  trackingToken: string;
  restaurantSlug: string;
  restaurantNameAr: string;
  type: OrderType;
  status: OrderStatus;
  total: number;
  currency: string;
  tableNumber?: string;
  paymentLabel: string;
  itemsCount: number;
  createdAt: string;
}

export interface ConfirmedBooking {
  id: string;
  bookingCode: string;
  restaurantSlug: string;
  restaurantNameAr: string;
  date: string;
  time: string;
  partySize: number;
  area: GuestBookingArea;
  status: string;
  hasPreOrder: boolean;
  preOrderTotal?: number;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  title: string;
  dateLabel: string;
  amount: number;
  positive: boolean;
  gateway?: string;
}

export interface GuestProfile {
  name: string;
  phone: string;
  city: string;
  address: string;
}

export interface LibyanGateway {
  id: string;
  name: string;
  subtitle: string;
  tag: string;
  tint: string;
}

export const LIBYAN_GATEWAYS: LibyanGateway[] = [
  { id: "sadad", name: "سداد", subtitle: "تأكيد فوري عبر OTP", tag: "SD", tint: "#C9A45C" },
  { id: "edfali", name: "ادفعلي", subtitle: "مصرف التجارة والتنمية", tag: "ED", tint: "#10B981" },
  { id: "moamalat", name: "البطاقة المصرفية (اونلاين)", subtitle: "معاملات · دفع محلي آمن 3DS", tag: "MC", tint: "#60A5FA" },
  { id: "mobicash", name: "موبي كاش", subtitle: "مصرف الوحدة", tag: "MB", tint: "#38BDF8" },
  { id: "tadawul", name: "تداول (Online)", subtitle: "بطاقة تداول المحلية", tag: "TD", tint: "#818CF8" },
  { id: "masrafy", name: "مصرفي باي", subtitle: "مصرف الجمهورية", tag: "MP", tint: "#22D3EE" },
  { id: "yusr", name: "يسر أونلاين", subtitle: "المصرف التجاري الوطني", tag: "YS", tint: "#2DD4BF" },
  { id: "sahara", name: "صحارى باي", subtitle: "مصرف الصحارى", tag: "SH", tint: "#DEC082" },
  { id: "cash_courier", name: "شحن نقدي (مع المندوب)", subtitle: "أضف باقي الكاش مباشرة إلى رصيدك", tag: "د.ل", tint: "#C9A45C" },
];
