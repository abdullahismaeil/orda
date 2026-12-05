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
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { submitReservation } from "../lib/api";
import { ORDA_V3 } from "../theme/ordaV3";
import type {
  CartItem,
  ConfirmedBooking,
  GuestBookingArea,
  GuestProfile,
  LandingRestaurantCard,
} from "../types/consumer";

interface Props {
  restaurants: LandingRestaurantCard[];
  initialSlug?: string;
  initialTime?: string;
  profile: GuestProfile;
  cart: CartItem[];
  onSaveProfile: (patch: Partial<GuestProfile>) => void;
  onBookingConfirmed: (booking: ConfirmedBooking) => void;
}

const GUEST_COUNTS = [2, 4, 6, 8, 10];
const TIME_SLOTS: Array<{ label: string; value: string }> = [
  { label: "7:30 م", value: "19:30" },
  { label: "8:00 م", value: "20:00" },
  { label: "8:30 م", value: "20:30" },
  { label: "9:00 م", value: "21:00" },
  { label: "9:30 م", value: "21:30" },
  { label: "10:30 م", value: "22:30" },
];

const AREAS: Array<{ id: GuestBookingArea; label: string }> = [
  { id: "vip_hall", label: "صالة VIP خاصة" },
  { id: "terrace", label: "تراس خارجي" },
  { id: "main", label: "الصالة الرئيسية" },
  { id: "private_room", label: "غرفة خاصة" },
];

function buildDateOptions() {
  const labels = ["اليوم", "غداً", "بعد غد"];
  return labels.map((label, offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return {
      label,
      sub: `${dd}/${mm}`,
      iso: `${yyyy}-${mm}-${dd}`,
    };
  });
}

function mapLabelToTime(raw?: string): string {
  if (!raw) return "20:30";
  const matched = TIME_SLOTS.find((t) => t.label === raw || t.value === raw);
  return matched ? matched.value : "20:30";
}

