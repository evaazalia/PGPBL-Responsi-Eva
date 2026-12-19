import React, { useState } from 'react';
import { Image } from 'expo-image';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  ActivityIndicator,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Reva, Radius } from '@/constants/reva-theme';

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <Image source={require('@/assets/images/reva-logo.png')} style={s.logo} contentFit="contain" />
          <Text style={s.brand}>REVA</Text>
          <Text style={s.tagline}>Find. Connect. Return.</Text>
          <View style={s.card}>
            <Text style={s.title}>{title}</Text>
            <Text style={s.subtitle}>{subtitle}</Text>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, secureTextEntry, ...rest } = props;
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <View>
        <TextInput placeholderTextColor="#9DB5B8" style={[s.input, secureTextEntry && { paddingRight: 70 }]} secureTextEntry={secureTextEntry && hidden} {...rest} />
        {secureTextEntry && (
          <TouchableOpacity style={s.eye} onPress={() => setHidden((h) => !h)}>
            <Text style={{ color: Reva.primaryDark, fontWeight: '700', fontSize: 12 }}>{hidden ? 'Lihat' : 'Sembunyi'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading }: { title: string; onPress: () => void; loading?: boolean }) {
  return (
    <TouchableOpacity style={[s.btn, loading && { opacity: 0.7 }]} onPress={onPress} disabled={loading} activeOpacity={0.85}>
      {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>{title}</Text>}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Reva.background },
  scroll: { padding: 24, alignItems: 'center' },
  logo: { width: 88, height: 108, marginTop: 12 },
  brand: { fontSize: 30, fontWeight: '800', color: Reva.primaryDark, letterSpacing: 4, marginTop: 8 },
  tagline: { color: Reva.textSecondary, marginBottom: 24, letterSpacing: 1 },
  card: { width: '100%', backgroundColor: Reva.card, borderRadius: Radius.lg, padding: 22, borderWidth: 1, borderColor: Reva.border },
  title: { fontSize: 22, fontWeight: '700', color: Reva.text },
  subtitle: { color: Reva.textSecondary, marginTop: 4, marginBottom: 20 },
  label: { color: Reva.text, fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: Reva.border, borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: Reva.text, backgroundColor: '#FBFEFE' },
  eye: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  btn: { backgroundColor: Reva.primary, borderRadius: Radius.pill, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
