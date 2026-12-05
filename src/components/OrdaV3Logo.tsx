import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { ORDA_V3 } from "../theme/ordaV3";

interface Props {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

/**
 * Official Orda V3.0 Swirl Mark (matches src/components/QasaLogo.tsx exactly).
 */
export function OrdaV3Logo({
  size = 34,
  showWordmark = false,
  subtitle,
}: Props) {
  return (
    <View style={styles.row}>
      <Svg width={size} height={size} viewBox="0 0 512 512" fill="none">
        <Rect x={0} y={0} width={512} height={512} rx={124} fill={ORDA_V3.tile} />
        <G transform="translate(256 256) scale(1.08) translate(-256 -256)">
          <Path
            d="M 176 200 C 176 149, 215 124, 264 124 C 329 124, 378 180, 378 254 C 378 330, 322 388, 250 388 C 197 388, 155 358, 134 314"
            stroke={ORDA_V3.cream}
            strokeWidth={54}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={258} cy={252} r={49} fill={ORDA_V3.gold} />
        </G>
      </Svg>

      {showWordmark ? (
        <View style={styles.textWrap}>
          <Text style={[styles.wordmark, { fontSize: Math.round(size * 0.62) }]}>
            orda<Text style={styles.dot}>.</Text>
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  textWrap: {
    justifyContent: "center",
  },
  wordmark: {
    color: ORDA_V3.cream,
    fontWeight: "900",
    letterSpacing: -0.8,
    lineHeight: 24,
  },
  dot: {
    color: ORDA_V3.gold,
  },
  subtitle: {
    color: ORDA_V3.gold,
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginTop: 1,
  },
});
