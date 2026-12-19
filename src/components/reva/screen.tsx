import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Reva, Radius } from '@/constants/reva-theme';

export function Screen({ title, children, scroll = true }: { title: string; children: React.ReactNode; scroll?: boolean }) {
  const Body: any = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <Text style={s.title}>{title}</Text>
      <Body style={{ flex: 1 }} contentContainerStyle={scroll ? s.content : undefined} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {children}
      </Body>
    </SafeAreaView>
  );
}

export function ComingSoon({ icon, heading, text }: { icon: string; heading: string; text: string }) {
  return (
    <View style={s.empty}>
      <Text style={{ fontSize: 40 }}>{icon}</Text>
      <Text style={s.emptyTitle}>{heading}</Text>
      <Text style={s.emptyText}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Reva.background },
  title: { fontSize: 24, fontWeight: '800', color: Reva.primaryDark, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 },
  content: { padding: 20, paddingTop: 6, gap: 14 },
  empty: { margin: 20, padding: 28, alignItems: 'center', backgroundColor: Reva.card, borderRadius: Radius.lg, borderWidth: 1, borderColor: Reva.border },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Reva.text, marginTop: 10 },
  emptyText: { color: Reva.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});
