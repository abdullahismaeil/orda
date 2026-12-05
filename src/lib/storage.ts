import * as SecureStore from "expo-secure-store";
import type {
  ConfirmedBooking,
  GuestProfile,
  TrackedOrder,
  WalletTransaction,
} from "../types/consumer";

const KEYS = {
  profile: "orda_consumer_profile_v1",
  deviceId: "orda_consumer_device_id_v1",
  orders: "orda_consumer_orders_v1",
  bookings: "orda_consumer_bookings_v1",
  walletBalance: "orda_consumer_wallet_balance_v1",
  walletTx: "orda_consumer_wallet_tx_v1",
} as const;

export const DEFAULT_PROFILE: GuestProfile = {
  name: "",
  phone: "",
  city: "حي الأندلس · طرابلس",
  address: "",
};

const DEFAULT_WALLET_TX: WalletTransaction[] = [
  {
    id: "tx_welcome",
    title: "مرحباً بك في محفظة أوردا",
    dateLabel: "جاهزة للشحن والدفع الفوري",
    amount: 0,
    positive: true,
  },
];

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await SecureStore.getItemAsync(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, JSON.stringify(value));
  } catch {
    // SecureStore unavailable on web fallback
  }
}

export async function getOrCreateDeviceId(): Promise<string> {
  try {
    const existing = await SecureStore.getItemAsync(KEYS.deviceId);
    if (existing) return existing;
    const created = `ios_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    await SecureStore.setItemAsync(KEYS.deviceId, created);
    return created;
  } catch {
    return `ios_${Date.now().toString(36)}`;
  }
}

export const loadGuestProfile = () =>
  readJson<GuestProfile>(KEYS.profile, DEFAULT_PROFILE);

export const saveGuestProfile = (profile: GuestProfile) =>
  writeJson(KEYS.profile, profile);

export const loadTrackedOrders = () =>
  readJson<TrackedOrder[]>(KEYS.orders, []);

export const saveTrackedOrders = (orders: TrackedOrder[]) =>
  writeJson(KEYS.orders, orders.slice(0, 25));

export const loadConfirmedBookings = () =>
  readJson<ConfirmedBooking[]>(KEYS.bookings, []);

export const saveConfirmedBookings = (bookings: ConfirmedBooking[]) =>
  writeJson(KEYS.bookings, bookings.slice(0, 25));

export async function loadWalletState(): Promise<{
  balance: number;
  transactions: WalletTransaction[];
}> {
  const balance = await readJson<number>(KEYS.walletBalance, 0);
  const transactions = await readJson<WalletTransaction[]>(
    KEYS.walletTx,
    DEFAULT_WALLET_TX
  );
  return { balance, transactions };
}

export async function saveWalletState(
  balance: number,
  transactions: WalletTransaction[]
): Promise<void> {
  await Promise.all([
    writeJson(KEYS.walletBalance, Math.round(balance * 100) / 100),
    writeJson(KEYS.walletTx, transactions.slice(0, 40)),
  ]);
}
