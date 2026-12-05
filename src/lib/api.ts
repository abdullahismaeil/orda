import Constants from "expo-constants";
import type {
  CartItem,
  GuestBookingArea,
  LandingRestaurantCard,
  OrderStatus,
  OrderType,
  PublicRestaurant,
} from "../types/consumer";

export const API_BASE_URL: string =
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ||
  "https://orda.ly";

export function resolveImageUrl(path?: string): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${API_BASE_URL}${trimmed}`;
  return `${API_BASE_URL}/${trimmed}`;
}

export function parseOrdaQrPayload(raw: string): {
  slug?: string;
  tableNumber?: string;
  roomNumber?: string;
} | null {
  const input = String(raw || "").trim();
  if (!input) return null;

  try {
    if (/^https?:\/\//i.test(input) || /^orda:\/\//i.test(input)) {
      const normalized = input.replace(/^orda:\/\//i, "https://orda.ly/");
      const url = new URL(normalized);
      const segments = url.pathname
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean);

      let slug = segments[0];
      if (slug === "venue" || slug === "en") {
        slug = segments[1];
      }
      if (!slug || ["api", "admin", "cashier", "login"].includes(slug.toLowerCase())) {
        return null;
      }

      const tableNumber =
        url.searchParams.get("table") ||
        url.searchParams.get("t") ||
        undefined;
      const roomNumber =
        url.searchParams.get("room") ||
        url.searchParams.get("r") ||
        undefined;

      return { slug: slug.toLowerCase(), tableNumber, roomNumber };
    }
  } catch {
    // fallback below
  }

  const slugMatch = input.match(/^[a-zA-Z0-9_-]{2,40}$/);
  if (slugMatch) {
    return { slug: input.toLowerCase() };
  }
  return null;
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.error === "string" && data.error.trim()
        ? data.error
        : `تعذر الاتصال بالخادم (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchRestaurants(): Promise<LandingRestaurantCard[]> {
  const res = await apiJson<{ restaurants: LandingRestaurantCard[] }>(
    "/api/restaurants"
  );
  return Array.isArray(res.restaurants) ? res.restaurants : [];
}

export async function fetchRestaurantMenu(slug: string): Promise<PublicRestaurant> {
  const res = await apiJson<{ restaurant: PublicRestaurant }>(
    `/api/restaurants/${encodeURIComponent(slug)}`
  );
  return res.restaurant;
}

export interface SubmitOrderInput {
  restaurantSlug: string;
  type: OrderType;
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  deliveryZoneId?: string;
  tableNumber?: string;
  paymentMethod: "cash" | "card";
  promoCode?: string;
  note?: string;
  fromQr?: boolean;
  deviceId: string;
}

export async function submitOrder(input: SubmitOrderInput): Promise<{
  id: string;
  trackingToken: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
}> {
  const res = await apiJson<{
    order: {
      id: string;
      trackingToken?: string;
      status: OrderStatus;
      total: number;
      createdAt: string;
    };
  }>("/api/orders", {
    method: "POST",
    body: JSON.stringify({
      restaurantSlug: input.restaurantSlug,
      type: input.type,
      items: input.items.map((item) => ({
        itemId: item.itemId,
        nameAr: item.nameAr,
        quantity: item.quantity,
        selectedModifiers: item.selectedModifiers,
        note: item.note,
      })),
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerAddress: input.customerAddress,
      deliveryZoneId: input.deliveryZoneId,
      tableNumber: input.tableNumber,
      paymentMethod: input.paymentMethod,
      promoCode: input.promoCode?.trim() || undefined,
      note: input.note?.trim() || undefined,
      fromQr: input.fromQr,
      deviceId: input.deviceId,
    }),
  });

  return {
    id: res.order.id,
    trackingToken: res.order.trackingToken || "",
    status: res.order.status,
    total: res.order.total,
    createdAt: res.order.createdAt,
  };
}

export async function fetchOrderStatus(
  id: string,
  trackingToken: string
): Promise<{ status: OrderStatus; total: number } | null> {
  if (!id || !trackingToken) return null;
  try {
    const res = await apiJson<{ order: { status: OrderStatus; total: number } }>(
      `/api/orders?id=${encodeURIComponent(id)}&token=${encodeURIComponent(trackingToken)}`
    );
    return res.order;
  } catch {
    return null;
  }
}

export interface SubmitReservationInput {
  restaurantSlug: string;
  guestName: string;
  guestPhone: string;
  date: string;
  time: string;
  partySize: number;
  area: GuestBookingArea;
  occasion?: string;
  note?: string;
  paymentPreference?: "at_venue" | "card" | "room_charge";
  preOrderItems?: Array<{ itemId: string; quantity: number }>;
}

export async function submitReservation(input: SubmitReservationInput): Promise<{
  id: string;
  bookingCode: string;
  status: string;
  preOrderTotal?: number;
  createdAt: string;
}> {
  const res = await apiJson<{
    booking: {
      id: string;
      bookingCode: string;
      status: string;
      preOrderTotal?: number;
      createdAt: string;
    };
  }>("/api/reservations", {
    method: "POST",
    body: JSON.stringify({
      bookingKind: "table",
      ...input,
    }),
  });
  return res.booking;
}