export function BookingScreen({
  restaurants,
  initialSlug,
  initialTime,
  profile,
  cart,
  onSaveProfile,
  onBookingConfirmed,
}: Props) {
  const dateOptions = useMemo(() => buildDateOptions(), []);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialSlug || restaurants[0]?.slug || ""
  );
  const [partySize, setPartySize] = useState<number>(4);
  const [dateIso, setDateIso] = useState<string>(dateOptions[0].iso);
  const [time, setTime] = useState<string>(mapLabelToTime(initialTime));
  const [area, setArea] = useState<GuestBookingArea>("vip_hall");
  const [includePreOrder, setIncludePreOrder] = useState<boolean>(true);
  const [guestName, setGuestName] = useState<string>(profile.name);
  const [guestPhone, setGuestPhone] = useState<string>(profile.phone);
  const [occasion, setOccasion] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const activeVenue = useMemo(
    () =>
      restaurants.find((r) => r.slug === selectedSlug) ||
      restaurants[0] ||
      null,
    [restaurants, selectedSlug]
  );

  const matchingCartItems = useMemo(
    () =>
      activeVenue
        ? cart.filter((c) => c.restaurantSlug === activeVenue.slug)
        : [],
    [cart, activeVenue]
  );

  const tap = () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

  const handleConfirm = async () => {
    if (!activeVenue) {
      Alert.alert("تنبيه", "يرجى اختيار المطعم أو الفندق أولاً");
      return;
    }
    if (guestName.trim().length < 2) {
      Alert.alert("تنبيه", "يرجى إدخال اسمك الكامل لتأكيد الحجز");
      return;
    }
    if (guestPhone.replace(/\D/g, "").length < 7) {
      Alert.alert("تنبيه", "يرجى إدخال رقم هاتف / واتساب صحيح");
      return;
    }

    setBusy(true);
    try {
      onSaveProfile({ name: guestName.trim(), phone: guestPhone.trim() });
      const res = await submitReservation({
        restaurantSlug: activeVenue.slug,
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        date: dateIso,
        time,
        partySize,
        area,
        occasion: occasion.trim() || undefined,
        note: note.trim() || undefined,
        paymentPreference: "at_venue",
        preOrderItems:
          includePreOrder && matchingCartItems.length > 0
            ? matchingCartItems.map((c) => ({
                itemId: c.itemId,
                quantity: c.quantity,
              }))
            : undefined,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      onBookingConfirmed({
        id: res.id,
        bookingCode: res.bookingCode,
        restaurantSlug: activeVenue.slug,
        restaurantNameAr: activeVenue.nameAr,
        date: dateIso,
        time,
        partySize,
        area,
        status: res.status,
        hasPreOrder: includePreOrder && matchingCartItems.length > 0,
        preOrderTotal: res.preOrderTotal,
        createdAt: res.createdAt,
      });
    } catch (err) {
      Alert.alert(
        "تعذر إتمام الحجز",
        err instanceof Error ? err.message : "حدث خطأ غير متوقع"
      );
    } finally {
      setBusy(false);
    }
  };

  const selectedTimeLabel =
    TIME_SLOTS.find((t) => t.value === time)?.label || time;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.liveBadge}>
          <Text style={styles.liveBadgeText}>تأكيد فوري</Text>
        </View>
        <Text style={styles.title}>حجز طاولات وقاعات VIP</Text>
      </View>

      {/* Venue Selector */}
      <View style={styles.section}>
        <Text style={styles.label}>اختر المطعم أو الفندق</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.venueChipsRow}
        >
          {restaurants.map((r) => {
            const active = activeVenue?.slug === r.slug;
            return (
              <Pressable
                key={r.slug}
                onPress={() => {
                  tap();
                  setSelectedSlug(r.slug);
                }}
                style={[styles.venueChip, active && styles.venueChipActive]}
              >
                <Text
                  style={[
                    styles.venueChipText,
                    active && styles.venueChipTextActive,
                  ]}
                >
                  {r.nameAr}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {activeVenue ? (
        <LinearGradient
          colors={["#262014", "#15171F"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.selectedVenueCard}
        >
          <View style={styles.crownIcon}>
            <Ionicons name="ribbon-outline" size={20} color={ORDA_V3.gold} />
          </View>
          <View style={styles.selectedVenueText}>
            <Text style={styles.selectedVenueHint}>الوجهة المختارة</Text>
            <Text style={styles.selectedVenueName}>{activeVenue.nameAr}</Text>
            <Text style={styles.selectedVenueSub}>
              ★ {(activeVenue.rating || 4.8).toFixed(1)} ·{" "}
              {activeVenue.tablesCount || 12} طاولة متاحة
            </Text>
          </View>
        </LinearGradient>
      ) : null}

      {/* Guests */}
      <View style={styles.section}>
        <Text style={styles.label}>عدد الضيوف</Text>
        <View style={styles.grid5}>
          {GUEST_COUNTS.map((n) => {
            const active = partySize === n;
            return (
              <Pressable
                key={n}
                onPress={() => {
                  tap();
                  setPartySize(n);
                }}
                style={[styles.pillBtn, active && styles.pillBtnActive]}
              >
                <Text
                  style={[
                    styles.pillBtnText,
                    active && styles.pillBtnTextActive,
                  ]}
                >
                  {n === 10 ? "10+" : n}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Date */}
      <View style={styles.section}>
        <Text style={styles.label}>التاريخ</Text>
        <View style={styles.grid3}>
          {dateOptions.map((d) => {
            const active = dateIso === d.iso;
            return (
              <Pressable
                key={d.iso}
                onPress={() => {
                  tap();
                  setDateIso(d.iso);
                }}
                style={[styles.dateCard, active && styles.pillBtnActive]}
              >
                <Text
                  style={[
                    styles.dateMain,
                    active && styles.pillBtnTextActive,
                  ]}
                >
                  {d.label}
                </Text>
                <Text
                  style={[
                    styles.dateSub,
                    active && { color: "rgba(10,11,14,0.72)" },
                  ]}
                >
                  {d.sub}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Time */}
      <View style={styles.section}>
        <Text style={styles.label}>الموعد المتاح</Text>
        <View style={styles.grid3Wrap}>
          {TIME_SLOTS.map((slot) => {
            const active = time === slot.value;
            return (
              <Pressable
                key={slot.value}
                onPress={() => {
                  tap();
                  setTime(slot.value);
                }}
                style={[styles.timeBtn, active && styles.pillBtnActive]}
              >
                <Text
                  style={[
                    styles.pillBtnText,
                    active && styles.pillBtnTextActive,
                  ]}
                >
                  {slot.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Seating Area */}
      <View style={styles.section}>
        <Text style={styles.label}>نوع الجلسة</Text>
        <View style={styles.grid2}>
          {AREAS.map((a) => {
            const active = area === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => {
                  tap();
                  setArea(a.id);
                }}
                style={[styles.areaBtn, active && styles.areaBtnActive]}
              >
                <Text
                  style={[
                    styles.areaBtnText,
                    active && { color: ORDA_V3.gold },
                  ]}
                >
                  {a.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Pre-order Toggle */}
      <Pressable
        onPress={() => {
          tap();
          setIncludePreOrder((v) => !v);
        }}
        style={[
          styles.preOrderCard,
          includePreOrder && { borderColor: ORDA_V3.goldBorder },
        ]}
      >
        <View
          style={[
            styles.toggleTrack,
            includePreOrder && { backgroundColor: ORDA_V3.gold },
          ]}
        >
          <View
            style={[
              styles.toggleThumb,
              includePreOrder && { alignSelf: "flex-start" },
            ]}
          />
        </View>
        <View style={styles.preOrderText}>
          <Text style={styles.preOrderTitle}>تفعيل الطلب المسبق مع الحجز</Text>
          <Text style={styles.preOrderSub}>
            {matchingCartItems.length > 0
              ? `سيتم إرفاق ${matchingCartItems.length} أصناف من السلة لتجهز وقت وصولك`
              : "أضف أصنافاً من منيو المطعم إذا أردت تجهيزها قبل وصولك"}
          </Text>
        </View>
      </Pressable>

      {/* Guest Contact */}
      <View style={styles.section}>
        <Text style={styles.label}>بيانات الضيف</Text>
        <View style={styles.inputsWrap}>
          <TextInput
            value={guestName}
            onChangeText={setGuestName}
            placeholder="الاسم الكامل"
            placeholderTextColor={ORDA_V3.subtle}
            style={styles.input}
            textAlign="right"
          />
          <TextInput
            value={guestPhone}
            onChangeText={setGuestPhone}
            placeholder="رقم الهاتف / واتساب (مثال: 091XXXXXXX)"
            placeholderTextColor={ORDA_V3.subtle}
            keyboardType="phone-pad"
            style={styles.input}
            textAlign="right"
          />
          <TextInput
            value={occasion}
            onChangeText={setOccasion}
            placeholder="المناسبة (اختياري: عشاء عمل، عيد ميلاد، عائلي)"
            placeholderTextColor={ORDA_V3.subtle}
            style={styles.input}
            textAlign="right"
          />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="ملاحظات خاصة للضيافة (اختياري)"
            placeholderTextColor={ORDA_V3.subtle}
            style={styles.input}
            textAlign="right"
          />
        </View>
      </View>

      <Pressable
        onPress={handleConfirm}
        disabled={busy}
        style={[styles.submitBtn, busy && { opacity: 0.7 }]}
      >
        {busy ? (
          <ActivityIndicator color={ORDA_V3.bg} />
        ) : (
          <Text style={styles.submitBtnText}>
            تأكيد الحجز ({partySize} ضيوف · {selectedTimeLabel})
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ORDA_V3.bg },
  content: { padding: 16, paddingBottom: 34, gap: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { color: ORDA_V3.cream, fontSize: 18, fontWeight: "900" },
  liveBadge: {
    backgroundColor: ORDA_V3.liveTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  liveBadgeText: { color: ORDA_V3.live, fontSize: 11, fontWeight: "800" },
  section: { gap: 8 },
  label: {
    color: ORDA_V3.creamSoft,
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
  },
  venueChipsRow: { gap: 8, paddingVertical: 2 },
  venueChip: {
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
  },
  venueChipActive: {
    backgroundColor: ORDA_V3.gold,
    borderColor: ORDA_V3.gold,
  },
  venueChipText: { color: ORDA_V3.muted, fontSize: 12.5, fontWeight: "700" },
  venueChipTextActive: { color: ORDA_V3.bg, fontWeight: "900" },
  selectedVenueCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
  },
  crownIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: ORDA_V3.goldTint,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedVenueText: { flex: 1, alignItems: "flex-end" },
  selectedVenueHint: { color: ORDA_V3.gold, fontSize: 10.5, fontWeight: "800" },
  selectedVenueName: { color: ORDA_V3.cream, fontSize: 15, fontWeight: "900", marginTop: 2 },
  selectedVenueSub: { color: ORDA_V3.muted, fontSize: 11.5, marginTop: 2 },
  grid5: { flexDirection: "row", gap: 8 },
  grid3: { flexDirection: "row", gap: 8 },
  grid3Wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  grid2: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pillBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "center",
  },
  timeBtn: {
    width: "31.5%",
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "center",
  },
  dateCard: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "center",
    gap: 2,
  },
  dateMain: { color: ORDA_V3.cream, fontSize: 12.5, fontWeight: "800" },
  dateSub: { color: ORDA_V3.muted, fontSize: 11, fontWeight: "700" },
  pillBtnActive: {
    backgroundColor: ORDA_V3.gold,
    borderColor: ORDA_V3.gold,
  },
  pillBtnText: { color: ORDA_V3.creamSoft, fontSize: 12.5, fontWeight: "800" },
  pillBtnTextActive: { color: ORDA_V3.bg, fontWeight: "900" },
  areaBtn: {
    width: "48.5%",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "flex-end",
  },
  areaBtnActive: {
    backgroundColor: ORDA_V3.goldTint,
    borderColor: ORDA_V3.gold,
  },
  areaBtnText: { color: ORDA_V3.creamSoft, fontSize: 12.5, fontWeight: "800" },
  preOrderCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: ORDA_V3.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 12,
  },
  preOrderText: { flex: 1, alignItems: "flex-end" },
  preOrderTitle: { color: ORDA_V3.cream, fontSize: 13, fontWeight: "800" },
  preOrderSub: { color: ORDA_V3.muted, fontSize: 11, marginTop: 2, textAlign: "right" },
  toggleTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#2B2E38",
    padding: 3,
    justifyContent: "center",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: ORDA_V3.bg,
    alignSelf: "flex-end",
  },
  inputsWrap: { gap: 10 },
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
  submitBtn: {
    backgroundColor: ORDA_V3.gold,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 4,
  },
  submitBtnText: { color: ORDA_V3.bg, fontSize: 14.5, fontWeight: "900" },
});
