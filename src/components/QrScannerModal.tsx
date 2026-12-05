import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { parseOrdaQrPayload } from "../lib/api";
import { ORDA_V3 } from "../theme/ordaV3";

interface Props {
  visible: boolean;
  onClose: () => void;
  onResolved: (payload: {
    slug: string;
    tableNumber?: string;
    roomNumber?: string;
  }) => void;
}

export function QrScannerModal({ visible, onClose, onResolved }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [manualInput, setManualInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleRawCode = (raw: string) => {
    const parsed = parseOrdaQrPayload(raw);
    if (!parsed?.slug) {
      setError("الرمز غير مدعوم — امسح كود QR خاص بمطعم أو فندق على أوردا");
      return;
    }
    setError(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    onResolved({
      slug: parsed.slug,
      tableNumber: parsed.tableNumber,
      roomNumber: parsed.roomNumber,
    });
    setScanned(false);
    setManualInput("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={ORDA_V3.cream} />
          </Pressable>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title}>مسح رمز QR الطاولة أو الغرفة</Text>
            <Text style={styles.subtitle}>
              وجّه الكاميرا نحو كود أوردا لفتح المنيو والطلب مباشرة
            </Text>
          </View>
        </View>

        <View style={styles.scannerBox}>
          {!permission ? (
            <Text style={styles.permText}>جاري تهيئة الكاميرا...</Text>
          ) : !permission.granted ? (
            <View style={styles.permBox}>
              <Ionicons name="qr-code-outline" size={44} color={ORDA_V3.gold} />
              <Text style={styles.permText}>
                نحتاج إذن الكاميرا لمسح رمز الطاولة أو غرفة الفندق
              </Text>
              <Pressable onPress={requestPermission} style={styles.goldBtn}>
                <Text style={styles.goldBtnText}>السماح بالكاميرا</Text>
              </Pressable>
            </View>
          ) : (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={
                scanned
                  ? undefined
                  : ({ data }) => {
                      setScanned(true);
                      handleRawCode(data);
                      setTimeout(() => setScanned(false), 1800);
                    }
              }
            />
          )}

          <View style={styles.reticle} pointerEvents="none">
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
          </View>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.manualCard}>
          <Text style={styles.manualLabel}>أو أدخل رابط/معرّف المطعم يدوياً</Text>
          <View style={styles.manualRow}>
            <TextInput
              value={manualInput}
              onChangeText={setManualInput}
              placeholder="مثال: orda.ly/lavina?table=5"
              placeholderTextColor={ORDA_V3.subtle}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              textAlign="right"
            />
            <Pressable
              onPress={() => handleRawCode(manualInput)}
              style={styles.goBtn}
            >
              <Text style={styles.goBtnText}>فتح</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: ORDA_V3.bg,
    padding: 20,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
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
  headerTextWrap: {
    flex: 1,
    alignItems: "flex-end",
  },
  title: {
    color: ORDA_V3.cream,
    fontSize: 16,
    fontWeight: "800",
  },
  subtitle: {
    color: ORDA_V3.muted,
    fontSize: 12,
    marginTop: 2,
  },
  scannerBox: {
    flex: 1,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: ORDA_V3.surfaceSoft,
    borderWidth: 1,
    borderColor: ORDA_V3.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  permBox: {
    alignItems: "center",
    padding: 24,
    gap: 14,
  },
  permText: {
    color: ORDA_V3.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },
  goldBtn: {
    backgroundColor: ORDA_V3.gold,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 16,
  },
  goldBtnText: {
    color: ORDA_V3.bg,
    fontWeight: "800",
    fontSize: 13,
  },
  reticle: {
    width: 210,
    height: 210,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 30,
    height: 30,
    borderColor: ORDA_V3.gold,
  },
  tl: { top: 0, left: 0, borderTopWidth: 3.5, borderLeftWidth: 3.5, borderTopLeftRadius: 14 },
  tr: { top: 0, right: 0, borderTopWidth: 3.5, borderRightWidth: 3.5, borderTopRightRadius: 14 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 3.5, borderLeftWidth: 3.5, borderBottomLeftRadius: 14 },
  br: { bottom: 0, right: 0, borderBottomWidth: 3.5, borderRightWidth: 3.5, borderBottomRightRadius: 14 },
  errorText: {
    color: ORDA_V3.danger,
    fontSize: 12,
    textAlign: "right",
    fontWeight: "600",
  },
  manualCard: {
    backgroundColor: ORDA_V3.card,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
    gap: 10,
  },
  manualLabel: {
    color: ORDA_V3.cream,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
  },
  manualRow: {
    flexDirection: "row",
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: ORDA_V3.surfaceSoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: ORDA_V3.cream,
    fontSize: 13,
    borderWidth: 1,
    borderColor: ORDA_V3.border,
  },
  goBtn: {
    backgroundColor: ORDA_V3.gold,
    borderRadius: 14,
    paddingHorizontal: 18,
    justifyContent: "center",
  },
  goBtnText: {
    color: ORDA_V3.bg,
    fontWeight: "800",
    fontSize: 13,
  },
});
