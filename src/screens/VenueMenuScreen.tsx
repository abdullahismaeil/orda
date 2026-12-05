import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { resolveImageUrl } from "../lib/api";
import { ORDA_V3 } from "../theme/ordaV3";
import type { CartItem, MenuItem, PublicRestaurant } from "../types/consumer";

interface Props {
  restaurant: PublicRestaurant | null;
  loading: boolean;
  error: string | null;
  tableNumber?: string;
  cart: CartItem[];
  onBack: () => void;
  onOpenBooking: () => void;
  onAddToCart: (item: CartItem) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
  onOpenCheckout: () => void;
}

export function VenueMenuScreen({
  restaurant,
  loading,
  error,
  tableNumber,
  cart,
  onBack,
  onOpenBooking,
  onAddToCart,
  onUpdateCartQty,
  onOpenCheckout,
}: Props) {
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [pickedMods, setPickedMods] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState("");

  const availableItems = useMemo(
    () => (restaurant?.items || []).filter((it) => it.available),
    [restaurant]
  );

  const visibleItems = useMemo(() => {
    if (selectedCat === "all") return availableItems;
    return availableItems.filter((it) => it.categoryId === selectedCat);
  }, [availableItems, selectedCat]);

  const venueCartCount = useMemo(
    () => cart.reduce((s, c) => s + c.quantity, 0),
    [cart]
  );
  const venueCartTotal = useMemo(
    () => cart.reduce((s, c) => s + c.unitPrice * c.quantity, 0),
    [cart]
  );

  const tap = () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

  const handleQuickAdd = (item: MenuItem) => {
    if (!restaurant) return;
    tap();
    const hasChoices =
      (item.modifiers && item.modifiers.length > 0) ||
      (item.optionGroups && item.optionGroups.length > 0);
    if (hasChoices) {
      setActiveItem(item);
      setPickedMods([]);
      setItemNote("");
      return;
    }
    const key = `${restaurant.slug}:${item.id}`;
    onAddToCart({
      key,
      restaurantSlug: restaurant.slug,
      restaurantNameAr: restaurant.nameAr,
      currency: restaurant.currency || "د.ل",
      itemId: item.id,
      nameAr: item.nameAr,
      unitPrice: Number(item.price) || 0,
      quantity: 1,
      selectedModifiers: [],
    });
  };

  const confirmModalAdd = () => {
    if (!restaurant || !activeItem) return;
    tap();
    let delta = 0;
    for (const m of activeItem.modifiers || []) {
      if (pickedMods.includes(m.labelAr)) delta += Number(m.priceDelta) || 0;
    }
    for (const g of activeItem.optionGroups || []) {
      for (const opt of g.options || []) {
        const label = `${g.nameAr}: ${opt.labelAr}`;
        if (pickedMods.includes(label)) delta += Number(opt.priceDelta) || 0;
      }
    }
    const sorted = [...pickedMods].sort();
    const key = `${restaurant.slug}:${activeItem.id}:${sorted.join("|")}:${itemNote.trim()}`;
    onAddToCart({
      key,
      restaurantSlug: restaurant.slug,
      restaurantNameAr: restaurant.nameAr,
      currency: restaurant.currency || "د.ل",
      itemId: activeItem.id,
      nameAr: activeItem.nameAr,
      unitPrice: (Number(activeItem.price) || 0) + delta,
      quantity: 1,
      selectedModifiers: sorted,
      note: itemNote.trim() || undefined,
    });
    setActiveItem(null);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={ORDA_V3.gold} size="large" />
        <Text style={styles.centerText}>جاري تحميل المنيو المباشر...</Text>
      </View>
    );
  }

  if (error || !restaurant) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={38} color={ORDA_V3.gold} />
        <Text style={styles.centerText}>{error || "تعذر تحميل المطعم"}</Text>
        <Pressable onPress={onBack} style={styles.backFallbackBtn}>
          <Text style={styles.backFallbackText}>العودة للرئيسية</Text>
        </Pressable>
      </View>
    );
  }

  const coverUrl = resolveImageUrl(restaurant.coverImage);
  const currency = restaurant.currency || "د.ل";

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: venueCartCount > 0 ? 98 : 30 }}
      >
        {/* Cover & Header */}
        <View style={styles.coverWrap}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.coverImg} />
          ) : (
            <View style={[styles.coverImg, styles.coverPlaceholder]} />
          )}
          <View style={styles.coverOverlay} />

          <View style={styles.coverTopRow}>
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>
                {restaurant.isOpen ? "متصل بكاشير أوردا" : "مغلق حالياً"}
              </Text>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: restaurant.isOpen
                      ? ORDA_V3.live
                      : ORDA_V3.danger,
                  },
                ]}
              />
            </View>
            <Pressable onPress={onBack} style={styles.backBtn}>
              <Ionicons name="arrow-forward" size={19} color={ORDA_V3.cream} />
            </Pressable>
          </View>

          <View style={styles.venueHeaderBottom}>
            <Pressable onPress={onOpenBooking} style={styles.bookInlineBtn}>
              <Ionicons name="calendar-outline" size={14} color={ORDA_V3.gold} />
              <Text style={styles.bookInlineText}>احجز طاولة VIP</Text>
            </Pressable>
            <View style={styles.venueHeadText}>
              <Text style={styles.venueTitle}>{restaurant.nameAr}</Text>
              <Text style={styles.venueMeta}>
                ★ {(restaurant.rating || 4.8).toFixed(1)} ·{" "}
                {restaurant.city || "ليبيا"} · أسعار المنيو الأصلية
              </Text>
            </View>
          </View>
        </View>

        {tableNumber ? (
          <View style={styles.tableBanner}>
            <Text style={styles.tableBannerText}>
              تم ربط الطلب تلقائياً بالطاولة رقم {tableNumber} عبر QR
            </Text>
            <Ionicons name="qr-code-outline" size={16} color={ORDA_V3.gold} />
          </View>
        ) : null}

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catsRow}
        >
          <Pressable
            onPress={() => setSelectedCat("all")}
            style={[
              styles.catPill,
              selectedCat === "all" && styles.catPillActive,
            ]}
          >
            <Text
              style={[
                styles.catPillText,
                selectedCat === "all" && styles.catPillTextActive,
              ]}
            >
              الكل ({availableItems.length})
            </Text>
          </Pressable>
          {restaurant.categories.map((cat) => {
            const active = selectedCat === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCat(cat.id)}
                style={[styles.catPill, active && styles.catPillActive]}
              >
                <Text
                  style={[
                    styles.catPillText,
                    active && styles.catPillTextActive,
                  ]}
                >
                  {cat.nameAr}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Menu Items */}
        <View style={styles.itemsList}>
          {visibleItems.map((item) => {
            const img = resolveImageUrl(item.image);
            const simpleKey = `${restaurant.slug}:${item.id}`;
            const inCart = cart.find((c) => c.key === simpleKey);
            return (
              <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemBody}>
                  {item.popular ? (
                    <View style={styles.popularBadge}>
                      <Text style={styles.popularBadgeText}>الأكثر طلباً</Text>
                    </View>
                  ) : null}
                  <Text style={styles.itemName}>{item.nameAr}</Text>
                  {item.descriptionAr ? (
                    <Text style={styles.itemDesc} numberOfLines={2}>
                      {item.descriptionAr}
                    </Text>
                  ) : null}

                  <View style={styles.itemBottomRow}>
                    {inCart ? (
                      <View style={styles.qtyStepper}>
                        <Pressable
                          onPress={() => {
                            tap();
                            onUpdateCartQty(inCart.key, 1);
                          }}
                          style={styles.qtyBtn}
                        >
                          <Text style={styles.qtyBtnPlus}>+</Text>
                        </Pressable>
                        <Text style={styles.qtyNum}>{inCart.quantity}</Text>
                        <Pressable
                          onPress={() => {
                            tap();
                            onUpdateCartQty(inCart.key, -1);
                          }}
                          style={styles.qtyBtn}
                        >
                          <Text style={styles.qtyBtnMinus}>−</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => handleQuickAdd(item)}
                        style={styles.addBtn}
                      >
                        <Text style={styles.addBtnText}>+ أضف</Text>
                      </Pressable>
                    )}

                    <Text style={styles.itemPrice}>
                      {Number(item.price).toFixed(1)} {currency}
                    </Text>
                  </View>
                </View>

                {img ? (
                  <Image source={{ uri: img }} style={styles.itemImg} />
                ) : (
                  <View style={styles.itemImgPlaceholder}>
                    <Ionicons
                      name="restaurant-outline"
                      size={22}
                      color={ORDA_V3.gold}
                    />
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Sticky Gold Checkout Bar */}
      {venueCartCount > 0 ? (
        <View style={styles.stickyBarWrap}>
          <Pressable onPress={onOpenCheckout} style={styles.stickyBar}>
            <Text style={styles.stickyTotal}>
              {venueCartTotal.toFixed(1)} {currency}
            </Text>
            <Text style={styles.stickyLabel}>إتمام الطلب والدفع</Text>
            <View style={styles.stickyCountBadge}>
              <Text style={styles.stickyCountText}>{venueCartCount}</Text>
            </View>
          </Pressable>
        </View>
      ) : null}

      {/* Options / Modifiers Modal */}
      <Modal
        visible={Boolean(activeItem)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setActiveItem(null)}
      >
        {activeItem ? (
          <View style={styles.modalRoot}>
            <View style={styles.modalHeader}>
              <Pressable
                onPress={() => setActiveItem(null)}
                style={styles.backBtn}
              >
                <Ionicons name="close" size={19} color={ORDA_V3.cream} />
              </Pressable>
              <Text style={styles.modalTitle}>{activeItem.nameAr}</Text>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent}>
              {(activeItem.optionGroups || []).map((grp) => (
                <View key={grp.id} style={styles.optGroup}>
                  <Text style={styles.optGroupTitle}>
                    {grp.nameAr} {grp.required ? "(مطلوب)" : "(اختياري)"}
                  </Text>
                  {(grp.options || []).map((opt) => {
                    const label = `${grp.nameAr}: ${opt.labelAr}`;
                    const checked = pickedMods.includes(label);
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => {
                          tap();
                          setPickedMods((prev) =>
                            prev.includes(label)
                              ? prev.filter((x) => x !== label)
                              : [...prev, label]
                          );
                        }}
                        style={[
                          styles.optRow,
                          checked && styles.optRowActive,
                        ]}
                      >
                        <Text style={styles.optPrice}>
                          {opt.priceDelta > 0
                            ? `+${opt.priceDelta} ${currency}`
                            : "مجاني"}
                        </Text>
                        <Text style={styles.optLabel}>{opt.labelAr}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}

              {(activeItem.modifiers || []).length > 0 ? (
                <View style={styles.optGroup}>
                  <Text style={styles.optGroupTitle}>إضافات</Text>
                  {(activeItem.modifiers || []).map((m) => {
                    const checked = pickedMods.includes(m.labelAr);
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => {
                          tap();
                          setPickedMods((prev) =>
                            prev.includes(m.labelAr)
                              ? prev.filter((x) => x !== m.labelAr)
                              : [...prev, m.labelAr]
                          );
                        }}
                        style={[
                          styles.optRow,
                          checked && styles.optRowActive,
                        ]}
                      >
                        <Text style={styles.optPrice}>
                          {m.priceDelta > 0
                            ? `+${m.priceDelta} ${currency}`
                            : "مجاني"}
                        </Text>
                        <Text style={styles.optLabel}>{m.labelAr}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              <View style={styles.optGroup}>
                <Text style={styles.optGroupTitle}>ملاحظة للمطبخ (اختياري)</Text>
                <TextInput
                  value={itemNote}
                  onChangeText={setItemNote}
                  placeholder="مثال: بدون بصل / درجة الاستواء وسط"
                  placeholderTextColor={ORDA_V3.subtle}
                  style={styles.noteInput}
                  textAlign="right"
                />
              </View>
            </ScrollView>

            <Pressable onPress={confirmModalAdd} style={styles.confirmModalBtn}>
              <Text style={styles.confirmModalBtnText}>إضافة إلى السلة</Text>
            </Pressable>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: ORDA_V3.bg,
  },
  center: {
    flex: 1,
    backgroundColor: ORDA_V3.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  centerText: {
    color: ORDA_V3.muted,
    fontSize: 13,
    textAlign: "center",
  },
  backFallbackBtn: {
    backgroundColor: ORDA_V3.gold,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
  },
  backFallbackText: {
    color: ORDA_V3.bg,
    fontWeight: "800",
  },
  coverWrap: {
    height: 185,
    justifyContent: "space-between",
    padding: 16,
    position: "relative",
  },
  coverImg: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  coverPlaceholder: {
    backgroundColor: "#191712",
  },
  coverOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(10,11,14,0.68)",
  },
  coverTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(24,26,33,0.88)",
    borderWidth: 1,
    borderColor: ORDA_V3.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(18,19,24,0.86)",
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
  },
  statusPillText: {
    color: ORDA_V3.cream,
    fontSize: 11,
    fontWeight: "700",
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  venueHeaderBottom: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 10,
  },
  bookInlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: ORDA_V3.goldTint,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  bookInlineText: {
    color: ORDA_V3.gold,
    fontSize: 11,
    fontWeight: "800",
  },
  venueHeadText: {
    flex: 1,
    alignItems: "flex-end",
  },
  venueTitle: {
    color: ORDA_V3.cream,
    fontSize: 18,
    fontWeight: "900",
  },
  venueMeta: {
    color: ORDA_V3.creamSoft,
    fontSize: 11.5,
    marginTop: 2,
  },
  tableBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    backgroundColor: ORDA_V3.goldTint,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  tableBannerText: {
    color: ORDA_V3.gold,
    fontSize: 12,
    fontWeight: "700",
  },
  catsRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  catPillActive: {
    backgroundColor: ORDA_V3.gold,
    borderColor: ORDA_V3.gold,
  },
  catPillText: {
    color: ORDA_V3.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  catPillTextActive: {
    color: ORDA_V3.bg,
    fontWeight: "800",
  },
  itemsList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: ORDA_V3.card,
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  itemBody: {
    flex: 1,
    alignItems: "flex-end",
    gap: 4,
  },
  popularBadge: {
    backgroundColor: ORDA_V3.goldTint,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
  },
  popularBadgeText: {
    color: ORDA_V3.gold,
    fontSize: 10,
    fontWeight: "800",
  },
  itemName: {
    color: ORDA_V3.cream,
    fontSize: 14,
    fontWeight: "800",
    textAlign: "right",
  },
  itemDesc: {
    color: ORDA_V3.muted,
    fontSize: 11.5,
    textAlign: "right",
    lineHeight: 17,
  },
  itemBottomRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  itemPrice: {
    color: ORDA_V3.gold,
    fontSize: 14,
    fontWeight: "900",
  },
  addBtn: {
    backgroundColor: ORDA_V3.gold,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 99,
  },
  addBtnText: {
    color: ORDA_V3.bg,
    fontSize: 12,
    fontWeight: "800",
  },
  qtyStepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ORDA_V3.surfaceSoft,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    paddingHorizontal: 6,
    paddingVertical: 3,
    gap: 10,
  },
  qtyBtn: {
    paddingHorizontal: 6,
  },
  qtyBtnPlus: {
    color: ORDA_V3.gold,
    fontSize: 16,
    fontWeight: "900",
  },
  qtyBtnMinus: {
    color: ORDA_V3.muted,
    fontSize: 16,
    fontWeight: "900",
  },
  qtyNum: {
    color: ORDA_V3.cream,
    fontSize: 13,
    fontWeight: "800",
  },
  itemImg: {
    width: 82,
    height: 82,
    borderRadius: 16,
    backgroundColor: ORDA_V3.surfaceSoft,
  },
  itemImgPlaceholder: {
    width: 82,
    height: 82,
    borderRadius: 16,
    backgroundColor: ORDA_V3.surfaceSoft,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stickyBarWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 14,
  },
  stickyBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: ORDA_V3.gold,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  stickyTotal: {
    color: ORDA_V3.bg,
    fontSize: 14,
    fontWeight: "900",
  },
  stickyLabel: {
    color: ORDA_V3.bg,
    fontSize: 14,
    fontWeight: "800",
  },
  stickyCountBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(10,11,14,0.18)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  stickyCountText: {
    color: ORDA_V3.bg,
    fontSize: 12,
    fontWeight: "900",
  },
  modalRoot: {
    flex: 1,
    backgroundColor: ORDA_V3.bg,
    padding: 20,
    gap: 14,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: {
    color: ORDA_V3.cream,
    fontSize: 16,
    fontWeight: "800",
    flex: 1,
    textAlign: "right",
  },
  modalContent: {
    gap: 16,
    paddingBottom: 24,
  },
  optGroup: {
    gap: 8,
  },
  optGroupTitle: {
    color: ORDA_V3.gold,
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
  },
  optRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optRowActive: {
    backgroundColor: ORDA_V3.goldTint,
    borderColor: ORDA_V3.gold,
  },
  optLabel: {
    color: ORDA_V3.cream,
    fontSize: 13,
    fontWeight: "700",
  },
  optPrice: {
    color: ORDA_V3.gold,
    fontSize: 12,
    fontWeight: "700",
  },
  noteInput: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: ORDA_V3.cream,
    fontSize: 13,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  confirmModalBtn: {
    backgroundColor: ORDA_V3.gold,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
  },
  confirmModalBtnText: {
    color: ORDA_V3.bg,
    fontSize: 14,
    fontWeight: "900",
  },
});
