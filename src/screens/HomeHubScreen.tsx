import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { OrdaV3Logo } from "../components/OrdaV3Logo";
import { resolveImageUrl } from "../lib/api";
import { ORDA_V3 } from "../theme/ordaV3";
import type { LandingRestaurantCard } from "../types/consumer";

interface Props {
  restaurants: LandingRestaurantCard[];
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  city: string;
  onChangeCity: () => void;
  walletBalance: number;
  onOpenWallet: () => void;
  onOpenQr: () => void;
  onOpenVenue: (slug: string, initialOrderMode?: "delivery" | "takeaway") => void;
  onOpenBooking: (slug?: string, presetTime?: string) => void;
  activeSummary?: { ordersCount: number; bookingsCount: number };
  onOpenActivity: () => void;
}

const QUICK_BOOK_TIMES = ["8:00 م", "9:00 م", "10:00 م"];

export function HomeHubScreen({
  restaurants,
  loading,
  refreshing,
  onRefresh,
  city,
  onChangeCity,
  walletBalance,
  onOpenWallet,
  onOpenQr,
  onOpenVenue,
  onOpenBooking,
  activeSummary,
  onOpenActivity,
}: Props) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "dining" | "cafes" | "hotels">("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurants.filter((r) => {
      if (q) {
        const hay = `${r.nameAr} ${r.nameEn} ${r.taglineAr} ${r.taglineEn} ${r.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeFilter === "hotels") {
        const h = `${r.nameAr} ${r.nameEn} ${r.taglineAr}`.toLowerCase();
        return h.includes("فندق") || h.includes("hotel") || h.includes("لاونج") || h.includes("lounge");
      }
      if (activeFilter === "cafes") {
        const h = `${r.nameAr} ${r.nameEn} ${r.taglineAr}`.toLowerCase();
        return h.includes("كاف") || h.includes("قهو") || h.includes("cafe") || h.includes("coffee") || r.theme === "aroma";
      }
      return true;
    });
  }, [restaurants, query, activeFilter]);

  const tap = () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

  const services: Array<{
    key: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    onPress: () => void;
  }> = [
    {
      key: "pickup",
      label: "استلام سريع",
      icon: "bag-handle-outline",
      onPress: () => {
        tap();
        if (restaurants[0]) onOpenVenue(restaurants[0].slug, "takeaway");
      },
    },
    {
      key: "hotels",
      label: "فنادق 5★",
      icon: "business-outline",
      onPress: () => {
        tap();
        setActiveFilter((prev) => (prev === "hotels" ? "all" : "hotels"));
      },
    },
    {
      key: "qr",
      label: "مسح QR",
      icon: "qr-code-outline",
      onPress: () => {
        tap();
        onOpenQr();
      },
    },
    {
      key: "offers",
      label: "عروض اليوم",
      icon: "sparkles-outline",
      onPress: () => {
        tap();
        setActiveFilter("all");
      },
    },
    {
      key: "cafes",
      label: "كافيهات",
      icon: "cafe-outline",
      onPress: () => {
        tap();
        setActiveFilter((prev) => (prev === "cafes" ? "all" : "cafes"));
      },
    },
    {
      key: "vip",
      label: "مناسبات VIP",
      icon: "ribbon-outline",
      onPress: () => {
        tap();
        onOpenBooking(restaurants[0]?.slug, "9:00 م");
      },
    },
    {
      key: "wallet",
      label: "المحفظة",
      icon: "wallet-outline",
      onPress: () => {
        tap();
        onOpenWallet();
      },
    },
    {
      key: "activity",
      label: "حجوزاتي",
      icon: "calendar-outline",
      onPress: () => {
        tap();
        onOpenActivity();
      },
    },
  ];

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
      {/* Top Bar: Orda V3.0 Swirl + Location + Wallet + QR */}
      <View style={styles.topBar}>
        <View style={styles.topLeftActions}>
          <Pressable
            onPress={() => {
              tap();
              onOpenQr();
            }}
            style={styles.qrQuickBtn}
          >
            <Ionicons name="qr-code-outline" size={18} color={ORDA_V3.gold} />
          </Pressable>
          <Pressable
            onPress={() => {
              tap();
              onOpenWallet();
            }}
            style={styles.walletPill}
          >
            <Text style={styles.walletPillText}>
              {walletBalance.toFixed(1)} د.ل
            </Text>
            <View style={styles.goldDot} />
          </Pressable>
        </View>

        <Pressable
          onPress={() => {
            tap();
            onChangeCity();
          }}
          style={styles.brandLocationRow}
        >
          <View style={styles.locationTextWrap}>
            <Text style={styles.locationHint}>التوصيل والحجز في</Text>
            <View style={styles.locationValueRow}>
              <Ionicons name="chevron-down" size={13} color={ORDA_V3.gold} />
              <Text style={styles.locationValue} numberOfLines={1}>
                {city}
              </Text>
            </View>
          </View>
          <OrdaV3Logo size={34} />
        </Pressable>
      </View>

      {/* Unified Search Bar */}
      <View style={styles.searchWrap}>
        {query ? (
          <Pressable onPress={() => setQuery("")} style={styles.clearSearch}>
            <Ionicons name="close-circle" size={17} color={ORDA_V3.subtle} />
          </Pressable>
        ) : null}
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث عن مطعم، وجبة، فندق، أو احجز طاولة..."
          placeholderTextColor={ORDA_V3.subtle}
          style={styles.searchInput}
          textAlign="right"
        />
        <Ionicons name="search-outline" size={18} color={ORDA_V3.gold} />
      </View>

      {/* Active Orders / Bookings Live Pill */}
      {activeSummary &&
      (activeSummary.ordersCount > 0 || activeSummary.bookingsCount > 0) ? (
        <Pressable onPress={onOpenActivity} style={styles.liveStrip}>
          <Ionicons name="chevron-back" size={16} color={ORDA_V3.gold} />
          <Text style={styles.liveStripText}>
            لديك {activeSummary.ordersCount > 0 ? `${activeSummary.ordersCount} طلب نشط` : ""}
            {activeSummary.ordersCount > 0 && activeSummary.bookingsCount > 0 ? " · " : ""}
            {activeSummary.bookingsCount > 0 ? `${activeSummary.bookingsCount} حجز طاولة مؤكد` : ""}
          </Text>
          <View style={styles.liveDot} />
        </Pressable>
      ) : null}

      {/* TWO HERO PILLARS: Food Ordering + VIP Table Booking Side-by-Side */}
      <View style={styles.pillarsRow}>
        <Pressable
          onPress={() => {
            tap();
            onOpenBooking(restaurants[0]?.slug, "8:30 م");
          }}
          style={styles.pillarHalf}
        >
          <LinearGradient
            colors={["#1B212C", "#13151C"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pillarBookCard}
          >
            <View style={styles.pillarTop}>
              <View style={styles.liveBadge}>
                <Text style={styles.liveBadgeText}>تأكيد فوري</Text>
              </View>
              <View style={styles.pillarBookIcon}>
                <Ionicons name="calendar-outline" size={20} color={ORDA_V3.gold} />
              </View>
            </View>
            <View style={styles.pillarBottom}>
              <Text style={styles.pillarTitle}>حجز طاولات VIP</Text>
              <Text style={styles.pillarSub}>طاولات، قاعات، وطلب مسبق</Text>
            </View>
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => {
            tap();
            if (restaurants[0]) onOpenVenue(restaurants[0].slug, "delivery");
          }}
          style={styles.pillarHalf}
        >
          <LinearGradient
            colors={["#262015", "#15171F"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pillarFoodCard}
          >
            <View style={styles.pillarTop}>
              <View style={styles.goldBadge}>
                <Text style={styles.goldBadgeText}>0% زيادة</Text>
              </View>
              <View style={styles.pillarFoodIcon}>
                <Ionicons name="restaurant-outline" size={20} color={ORDA_V3.bg} />
              </View>
            </View>
            <View style={styles.pillarBottom}>
              <Text style={styles.pillarTitle}>طلب طعام وتوصيل</Text>
              <Text style={styles.pillarSub}>توصيل مباشر أو استلام</Text>
            </View>
          </LinearGradient>
        </Pressable>
      </View>

      {/* 8-Service Unified Orda Hub Grid */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionMeta}>8 خدمات متكاملة</Text>
        <Text style={styles.sectionTitle}>مجمّع خدمات أوردا</Text>
      </View>
      <View style={styles.servicesGrid}>
        {services.map((srv) => {
          const isFilterActive =
            (srv.key === "hotels" && activeFilter === "hotels") ||
            (srv.key === "cafes" && activeFilter === "cafes");
          return (
            <Pressable
              key={srv.key}
              onPress={srv.onPress}
              style={styles.serviceCell}
            >
              <View
                style={[
                  styles.serviceTile,
                  isFilterActive && styles.serviceTileActive,
                ]}
              >
                <Ionicons
                  name={srv.icon}
                  size={22}
                  color={isFilterActive ? ORDA_V3.bg : ORDA_V3.gold}
                />
              </View>
              <Text style={styles.serviceLabel} numberOfLines={1}>
                {srv.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Orda V3.0 Editorial Hero Banner */}
      <Pressable
        onPress={() => {
          tap();
          onOpenWallet();
        }}
      >
        <LinearGradient
          colors={["#262014", "#15171E", "#1E1910"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={styles.heroPill}>
            <Text style={styles.heroPillText}>
              محفظة أوردا · سداد · ادفعلي · موبي كاش · معاملات
            </Text>
          </View>
          <Text style={styles.heroTitle}>
            اطلب طعامك أو احجز طاولتك بـ{" "}
            <Text style={styles.heroTitleGold}>أسعار المنيو الأصلية</Text>
          </Text>
          <Text style={styles.heroSub}>
            ادفع بضغطة واحدة عبر محفظة أوردا أو البوابات الليبية المحلية
          </Text>
          <View style={styles.heroFooter}>
            <Text style={styles.heroBrandTag}>ORDA.LY</Text>
            <View style={styles.heroCta}>
              <Text style={styles.heroCtaText}>افتح المحفظة ←</Text>
            </View>
          </View>
        </LinearGradient>
      </Pressable>

      {/* Live Venues List from https://orda.ly/api/restaurants */}
      <View style={styles.sectionHeader}>
        {activeFilter !== "all" ? (
          <Pressable onPress={() => setActiveFilter("all")}>
            <Text style={styles.sectionMeta}>عرض الكل</Text>
          </Pressable>
        ) : (
          <Text style={styles.sectionMeta}>{filtered.length} وجهة متاحة</Text>
        )}
        <Text style={styles.sectionTitle}>اطلب الآن أو احجز طاولتك الليلة</Text>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={ORDA_V3.gold} />
          <Text style={styles.loadingText}>جاري تحميل مطاعم وفنادق أوردا...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="restaurant-outline" size={28} color={ORDA_V3.gold} />
          <Text style={styles.emptyText}>
            لا توجد نتائج مطابقة حالياً — اسحب للتحديث أو امسح البحث
          </Text>
        </View>
      ) : (
        <View style={styles.venuesList}>
          {filtered.map((venue) => {
            const cover = resolveImageUrl(venue.logoImage || venue.coverImage);
            return (
              <View key={venue.slug} style={styles.venueCard}>
                <View style={styles.venueTopRow}>
                  <Pressable
                    onPress={() => {
                      tap();
                      onOpenVenue(venue.slug, "delivery");
                    }}
                    style={styles.orderMiniBtn}
                  >
                    <Text style={styles.orderMiniBtnText}>اطلب طعام</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      tap();
                      onOpenVenue(venue.slug, "delivery");
                    }}
                    style={styles.venueInfoRow}
                  >
                    <View style={styles.venueTextWrap}>
                      <View style={styles.venueTitleRow}>
                        <Text style={styles.venueRating}>
                          ★ {(venue.rating || 4.8).toFixed(1)}
                        </Text>
                        <Text style={styles.venueName} numberOfLines={1}>
                          {venue.nameAr}
                        </Text>
                      </View>
                      <Text style={styles.venueTagline} numberOfLines={1}>
                        {venue.taglineAr || `${venue.itemsCount} صنف متاح`}
                      </Text>
                    </View>

                    <View style={styles.venueThumb}>
                      {cover ? (
                        <Image
                          source={{ uri: cover }}
                          style={styles.venueThumbImg}
                        />
                      ) : (
                        <Ionicons
                          name="restaurant-outline"
                          size={22}
                          color={ORDA_V3.gold}
                        />
                      )}
                    </View>
                  </Pressable>
                </View>

                {/* Quick Tonight Table Booking Time Slots */}
                <View style={styles.venueBookRow}>
                  <View style={styles.timeChipsRow}>
                    {QUICK_BOOK_TIMES.map((time) => (
                      <Pressable
                        key={time}
                        onPress={() => {
                          tap();
                          onOpenBooking(venue.slug, time);
                        }}
                        style={styles.timeChip}
                      >
                        <Text style={styles.timeChipText}>{time}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text style={styles.bookRowLabel}>احجز الليلة:</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ORDA_V3.bg,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
    gap: 16,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  topLeftActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  qrQuickBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: ORDA_V3.goldTint,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  walletPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 13,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
  },
  walletPillText: {
    color: ORDA_V3.cream,
    fontSize: 12,
    fontWeight: "800",
  },
  goldDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: ORDA_V3.gold,
  },
  brandLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
  },
  locationTextWrap: {
    alignItems: "flex-end",
  },
  locationHint: {
    color: ORDA_V3.subtle,
    fontSize: 10,
    fontWeight: "600",
  },
  locationValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 1,
  },
  locationValue: {
    color: ORDA_V3.cream,
    fontSize: 13,
    fontWeight: "800",
    maxWidth: 135,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ORDA_V3.surfaceSoft,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: ORDA_V3.cream,
    fontSize: 13,
    fontWeight: "500",
  },
  clearSearch: {
    padding: 2,
  },
  liveStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: ORDA_V3.liveTint,
    borderWidth: 1,
    borderColor: "rgba(16,185,129,0.28)",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  liveStripText: {
    flex: 1,
    color: ORDA_V3.cream,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ORDA_V3.live,
  },
  pillarsRow: {
    flexDirection: "row",
    gap: 10,
  },
  pillarHalf: {
    flex: 1,
  },
  pillarFoodCard: {
    borderRadius: 24,
    padding: 14,
    minHeight: 132,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
  },
  pillarBookCard: {
    borderRadius: 24,
    padding: 14,
    minHeight: 132,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: ORDA_V3.borderStrong,
  },
  pillarTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pillarFoodIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: ORDA_V3.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  pillarBookIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  goldBadge: {
    backgroundColor: ORDA_V3.goldTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  goldBadgeText: {
    color: ORDA_V3.gold,
    fontSize: 10,
    fontWeight: "800",
  },
  liveBadge: {
    backgroundColor: ORDA_V3.liveTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  liveBadgeText: {
    color: ORDA_V3.live,
    fontSize: 10,
    fontWeight: "800",
  },
  pillarBottom: {
    alignItems: "flex-end",
    marginTop: 14,
  },
  pillarTitle: {
    color: ORDA_V3.cream,
    fontSize: 14,
    fontWeight: "800",
  },
  pillarSub: {
    color: ORDA_V3.muted,
    fontSize: 11,
    marginTop: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  sectionTitle: {
    color: ORDA_V3.cream,
    fontSize: 14,
    fontWeight: "800",
  },
  sectionMeta: {
    color: ORDA_V3.gold,
    fontSize: 11.5,
    fontWeight: "700",
  },
  servicesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 14,
  },
  serviceCell: {
    width: "23%",
    alignItems: "center",
    gap: 6,
  },
  serviceTile: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 20,
    backgroundColor: ORDA_V3.tile,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceTileActive: {
    backgroundColor: ORDA_V3.gold,
    borderColor: ORDA_V3.gold,
  },
  serviceLabel: {
    color: ORDA_V3.creamSoft,
    fontSize: 11,
    fontWeight: "700",
  },
  heroBanner: {
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    alignItems: "flex-end",
    gap: 6,
  },
  heroPill: {
    backgroundColor: ORDA_V3.goldTint,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroPillText: {
    color: ORDA_V3.gold,
    fontSize: 10,
    fontWeight: "800",
  },
  heroTitle: {
    color: ORDA_V3.cream,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "right",
    lineHeight: 24,
  },
  heroTitleGold: {
    color: ORDA_V3.gold,
  },
  heroSub: {
    color: ORDA_V3.muted,
    fontSize: 12,
    textAlign: "right",
  },
  heroFooter: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  heroBrandTag: {
    color: "rgba(201,164,92,0.7)",
    fontSize: 10.5,
    fontWeight: "900",
    letterSpacing: 1.8,
  },
  heroCta: {
    backgroundColor: ORDA_V3.gold,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
  },
  heroCtaText: {
    color: ORDA_V3.bg,
    fontSize: 11.5,
    fontWeight: "800",
  },
  loadingBox: {
    paddingVertical: 32,
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    color: ORDA_V3.muted,
    fontSize: 12,
  },
  emptyBox: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  emptyText: {
    color: ORDA_V3.muted,
    fontSize: 12,
    textAlign: "center",
  },
  venuesList: {
    gap: 12,
  },
  venueCard: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 12,
  },
  venueTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  orderMiniBtn: {
    backgroundColor: ORDA_V3.gold,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  orderMiniBtnText: {
    color: ORDA_V3.bg,
    fontSize: 11,
    fontWeight: "800",
  },
  venueInfoRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
  },
  venueTextWrap: {
    flex: 1,
    alignItems: "flex-end",
  },
  venueTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  venueName: {
    color: ORDA_V3.cream,
    fontSize: 14,
    fontWeight: "800",
    flexShrink: 1,
  },
  venueRating: {
    color: ORDA_V3.gold,
    fontSize: 11,
    fontWeight: "800",
  },
  venueTagline: {
    color: ORDA_V3.muted,
    fontSize: 11.5,
    marginTop: 2,
  },
  venueThumb: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: ORDA_V3.surfaceSoft,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  venueThumbImg: {
    width: "100%",
    height: "100%",
  },
  venueBookRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: ORDA_V3.border,
  },
  bookRowLabel: {
    color: ORDA_V3.muted,
    fontSize: 11,
    fontWeight: "600",
  },
  timeChipsRow: {
    flexDirection: "row",
    gap: 6,
  },
  timeChip: {
    backgroundColor: ORDA_V3.surfaceSoft,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  timeChipText: {
    color: ORDA_V3.gold,
    fontSize: 11,
    fontWeight: "800",
  },
});
