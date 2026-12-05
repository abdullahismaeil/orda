import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { QrScannerModal } from "./src/components/QrScannerModal";
import {
  fetchOrderStatus,
  fetchRestaurantMenu,
  fetchRestaurants,
  parseOrdaQrPayload,
} from "./src/lib/api";
import {
  DEFAULT_PROFILE,
  getOrCreateDeviceId,
  loadConfirmedBookings,
  loadGuestProfile,
  loadTrackedOrders,
  loadWalletState,
  saveConfirmedBookings,
  saveGuestProfile,
  saveTrackedOrders,
  saveWalletState,
} from "./src/lib/storage";
import { ActivityScreen } from "./src/screens/ActivityScreen";
import { BookingScreen } from "./src/screens/BookingScreen";
import { CartCheckoutScreen } from "./src/screens/CartCheckoutScreen";
import { HomeHubScreen } from "./src/screens/HomeHubScreen";
import { VenueMenuScreen } from "./src/screens/VenueMenuScreen";
import { WalletScreen } from "./src/screens/WalletScreen";
import { ORDA_V3 } from "./src/theme/ordaV3";
import type {
  CartItem,
  ConfirmedBooking,
  GuestProfile,
  LandingRestaurantCard,
  LibyanGateway,
  OrderType,
  PublicRestaurant,
  TrackedOrder,
  WalletTransaction,
} from "./src/types/consumer";

type TabKey = "home" | "booking" | "cart" | "activity" | "wallet";

const LIBYAN_CITIES = [
  "حي الأندلس · طرابلس",
  "قرقارش · طرابلس",
  "بن عاشور · طرابلس",
  "وسط البلاد · بنغازي",
  "مصراتة",
  "الزاوية",
];

