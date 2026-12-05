import React from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { ORDA_V3 } from "../theme/ordaV3";
import type {
  ConfirmedBooking,
  GuestBookingArea,
  OrderStatus,
  TrackedOrder,
} from "../types/consumer";

interface Props {
  orders: TrackedOrder[];
  bookings: ConfirmedBooking[];
  refreshing: boolean;
  onRefresh: () => void;
  onOpenVenue: (slug: string) => void;
  onStartBooking: () => void;
}

const STATUS_META: Record<
  OrderStatus,
  { label: string; progress: number; color: string }
> = {
  pending: { label: "تم الاستلام في الكاشير", progress: 0.28, color: ORDA_V3.gold },
  preparing: { label: "جاري التحضير في المطبخ", progress: 0.62, color: ORDA_V3.gold },
  ready: { label: "جاهز للاستلام / التسليم", progress: 0.85, color: ORDA_V3.live },
  on_the_way: { label: "في الطريق مع السائق", progress: 0.85, color: ORDA_V3.live },
  completed: { label: "مكتمل بالعافية ✓", progress: 1, color: ORDA_V3.live },
  cancelled: { label: "ملغي", progress: 0, color: ORDA_V3.danger },
};

const AREA_LABELS: Record<GuestBookingArea, string> = {
  vip_hall: "صالة VIP خاصة",
  terrace: "تراس خارجي",
  main: "الصالة الرئيسية",
  private_room: "غرفة خاصة",
};

export function ActivityScreen({
  orders,
  bookings,
  refreshing,
  onRefresh,
  onOpenVenue,
  onStartBooking,
}: Props) {
  const isEmpty = orders.length === 0 && bookings.length === 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={ORDA_V3.gold}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.meta}>تحديث تلقائي حي</Text>
        <Text style={styles.title}>طلباتي وحجوزاتي</Text>
      </View>

      {isEmpty ? (
        <View style={styles.emptyCard}>
          <Ionicons name="receipt-outline" size={34} color={ORDA_V3.gold} />
          <Text style={styles.emptyTitle}>لا توجد طلبات أو حجوزات بعد</Text>
          <Text style={styles.emptySub}>
            عندما تطلب وجبة أو تحجز طاولة VIP ستظهر هنا مع التتبع الحي وتذكرة الدخول
          </Text>
          <Pressable onPress={onStartBooking} style={styles.goldBtn}>
            <Text style={styles.goldBtnText}>احجز طاولة الليلة</Text>
          </Pressable>
        </View>
      ) : null}

      {bookings.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>حجوزات الطاولات وقاعات VIP</Text>
          {bookings.map((bk) => (
            <LinearGradient
              key={bk.id}
              colors={["#262014", "#161820"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.bookingTicket}
            >
              <View style={styles.ticketTop}>
                <Text style={styles.liveText}>✓ مسجّل لدى المطعم</Text>
                <View style={styles.codePill}>
                  <Text style={styles.codePillText}>{bk.bookingCode}</Text>
                </View>
              </View>

              <Text style={styles.ticketVenue}>{bk.restaurantNameAr}</Text>
              <Text style={styles.ticketMeta}>
                {bk.date} · {bk.time} · {bk.partySize} ضيوف ·{" "}
                {AREA_LABELS[bk.area] || bk.area}
              </Text>

              <View style={styles.ticketFooter}>
                <Pressable
                  onPress={() => onOpenVenue(bk.restaurantSlug)}
                  style={styles.ticketBtn}
                >
                  <Text style={styles.ticketBtnText}>فتح منيو المطعم</Text>
                </Pressable>
                <Text style={styles.ticketNote}>
                  {bk.hasPreOrder ? "✓ مرفق بطلب مسبق" : "اعرض الكود عند الاستقبال"}
                </Text>
              </View>
            </LinearGradient>
          ))}
        </View>
      ) : null}

      {orders.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>طلبات الطعام المباشرة</Text>
          {orders.map((ord) => {
            const meta = STATUS_META[ord.status] || STATUS_META.pending;
            return (
              <View key={ord.id} style={styles.orderCard}>
                <View style={styles.orderTop}>
                  <Text style={[styles.orderStatus, { color: meta.color }]}>
                    {meta.label}
                  </Text>
                  <Text style={styles.orderVenue}>{ord.restaurantNameAr}</Text>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.round(meta.progress * 100)}%`,
                        backgroundColor: meta.color,
                      },
                    ]}
                  />
                </View>

                <View style={styles.orderBottom}>
                  <Pressable onPress={() => onOpenVenue(ord.restaurantSlug)}>
                    <Text style={styles.reorderLink}>إعادة الطلب</Text>
                  </Pressable>
                  <Text style={styles.orderDetails}>
                    {ord.itemsCount} أصناف · {ord.total.toFixed(1)} {ord.currency} ·{" "}
                    {ord.tableNumber ? `طاولة ${ord.tableNumber}` : ord.paymentLabel}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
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
  meta: { color: ORDA_V3.gold, fontSize: 11.5, fontWeight: "700" },
  emptyCard: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  emptyTitle: { color: ORDA_V3.cream, fontSize: 16, fontWeight: "800" },
  emptySub: {
    color: ORDA_V3.muted,
    fontSize: 12.5,
    textAlign: "center",
    lineHeight: 19,
  },
  goldBtn: {
    marginTop: 6,
    backgroundColor: ORDA_V3.gold,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
  },
  goldBtnText: { color: ORDA_V3.bg, fontWeight: "900", fontSize: 13 },
  section: { gap: 10 },
  sectionTitle: {
    color: ORDA_V3.creamSoft,
    fontSize: 13.5,
    fontWeight: "800",
    textAlign: "right",
  },
  bookingTicket: {
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    gap: 8,
  },
  ticketTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  codePill: {
    backgroundColor: ORDA_V3.goldTint,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  codePillText: { color: ORDA_V3.gold, fontSize: 11.5, fontWeight: "900" },
  liveText: { color: ORDA_V3.live, fontSize: 11, fontWeight: "800" },
  ticketVenue: {
    color: ORDA_V3.cream,
    fontSize: 15.5,
    fontWeight: "900",
    textAlign: "right",
  },
  ticketMeta: {
    color: ORDA_V3.muted,
    fontSize: 12,
    textAlign: "right",
  },
  ticketFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: "rgba(201,164,92,0.2)",
  },
  ticketNote: { color: ORDA_V3.gold, fontSize: 11, fontWeight: "700" },
  ticketBtn: {
    backgroundColor: ORDA_V3.gold,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  ticketBtnText: { color: ORDA_V3.bg, fontSize: 11, fontWeight: "900" },
  orderCard: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 10,
  },
  orderTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderVenue: { color: ORDA_V3.cream, fontSize: 14, fontWeight: "800" },
  orderStatus: { fontSize: 11.5, fontWeight: "800" },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: ORDA_V3.surfaceSoft,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 3 },
  orderBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderDetails: { color: ORDA_V3.muted, fontSize: 11.5 },
  reorderLink: { color: ORDA_V3.gold, fontSize: 12, fontWeight: "800" },
});
