import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Reva, Radius } from '@/constants/reva-theme';

export function SkeletonCard() {
  const o = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(o, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [o]);

  return (
    <Animated.View style={[s.card, { opacity: o }]}>
      <View style={s.thumb} />
      <View style={{ flex: 1, gap: 8, justifyContent: 'center' }}>
        <View style={[s.line, { width: '35%' }]} />
        <View style={[s.line, { width: '75%', height: 14 }]} />
        <View style={[s.line, { width: '55%' }]} />
      </View>
    </Animated.View>
  );
}

export function SkeletonList({ n = 3 }: { n?: number }) {
  return (
    <View style={{ gap: 12 }}>
      {Array.from({ length: n }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, backgroundColor: Reva.card, borderRadius: Radius.md, padding: 10, borderWidth: 1, borderColor: Reva.border },
  thumb: { width: 82, height: 82, borderRadius: Radius.sm, backgroundColor: Reva.soft },
  line: { height: 10, borderRadius: 5, backgroundColor: Reva.soft },
});
