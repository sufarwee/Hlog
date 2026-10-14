import React, { useEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";
import { Surface, T } from "@/components/ui";
import { onToast } from "@/lib/toast";

export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => onToast((m) => {
    setMsg(m); a.setValue(0);
    Animated.sequence([Animated.timing(a, { toValue: 1, duration: 220, useNativeDriver: true }), Animated.delay(1800), Animated.timing(a, { toValue: 0, duration: 260, useNativeDriver: true })]).start(({ finished }) => { if (finished) setMsg(null); });
  }), [a]);
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 64, alignItems: "center" }}>
      <Animated.View accessibilityLiveRegion="polite" style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }] }}>
        <Surface blur radius={999} style={{ paddingHorizontal: 18, paddingVertical: 10 }}><T size={15} weight="700">{msg}</T></Surface>
      </Animated.View>
    </View>
  );
}
