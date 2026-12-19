import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnline } from '@/hooks/use-connection';

export function OfflineBanner() {
  const online = useOnline();
  const insets = useSafeAreaInsets();
  if (online) return null;
  return (
    <View pointerEvents="none" style={[s.bar, { paddingTop: insets.top + 6 }]}>
      <Text style={s.text}>Kamu sedang offline. Data terbaru akan muncul setelah tersambung lagi.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100, backgroundColor: '#B45309', paddingBottom: 8, paddingHorizontal: 16 },
  text: { color: '#fff', fontSize: 12, textAlign: 'center', fontWeight: '600' },
});