function OrdaConsumerRoot() {
  const [tab, setTab] = useState<TabKey>("home");
  const [restaurants, setRestaurants] = useState<LandingRestaurantCard[]>([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active Venue Menu View
  const [activeVenueSlug, setActiveVenueSlug] = useState<string | null>(null);
  const [activeRestaurant, setActiveRestaurant] =
    useState<PublicRestaurant | null>(null);
  const [loadingVenue, setLoadingVenue] = useState(false);
  const [venueError, setVenueError] = useState<string | null>(null);
  const [checkoutMode, setCheckoutMode] = useState<OrderType>("delivery");
  const [qrTableNumber, setQrTableNumber] = useState<string | undefined>(
    undefined
  );

  // Booking preset
  const [bookingSlug, setBookingSlug] = useState<string | undefined>(undefined);
  const [bookingTime, setBookingTime] = useState<string | undefined>(undefined);

  // Persistent state
  const [deviceId, setDeviceId] = useState("ios_orda_guest");
  const [profile, setProfile] = useState<GuestProfile>(DEFAULT_PROFILE);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [bookings, setBookings] = useState<ConfirmedBooking[]>([]);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [walletTx, setWalletTx] = useState<WalletTransaction[]>([]);

  // Modals & Toast
  const [qrOpen, setQrOpen] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const loadVenues = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoadingRestaurants(true);
    try {
      const list = await fetchRestaurants();
      setRestaurants(list);
    } catch {
      // keep existing list if offline
    } finally {
      setLoadingRestaurants(false);
      setRefreshing(false);
    }
  }, []);

  const openVenue = useCallback(
    async (
      slug: string,
      opts?: { mode?: OrderType; tableNumber?: string }
    ) => {
      setActiveVenueSlug(slug);
      setVenueError(null);
      setLoadingVenue(true);
      if (opts?.mode) setCheckoutMode(opts.mode);
      setQrTableNumber(opts?.tableNumber);
      try {
        const data = await fetchRestaurantMenu(slug);
        setActiveRestaurant(data);
      } catch (err) {
        setVenueError(
          err instanceof Error ? err.message : "تعذر تحميل قائمة المطعم"
        );
      } finally {
        setLoadingVenue(false);
      }
    },
    []
  );

  // Boot local storage + live restaurants + deep link support
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [did, prof, ord, bks, wal] = await Promise.all([
        getOrCreateDeviceId(),
        loadGuestProfile(),
        loadTrackedOrders(),
        loadConfirmedBookings(),
        loadWalletState(),
      ]);
      if (!mounted) return;
      setDeviceId(did);
      setProfile(prof);
      setOrders(ord);
      setBookings(bks);
      setWalletBalance(wal.balance);
      setWalletTx(wal.transactions);
    })();
    loadVenues();

    const handleUrl = (url?: string | null) => {
      if (!url) return;
      const parsed = parseOrdaQrPayload(url);
      if (parsed?.slug) {
        openVenue(parsed.slug, {
          mode: parsed.tableNumber ? "table" : "delivery",
          tableNumber: parsed.tableNumber,
        });
      }
    };
    Linking.getInitialURL().then(handleUrl).catch(() => {});
    const sub = Linking.addEventListener("url", (ev) => handleUrl(ev.url));
    return () => {
      mounted = false;
      sub.remove();
    };
  }, [loadVenues, openVenue]);

  // Live poll active order statuses
  const refreshActiveOrders = useCallback(async () => {
    const active = orders.filter(
      (o) =>
        o.trackingToken &&
        ["pending", "preparing", "ready", "on_the_way"].includes(o.status)
    );
    if (active.length === 0) return;
    let changed = false;
    const next = await Promise.all(
      orders.map(async (ord) => {
        if (
          !ord.trackingToken ||
          !["pending", "preparing", "ready", "on_the_way"].includes(ord.status)
        ) {
          return ord;
        }
        const live = await fetchOrderStatus(ord.id, ord.trackingToken);
        if (live && live.status !== ord.status) {
          changed = true;
          return { ...ord, status: live.status };
        }
        return ord;
      })
    );
    if (changed) {
      setOrders(next);
      saveTrackedOrders(next);
    }
  }, [orders]);

  useEffect(() => {
    const timer = setInterval(() => {
      refreshActiveOrders();
    }, 15000);
    return () => clearInterval(timer);
  }, [refreshActiveOrders]);

  const handleSaveProfile = useCallback((patch: Partial<GuestProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveGuestProfile(next);
      return next;
    });
  }, []);

  const handleAddToCart = useCallback(
    (incoming: CartItem) => {
      setCart((prev) => {
        if (
          prev.length > 0 &&
          prev[0].restaurantSlug !== incoming.restaurantSlug
        ) {
          Alert.alert(
            "تبديل المطعم",
            `السلة تحتوي أصنافاً من "${prev[0].restaurantNameAr}". هل تريد استبدالها بأصناف "${incoming.restaurantNameAr}"؟`,
            [
              { text: "إلغاء", style: "cancel" },
              {
                text: "نعم، ابدأ سلة جديدة",
                onPress: () => {
                  setCart([incoming]);
                  showToast(`تمت إضافة "${incoming.nameAr}" للسلة`);
                },
              },
            ]
          );
          return prev;
        }
        const existing = prev.find((c) => c.key === incoming.key);
        showToast(`تمت إضافة "${incoming.nameAr}" للسلة`);
        if (existing) {
          return prev.map((c) =>
            c.key === incoming.key
              ? { ...c, quantity: c.quantity + incoming.quantity }
              : c
          );
        }
        return [...prev, incoming];
      });
    },
    [showToast]
  );

  const handleUpdateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.key === key ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const handleTopUp = useCallback(
    (amount: number, gateway: LibyanGateway) => {
      const nextBal = Math.round((walletBalance + amount) * 100) / 100;
      const newTx: WalletTransaction = {
        id: `tx_${Date.now()}`,
        title: `شحن المحفظة (${gateway.name})`,
        dateLabel: "الآن",
        amount,
        positive: true,
        gateway: gateway.id,
      };
      const nextTx = [newTx, ...walletTx];
      setWalletBalance(nextBal);
      setWalletTx(nextTx);
      saveWalletState(nextBal, nextTx);
      showToast(`تم شحن +${amount.toFixed(1)} د.ل عبر ${gateway.name}`);
    },
    [walletBalance, walletTx, showToast]
  );

  const handleOrderPlaced = useCallback(
    (order: TrackedOrder, deductWalletAmount?: number) => {
      const nextOrders = [order, ...orders];
      setOrders(nextOrders);
      saveTrackedOrders(nextOrders);
      setCart([]);
      setActiveVenueSlug(null);

      if (deductWalletAmount && deductWalletAmount > 0) {
        const nextBal = Math.max(
          0,
          Math.round((walletBalance - deductWalletAmount) * 100) / 100
        );
        const newTx: WalletTransaction = {
          id: `tx_${Date.now()}`,
          title: `دفع طلب · ${order.restaurantNameAr}`,
          dateLabel: "الآن",
          amount: deductWalletAmount,
          positive: false,
        };
        const nextTx = [newTx, ...walletTx];
        setWalletBalance(nextBal);
        setWalletTx(nextTx);
        saveWalletState(nextBal, nextTx);
      }

      setTab("activity");
      showToast("تم إرسال طلبك مباشرة إلى كاشير أوردا ✓");
    },
    [orders, walletBalance, walletTx, showToast]
  );

  const handleBookingConfirmed = useCallback(
    (booking: ConfirmedBooking) => {
      const nextBookings = [booking, ...bookings];
      setBookings(nextBookings);
      saveConfirmedBookings(nextBookings);
      setTab("activity");
      showToast(`تم تأكيد حجز طاولتك (${booking.bookingCode}) ✓`);
    },
    [bookings, showToast]
  );

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const activeOrdersCount = orders.filter((o) =>
    ["pending", "preparing", "ready", "on_the_way"].includes(o.status)
  ).length;

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    badge?: number;
  }> = [
    { key: "wallet", label: "المحفظة", icon: "wallet-outline" },
    {
      key: "activity",
      label: "نشاطي",
      icon: "receipt-outline",
      badge: activeOrdersCount > 0 ? activeOrdersCount : undefined,
    },
    {
      key: "cart",
      label: "السلة",
      icon: "bag-handle-outline",
      badge: cartCount > 0 ? cartCount : undefined,
    },
    { key: "booking", label: "احجز طاولة", icon: "calendar-outline" },
    { key: "home", label: "الرئيسية", icon: "grid-outline" },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <StatusBar style="light" />

      <View style={styles.body}>
        {activeVenueSlug ? (
          <VenueMenuScreen
            restaurant={activeRestaurant}
            loading={loadingVenue}
            error={venueError}
            tableNumber={qrTableNumber}
            cart={cart}
            onBack={() => setActiveVenueSlug(null)}
            onOpenBooking={() => {
              setBookingSlug(activeVenueSlug);
              setActiveVenueSlug(null);
              setTab("booking");
            }}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onOpenCheckout={() => {
              setActiveVenueSlug(null);
              setTab("cart");
            }}
          />
        ) : tab === "home" ? (
          <HomeHubScreen
            restaurants={restaurants}
            loading={loadingRestaurants}
            refreshing={refreshing}
            onRefresh={() => loadVenues(true)}
            city={profile.city}
            onChangeCity={() => setCityModalOpen(true)}
            walletBalance={walletBalance}
            onOpenWallet={() => setTab("wallet")}
            onOpenQr={() => setQrOpen(true)}
            onOpenVenue={(slug, mode) =>
              openVenue(slug, { mode: mode || "delivery" })
            }
            onOpenBooking={(slug, presetTime) => {
              setBookingSlug(slug);
              setBookingTime(presetTime);
              setTab("booking");
            }}
            activeSummary={{
              ordersCount: activeOrdersCount,
              bookingsCount: bookings.length,
            }}
            onOpenActivity={() => setTab("activity")}
          />
        ) : tab === "booking" ? (
          <BookingScreen
            key={`${bookingSlug || ""}_${bookingTime || ""}`}
            restaurants={restaurants}
            initialSlug={bookingSlug}
            initialTime={bookingTime}
            profile={profile}
            cart={cart}
            onSaveProfile={handleSaveProfile}
            onBookingConfirmed={handleBookingConfirmed}
          />
        ) : tab === "cart" ? (
          <CartCheckoutScreen
            cart={cart}
            activeRestaurant={activeRestaurant}
            initialMode={checkoutMode}
            initialTableNumber={qrTableNumber}
            profile={profile}
            walletBalance={walletBalance}
            deviceId={deviceId}
            onUpdateQty={handleUpdateCartQty}
            onSaveProfile={handleSaveProfile}
            onOpenTopUp={() => setTab("wallet")}
            onOrderPlaced={handleOrderPlaced}
            onBrowseHome={() => setTab("home")}
          />
        ) : tab === "activity" ? (
          <ActivityScreen
            orders={orders}
            bookings={bookings}
            refreshing={refreshing}
            onRefresh={refreshActiveOrders}
            onOpenVenue={(slug) => openVenue(slug)}
            onStartBooking={() => setTab("booking")}
          />
        ) : (
          <WalletScreen
            balance={walletBalance}
            transactions={walletTx}
            onTopUpSuccess={handleTopUp}
          />
        )}

        {/* Toast Banner */}
        {toast ? (
          <View style={styles.toastWrap} pointerEvents="none">
            <View style={styles.toastCard}>
              <Text style={styles.toastText}>{toast}</Text>
              <View style={styles.toastDot} />
            </View>
          </View>
        ) : null}
      </View>

      {/* Bottom Tab Bar (5 unified tabs, hidden when inside Venue detail) */}
      {!activeVenueSlug ? (
        <SafeAreaView edges={["bottom"]} style={styles.tabBarSafe}>
          <View style={styles.tabBar}>
            {tabs.map((t) => {
              const active = tab === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setTab(t.key);
                  }}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <View style={styles.iconWrap}>
                    <Ionicons
                      name={t.icon}
                      size={21}
                      color={active ? ORDA_V3.gold : ORDA_V3.muted}
                    />
                    {t.badge ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{t.badge}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.tabLabel,
                      active && { color: ORDA_V3.gold },
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      ) : null}

      {/* QR Scanner Modal */}
      <QrScannerModal
        visible={qrOpen}
        onClose={() => setQrOpen(false)}
        onResolved={({ slug, tableNumber }) => {
          openVenue(slug, {
            mode: tableNumber ? "table" : "delivery",
            tableNumber,
          });
        }}
      />

      {/* City Selector Modal */}
      <Modal
        visible={cityModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCityModalOpen(false)}
      >
        <View style={styles.cityModal}>
          <View style={styles.cityHeader}>
            <Pressable
              onPress={() => setCityModalOpen(false)}
              style={styles.cityClose}
            >
              <Ionicons name="close" size={19} color={ORDA_V3.cream} />
            </Pressable>
            <Text style={styles.cityTitle}>اختر المدينة والمنطقة</Text>
          </View>
          <View style={styles.cityList}>
            {LIBYAN_CITIES.map((c) => {
              const active = profile.city === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    handleSaveProfile({ city: c });
                    setCityModalOpen(false);
                    showToast(`تم تحديد الموقع: ${c}`);
                  }}
                  style={[styles.cityRow, active && styles.cityRowActive]}
                >
                  {active ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={ORDA_V3.gold}
                    />
                  ) : (
                    <View />
                  )}
                  <Text
                    style={[
                      styles.cityRowText,
                      active && { color: ORDA_V3.gold },
                    ]}
                  >
                    {c}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <OrdaConsumerRoot />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ORDA_V3.bg },
  body: { flex: 1, position: "relative" },
  tabBarSafe: {
    backgroundColor: ORDA_V3.bg,
    borderTopWidth: 1,
    borderTopColor: ORDA_V3.border,
  },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 6,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    borderRadius: 16,
    gap: 3,
  },
  tabBtnActive: {
    backgroundColor: ORDA_V3.goldTint,
  },
  iconWrap: { position: "relative" },
  badge: {
    position: "absolute",
    top: -4,
    right: -10,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: ORDA_V3.gold,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: ORDA_V3.bg,
    fontSize: 9.5,
    fontWeight: "900",
  },
  tabLabel: {
    color: ORDA_V3.muted,
    fontSize: 10,
    fontWeight: "700",
  },
  toastWrap: {
    position: "absolute",
    top: 10,
    left: 16,
    right: 16,
    zIndex: 50,
  },
  toastCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  toastText: {
    color: ORDA_V3.cream,
    fontSize: 12.5,
    fontWeight: "700",
  },
  toastDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ORDA_V3.gold,
  },
  cityModal: {
    flex: 1,
    backgroundColor: ORDA_V3.bg,
    padding: 20,
    gap: 16,
  },
  cityHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cityClose: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cityTitle: { color: ORDA_V3.cream, fontSize: 16, fontWeight: "900" },
  cityList: { gap: 10 },
  cityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cityRowActive: {
    backgroundColor: ORDA_V3.goldTint,
    borderColor: ORDA_V3.gold,
  },
  cityRowText: { color: ORDA_V3.cream, fontSize: 14, fontWeight: "800" },
});
