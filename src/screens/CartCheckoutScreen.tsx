import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { submitOrder } from "../lib/api";
import { ORDA_V3 } from "../theme/ordaV3";
import type {
  CartItem,
  ConsumerPaymentMethod,
  GuestProfile,
  OrderType,
  PublicRestaurant,
  TrackedOrder,
} from "../types/consumer";

interface Props {
  cart: CartItem[];
  activeRestaurant: PublicRestaurant | null;
  initialMode: OrderType;
  initialTableNumber?: string;
  profile: GuestProfile;
  walletBalance: number;
  deviceId: string;
  onUpdateQty: (key: string, delta: number) => void;
  onSaveProfile: (patch: Partial<GuestProfile>) => void;
  onOpenTopUp: () => void;
  onOrderPlaced: (
    order: TrackedOrder,
    deductWalletAmount?: number
  ) => void;
  onBrowseHome: () => void;
}

export function CartCheckoutScreen({
  cart,
  activeRestaurant,
  initialMode,
  initialTableNumber,
  profile,
  walletBalance,
  deviceId,
  onUpdateQty,
  onSaveProfile,
  onOpenTopUp,
  onOrderPlaced,
  onBrowseHome,
}: Props) {
  const [orderType, setOrderType] = useState<OrderType>(initialMode);
  const [tableNumber, setTableNumber] = useState<string>(
    initialTableNumber || ""
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    activeRestaurant?.deliveryZones?.[0]?.id || ""
  );
  const [customerName, setCustomerName] = useState<string>(profile.name);
  const [customerPhone, setCustomerPhone] = useState<string>(profile.phone);
  const [customerAddress, setCustomerAddress] = useState<string>(
    profile.address || profile.city
  );
  const [promoCode, setPromoCode] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [payment, setPayment] = useState<ConsumerPaymentMethod>("cash");
  const [busy, setBusy] = useState(false);

  const subtotal = useMemo(
    () => cart.reduce((s, item) => s + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const deliveryFee = useMemo(() => {
    if (orderType !== "delivery") return 0;
    const zone = activeRestaurant?.deliveryZones?.find(
      (z) => z.id === selectedZoneId
    );
    if (zone) return Number(zone.fee) || 0;
    return Number(activeRestaurant?.defaultDeliveryFee) || 0;
  }, [orderType, activeRestaurant, selectedZoneId]);

  const total = subtotal + deliveryFee;
  const currency = cart[0]?.currency || activeRestaurant?.currency || "د.ل";
  const slug = cart[0]?.restaurantSlug || activeRestaurant?.slug || "";
  const restaurantNameAr =
    cart[0]?.restaurantNameAr || activeRestaurant?.nameAr || "مطعم أوردا";

  const tap = () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

  const paymentOptions: Array<{
    id: ConsumerPaymentMethod;
    title: string;
    sub: string;
    badge: string;
  }> = [
    {
      id: "wallet",
      title: "محفظة أوردا الذهبية",
      sub: `الرصيد المتاح: ${walletBalance.toFixed(1)} د.ل`,
      badge: "VIP",
    },
    {
      id: "sadad",
      title: "سداد · ادفعلي · موبي كاش",
      sub: "دفع إلكتروني محلي (0% عمولة أبل)",
      badge: "OTP",
    },
    {
      id: "card",
      title: "البطاقة المصرفية (معاملات / تداول)",
      sub: "دفع إلكتروني آمن عبر 3DS",
      badge: "3DS",
    },
    {
      id: "cash",
      title: "نقداً عند الاستلام (كاش)",
      sub: "إمكانية إيداع الباقي في محفظتك",
      badge: "كاش",
    },
  ];

  const handleCheckout = async () => {
    if (cart.length === 0 || !slug) return;
    if (orderType === "table" && !tableNumber.trim()) {
      Alert.alert("تنبيه", "يرجى إدخال رقم الطاولة أو مسح QR الطاولة");
      return;
    }
    if (orderType !== "table") {
      if (customerName.trim().length < 2) {
        Alert.alert("تنبيه", "يرجى إدخال الاسم الكامل");
        return;
      }
      if (customerPhone.replace(/\D/g, "").length < 7) {
        Alert.alert("تنبيه", "يرجى إدخال رقم هاتف / واتساب صحيح");
        return;
      }
      if (orderType === "delivery" && customerAddress.trim().length < 4) {
        Alert.alert("تنبيه", "يرجى إدخال عنوان التوصيل");
        return;
      }
    }
    if (payment === "wallet" && walletBalance < total) {
      Alert.alert(
        "رصيد المحفظة غير كافٍ",
        "اشحن محفظة أوردا عبر سداد أو ادفعلي أو اختر وسيلة دفع أخرى.",
        [
          { text: "إلغاء", style: "cancel" },
          { text: "شحن المحفظة", onPress: onOpenTopUp },
        ]
      );
      return;
    }

    setBusy(true);
    try {
      onSaveProfile({
        name: customerName.trim(),
        phone: customerPhone.trim(),
        address: customerAddress.trim(),
      });

      const paymentLabel =
        paymentOptions.find((p) => p.id === payment)?.title || "كاش";
      const noteWithPayment =
        payment !== "cash"
          ? [note.trim(), `وسيلة الدفع: ${paymentLabel}`]
              .filter(Boolean)
              .join(" · ")
          : note.trim() || undefined;

      const res = await submitOrder({
        restaurantSlug: slug,
        type: orderType,
        items: cart,
        customerName: customerName.trim() || "ضيف أوردا",
        customerPhone: customerPhone.trim(),
        customerAddress:
          orderType === "delivery" ? customerAddress.trim() : undefined,
        deliveryZoneId:
          orderType === "delivery" && selectedZoneId
            ? selectedZoneId
            : undefined,
        tableNumber:
          orderType === "table" ? tableNumber.trim() : undefined,
        paymentMethod: payment === "cash" ? "cash" : "card",
        promoCode: promoCode.trim() || undefined,
        note: noteWithPayment,
        fromQr: orderType === "table" && Boolean(initialTableNumber),
        deviceId,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      onOrderPlaced(
        {
          id: res.id,
          trackingToken: res.trackingToken,
          restaurantSlug: slug,
          restaurantNameAr,
          type: orderType,
          status: res.status,
          total: res.total || total,
          currency,
          tableNumber:
            orderType === "table" ? tableNumber.trim() : undefined,
          paymentLabel,
          itemsCount: cart.reduce((s, i) => s + i.quantity, 0),
          createdAt: res.createdAt,
        },
        payment === "wallet" ? res.total || total : undefined
      );
    } catch (err) {
      Alert.alert(
        "تعذر إرسال الطلب",
        err instanceof Error ? err.message : "حدث خطأ أثناء الإرسال"
      );
    } finally {
      setBusy(false);
    }
  };

  if (cart.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <View style={styles.emptyIcon}>
          <Ionicons name="bag-handle-outline" size={34} color={ORDA_V3.gold} />
        </View>
        <Text style={styles.emptyTitle}>سلة أوردا فارغة حالياً</Text>
        <Text style={styles.emptySub}>
          تصفّح مطاعم وفنادق أوردا وأضف وجباتك المفضلة بأسعار المنيو الأصلية
        </Text>
        <Pressable onPress={onBrowseHome} style={styles.browseBtn}>
          <Text style={styles.browseBtnText}>تصفّح المطاعم</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.venueSub}>{restaurantNameAr}</Text>
        <Text style={styles.title}>السلة وإتمام الطلب</Text>
      </View>

      {/* Fulfillment Type */}
      <View style={styles.modeSwitch}>
        {(
          [
            { id: "table", label: "طاولة QR" },
            { id: "takeaway", label: "استلام" },
            { id: "delivery", label: "توصيل مباشر" },
          ] as Array<{ id: OrderType; label: string }>
        ).map((m) => {
          const active = orderType === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => {
                tap();
                setOrderType(m.id);
              }}
              style={[styles.modeBtn, active && styles.modeBtnActive]}
            >
              <Text
                style={[styles.modeBtnText, active && styles.modeBtnTextActive]}
              >
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Cart Items */}
      <View style={styles.card}>
        {cart.map((item) => (
          <View key={item.key} style={styles.cartRow}>
            <View style={styles.qtyStepper}>
              <Pressable
                onPress={() => {
                  tap();
                  onUpdateQty(item.key, 1);
                }}
                style={styles.qtyBtn}
              >
                <Text style={styles.qtyPlus}>+</Text>
              </Pressable>
              <Text style={styles.qtyNum}>{item.quantity}</Text>
              <Pressable
                onPress={() => {
                  tap();
                  onUpdateQty(item.key, -1);
                }}
                style={styles.qtyBtn}
              >
                <Text style={styles.qtyMinus}>−</Text>
              </Pressable>
            </View>
            <View style={styles.cartItemInfo}>
              <Text style={styles.cartItemName}>{item.nameAr}</Text>
              {item.selectedModifiers.length > 0 ? (
                <Text style={styles.cartItemMods}>
                  {item.selectedModifiers.join(" · ")}
                </Text>
              ) : null}
              <Text style={styles.cartItemPrice}>
                {(item.unitPrice * item.quantity).toFixed(1)} {currency}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Contact / Table / Delivery Details */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {orderType === "table" ? "تفاصيل الطاولة" : "بيانات الاستلام والتوصيل"}
        </Text>

        {orderType === "table" ? (
          <TextInput
            value={tableNumber}
            onChangeText={setTableNumber}
            placeholder="رقم الطاولة (مثال: 5)"
            placeholderTextColor={ORDA_V3.subtle}
            style={styles.input}
            textAlign="right"
          />
        ) : null}

        <TextInput
          value={customerName}
          onChangeText={setCustomerName}
          placeholder="الاسم الكامل"
          placeholderTextColor={ORDA_V3.subtle}
          style={styles.input}
          textAlign="right"
        />
        <TextInput
          value={customerPhone}
          onChangeText={setCustomerPhone}
          placeholder="رقم الهاتف / واتساب"
          placeholderTextColor={ORDA_V3.subtle}
          keyboardType="phone-pad"
          style={styles.input}
          textAlign="right"
        />

        {orderType === "delivery" ? (
          <>
            {(activeRestaurant?.deliveryZones || []).length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.zonesRow}
              >
                {(activeRestaurant?.deliveryZones || []).map((z) => {
                  const active = selectedZoneId === z.id;
                  return (
                    <Pressable
                      key={z.id}
                      onPress={() => {
                        tap();
                        setSelectedZoneId(z.id);
                      }}
                      style={[
                        styles.zoneChip,
                        active && styles.zoneChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.zoneChipText,
                          active && { color: ORDA_V3.bg },
                        ]}
                      >
                        {z.nameAr} ({z.fee} {currency})
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
            <TextInput
              value={customerAddress}
              onChangeText={setCustomerAddress}
              placeholder="العنوان بالتفصيل (الحي، الشارع، أقرب نقطة دالة)"
              placeholderTextColor={ORDA_V3.subtle}
              style={styles.input}
              textAlign="right"
            />
          </>
        ) : null}

        <TextInput
          value={promoCode}
          onChangeText={setPromoCode}
          placeholder="كود خصم (اختياري)"
          placeholderTextColor={ORDA_V3.subtle}
          autoCapitalize="characters"
          style={styles.input}
          textAlign="right"
        />
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="ملاحظة للمطعم أو المندوب (اختياري)"
          placeholderTextColor={ORDA_V3.subtle}
          style={styles.input}
          textAlign="right"
        />
      </View>

      {/* Payment Methods (Libyan Gateways + Wallet + Cash) */}
      <View style={styles.section}>
        <View style={styles.payHeader}>
          <Pressable onPress={onOpenTopUp}>
            <Text style={styles.topUpLink}>+ شحن المحفظة</Text>
          </Pressable>
          <Text style={styles.sectionTitle}>وسيلة الدفع</Text>
        </View>
        {paymentOptions.map((opt) => {
          const active = payment === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => {
                tap();
                setPayment(opt.id);
              }}
              style={[styles.payCard, active && styles.payCardActive]}
            >
              <View
                style={[styles.radioOuter, active && { borderColor: ORDA_V3.gold }]}
              >
                {active ? <View style={styles.radioInner} /> : null}
              </View>
              <View style={styles.payTextWrap}>
                <Text style={styles.payTitle}>{opt.title}</Text>
                <Text style={styles.paySub}>{opt.sub}</Text>
              </View>
              <View style={styles.payBadge}>
                <Text style={styles.payBadgeText}>{opt.badge}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Totals */}
      <View style={styles.card}>
        <View style={styles.totalRow}>
          <Text style={styles.totalVal}>
            {subtotal.toFixed(1)} {currency}
          </Text>
          <Text style={styles.totalLabel}>قيمة الأصناف</Text>
        </View>
        {orderType === "delivery" ? (
          <View style={styles.totalRow}>
            <Text style={styles.totalVal}>
              {deliveryFee.toFixed(1)} {currency}
            </Text>
            <Text style={styles.totalLabel}>التوصيل المباشر</Text>
          </View>
        ) : null}
        <View style={[styles.totalRow, styles.grandRow]}>
          <Text style={styles.grandVal}>
            {total.toFixed(1)} {currency}
          </Text>
          <Text style={styles.grandLabel}>الإجمالي</Text>
        </View>
      </View>

      <Pressable
        onPress={handleCheckout}
        disabled={busy}
        style={[styles.submitBtn, busy && { opacity: 0.7 }]}
      >
        {busy ? (
          <ActivityIndicator color={ORDA_V3.bg} />
        ) : (
          <Text style={styles.submitBtnText}>
            تأكيد الطلب الآن ({total.toFixed(1)} {currency})
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ORDA_V3.bg },
  content: { padding: 16, paddingBottom: 34, gap: 16 },
  emptyWrap: {
    flex: 1,
    backgroundColor: ORDA_V3.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { color: ORDA_V3.cream, fontSize: 17, fontWeight: "900" },
  emptySub: {
    color: ORDA_V3.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },
  browseBtn: {
    marginTop: 6,
    backgroundColor: ORDA_V3.gold,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 16,
  },
  browseBtnText: { color: ORDA_V3.bg, fontSize: 14, fontWeight: "900" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { color: ORDA_V3.cream, fontSize: 18, fontWeight: "900" },
  venueSub: { color: ORDA_V3.gold, fontSize: 12, fontWeight: "800" },
  modeSwitch: {
    flexDirection: "row",
    backgroundColor: ORDA_V3.surfaceSoft,
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 4,
  },
  modeBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: "center" },
  modeBtnActive: { backgroundColor: ORDA_V3.gold },
  modeBtnText: { color: ORDA_V3.muted, fontSize: 12.5, fontWeight: "800" },
  modeBtnTextActive: { color: ORDA_V3.bg, fontWeight: "900" },
  card: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 12,
  },
  cartRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  cartItemInfo: { flex: 1, alignItems: "flex-end" },
  cartItemName: { color: ORDA_V3.cream, fontSize: 13.5, fontWeight: "800" },
  cartItemMods: { color: ORDA_V3.muted, fontSize: 11, marginTop: 2 },
  cartItemPrice: { color: ORDA_V3.gold, fontSize: 12.5, fontWeight: "800", marginTop: 3 },
  qtyStepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ORDA_V3.surfaceSoft,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    paddingHorizontal: 6,
    paddingVertical: 3,
    gap: 10,
  },
  qtyBtn: { paddingHorizontal: 5 },
  qtyPlus: { color: ORDA_V3.gold, fontSize: 16, fontWeight: "900" },
  qtyMinus: { color: ORDA_V3.muted, fontSize: 16, fontWeight: "900" },
  qtyNum: { color: ORDA_V3.cream, fontSize: 13, fontWeight: "800" },
  section: { gap: 10 },
  sectionTitle: {
    color: ORDA_V3.cream,
    fontSize: 14,
    fontWeight: "800",
    textAlign: "right",
  },
  input: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: ORDA_V3.cream,
    fontSize: 13.5,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  zonesRow: { gap: 8 },
  zoneChip: {
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
  },
  zoneChipActive: { backgroundColor: ORDA_V3.gold, borderColor: ORDA_V3.gold },
  zoneChipText: { color: ORDA_V3.creamSoft, fontSize: 12, fontWeight: "700" },
  payHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topUpLink: { color: ORDA_V3.gold, fontSize: 12, fontWeight: "800" },
  payCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ORDA_V3.card,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 12,
  },
  payCardActive: {
    backgroundColor: ORDA_V3.goldTint,
    borderColor: ORDA_V3.gold,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: ORDA_V3.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: ORDA_V3.gold,
  },
  payTextWrap: { flex: 1, alignItems: "flex-end" },
  payTitle: { color: ORDA_V3.cream, fontSize: 13, fontWeight: "800" },
  paySub: { color: ORDA_V3.muted, fontSize: 11, marginTop: 2 },
  payBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: ORDA_V3.surfaceSoft,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  payBadgeText: { color: ORDA_V3.gold, fontSize: 11, fontWeight: "900" },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: { color: ORDA_V3.muted, fontSize: 13 },
  totalVal: { color: ORDA_V3.creamSoft, fontSize: 13, fontWeight: "700" },
  grandRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: ORDA_V3.border,
  },
  grandLabel: { color: ORDA_V3.cream, fontSize: 15, fontWeight: "900" },
  grandVal: { color: ORDA_V3.gold, fontSize: 16, fontWeight: "900" },
  submitBtn: {
    backgroundColor: ORDA_V3.gold,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
  },
  submitBtnText: { color: ORDA_V3.bg, fontSize: 14.5, fontWeight: "900" },
});
