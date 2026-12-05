import React, { useState } from "react";
import {
  Modal,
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
import { ORDA_V3 } from "../theme/ordaV3";
import {
  LIBYAN_GATEWAYS,
  type LibyanGateway,
  type WalletTransaction,
} from "../types/consumer";

interface Props {
  balance: number;
  transactions: WalletTransaction[];
  onTopUpSuccess: (amount: number, gateway: LibyanGateway) => void;
}

const PRESET_AMOUNTS = [25, 50, 100, 200];

export function WalletScreen({ balance, transactions, onTopUpSuccess }: Props) {
  const [showGateways, setShowGateways] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState<LibyanGateway | null>(
    null
  );
  const [amountInput, setAmountInput] = useState("50");
  const [phoneInput, setPhoneInput] = useState("");

  const tap = () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

  const confirmTopUp = () => {
    if (!selectedGateway) return;
    const numeric = Math.max(5, Math.min(2000, Number(amountInput) || 50));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    onTopUpSuccess(numeric, selectedGateway);
    setSelectedGateway(null);
    setShowGateways(false);
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.clubPill}>
            <Text style={styles.clubPillText}>Orda Club</Text>
          </View>
          <Text style={styles.title}>محفظة أوردا</Text>
        </View>

        {/* Champagne Gold Metallic Orda Wallet Card */}
        <LinearGradient
          colors={["#DFC285", "#C9A45C", "#9E7A36"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.walletCard}
        >
          <View style={styles.cardTopRow}>
            <Text style={styles.cardWordmark}>orda.</Text>
            <Text style={styles.cardLabel}>رصيد محفظة أوردا</Text>
          </View>

          <Text style={styles.balanceValue}>
            {balance.toFixed(1)} <Text style={styles.balanceCur}>د.ل</Text>
          </Text>

          <Pressable
            onPress={() => {
              tap();
              setShowGateways(true);
            }}
            style={styles.topUpBtn}
          >
            <Text style={styles.topUpBtnText}>+ شحن المحفظة بالبوابات الليبية</Text>
          </Pressable>
        </LinearGradient>

        {/* Quick Info */}
        <View style={styles.infoNote}>
          <Text style={styles.infoNoteText}>
            تُستخدم محفظة أوردا للطلب المباشر وحجز الطاولات وخدمة غرف الفنادق بـ
            0% عمولة إضافية، وتدعم سداد، ادفعلي، موبي كاش، معاملات، تداول، والشحن
            النقدي مع المندوب.
          </Text>
        </View>

        {/* Transactions */}
        <Text style={styles.sectionTitle}>المعاملات السابقة</Text>
        <View style={styles.txList}>
          {transactions.map((tx) => (
            <View key={tx.id} style={styles.txCard}>
              <Text
                style={[
                  styles.txAmount,
                  { color: tx.positive ? ORDA_V3.live : ORDA_V3.cream },
                ]}
              >
                {tx.amount === 0
                  ? "—"
                  : `${tx.positive ? "+" : "-"}${Math.abs(tx.amount).toFixed(1)} د.ل`}
              </Text>
              <View style={styles.txCenter}>
                <Text style={styles.txTitle} numberOfLines={1}>
                  {tx.title}
                </Text>
                <Text style={styles.txDate}>{tx.dateLabel}</Text>
              </View>
              <View
                style={[
                  styles.txIcon,
                  {
                    backgroundColor: tx.positive
                      ? ORDA_V3.liveTint
                      : ORDA_V3.goldTint,
                  },
                ]}
              >
                <Ionicons
                  name={tx.positive ? "arrow-down-outline" : "arrow-up-outline"}
                  size={17}
                  color={tx.positive ? ORDA_V3.live : ORDA_V3.gold}
                />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Libyan Gateways Sheet */}
      <Modal
        visible={showGateways}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setSelectedGateway(null);
          setShowGateways(false);
        }}
      >
        <View style={styles.modalRoot}>
          <View style={styles.modalHeader}>
            <Pressable
              onPress={() => {
                if (selectedGateway) setSelectedGateway(null);
                else setShowGateways(false);
              }}
              style={styles.closeBtn}
            >
              <Ionicons
                name={selectedGateway ? "arrow-forward" : "close"}
                size={19}
                color={ORDA_V3.cream}
              />
            </Pressable>
            <Text style={styles.modalTitle}>
              {selectedGateway
                ? `شحن عبر ${selectedGateway.name}`
                : "حدد طريقة الشحن"}
            </Text>
          </View>

          {!selectedGateway ? (
            <ScrollView contentContainerStyle={styles.gatewaysList}>
              {LIBYAN_GATEWAYS.map((gw) => (
                <Pressable
                  key={gw.id}
                  onPress={() => {
                    tap();
                    setSelectedGateway(gw);
                  }}
                  style={styles.gwRow}
                >
                  <Ionicons
                    name="chevron-back"
                    size={18}
                    color={ORDA_V3.gold}
                  />
                  <View style={styles.gwTextWrap}>
                    <Text style={styles.gwName}>{gw.name}</Text>
                    <Text style={styles.gwSub}>{gw.subtitle}</Text>
                  </View>
                  <View
                    style={[
                      styles.gwBadge,
                      { borderColor: `${gw.tint}66` },
                    ]}
                  >
                    <Text style={[styles.gwBadgeText, { color: gw.tint }]}>
                      {gw.tag}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.topUpForm}>
              <Text style={styles.formLabel}>اختر قيمة الشحن (د.ل)</Text>
              <View style={styles.presetsRow}>
                {PRESET_AMOUNTS.map((amt) => {
                  const active = Number(amountInput) === amt;
                  return (
                    <Pressable
                      key={amt}
                      onPress={() => {
                        tap();
                        setAmountInput(String(amt));
                      }}
                      style={[
                        styles.presetBtn,
                        active && styles.presetBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          active && { color: ORDA_V3.bg },
                        ]}
                      >
                        {amt} د.ل
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <TextInput
                value={amountInput}
                onChangeText={setAmountInput}
                keyboardType="numeric"
                placeholder="المبلغ بالدينار الليبي"
                placeholderTextColor={ORDA_V3.subtle}
                style={styles.input}
                textAlign="right"
              />

              <TextInput
                value={phoneInput}
                onChangeText={setPhoneInput}
                keyboardType="phone-pad"
                placeholder="رقم الهاتف المرتبط بالبوابة (مثال: 091XXXXXXX)"
                placeholderTextColor={ORDA_V3.subtle}
                style={styles.input}
                textAlign="right"
              />

              <Pressable onPress={confirmTopUp} style={styles.confirmBtn}>
                <Text style={styles.confirmBtnText}>
                  شحن {Number(amountInput) || 50} د.ل الآن عبر{" "}
                  {selectedGateway.name}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ORDA_V3.bg },
  content: { padding: 16, paddingBottom: 34, gap: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { color: ORDA_V3.cream, fontSize: 18, fontWeight: "900" },
  clubPill: {
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  clubPillText: { color: ORDA_V3.gold, fontSize: 11, fontWeight: "800" },
  walletCard: {
    borderRadius: 26,
    padding: 20,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardWordmark: {
    color: ORDA_V3.bg,
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: -0.6,
  },
  cardLabel: {
    color: "rgba(10,11,14,0.75)",
    fontSize: 12.5,
    fontWeight: "800",
  },
  balanceValue: {
    color: ORDA_V3.bg,
    fontSize: 34,
    fontWeight: "900",
    textAlign: "right",
  },
  balanceCur: { fontSize: 18, fontWeight: "800" },
  topUpBtn: {
    marginTop: 6,
    backgroundColor: ORDA_V3.bg,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: "center",
  },
  topUpBtnText: { color: ORDA_V3.cream, fontSize: 13, fontWeight: "800" },
  infoNote: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  infoNoteText: {
    color: ORDA_V3.muted,
    fontSize: 11.5,
    lineHeight: 19,
    textAlign: "right",
  },
  sectionTitle: {
    color: ORDA_V3.creamSoft,
    fontSize: 14,
    fontWeight: "800",
    textAlign: "right",
  },
  txList: { gap: 10 },
  txCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: ORDA_V3.card,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 10,
  },
  txAmount: { fontSize: 13.5, fontWeight: "900" },
  txCenter: { flex: 1, alignItems: "flex-end" },
  txTitle: { color: ORDA_V3.cream, fontSize: 12.5, fontWeight: "800" },
  txDate: { color: ORDA_V3.subtle, fontSize: 11, marginTop: 2 },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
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
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: { color: ORDA_V3.cream, fontSize: 16, fontWeight: "900" },
  gatewaysList: { gap: 10, paddingBottom: 28 },
  gwRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ORDA_V3.card,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 12,
  },
  gwTextWrap: { flex: 1, alignItems: "flex-end" },
  gwName: { color: ORDA_V3.cream, fontSize: 13.5, fontWeight: "800" },
  gwSub: { color: ORDA_V3.muted, fontSize: 11, marginTop: 2 },
  gwBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: ORDA_V3.surfaceSoft,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  gwBadgeText: { fontSize: 11, fontWeight: "900" },
  topUpForm: { gap: 12, marginTop: 8 },
  formLabel: {
    color: ORDA_V3.creamSoft,
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
  },
  presetsRow: { flexDirection: "row", gap: 8 },
  presetBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 13,
    backgroundColor: ORDA_V3.card,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    alignItems: "center",
  },
  presetBtnActive: {
    backgroundColor: ORDA_V3.gold,
    borderColor: ORDA_V3.gold,
  },
  presetText: { color: ORDA_V3.cream, fontSize: 12, fontWeight: "800" },
  input: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: ORDA_V3.cream,
    fontSize: 14,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  confirmBtn: {
    marginTop: 6,
    backgroundColor: ORDA_V3.gold,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
  },
  confirmBtnText: { color: ORDA_V3.bg, fontSize: 14, fontWeight: "900" },
});
