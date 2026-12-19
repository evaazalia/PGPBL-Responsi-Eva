import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { Screen } from '@/components/reva/screen';
import { Field, PrimaryButton } from '@/components/reva/auth-form';
import { useAuth } from '@/context/auth-context';
import { useReports } from '@/hooks/use-reports';
import { computeMyMatches } from '@/lib/match';
import { Reva, Radius } from '@/constants/reva-theme';

export default function ProfileScreen() {
  const { user, logout, updateName } = useAuth();
  const { reports } = useReports();
  const [name, setName] = useState(user?.displayName ?? '');
  const [saving, setSaving] = useState(false);
  const inisial = (user?.displayName ?? user?.email ?? '?').charAt(0).toUpperCase();

  const stats = useMemo(() => {
    const mine = reports.filter((r) => r.ownerId === user?.uid);
    return {
      active: mine.filter((r) => r.status === 'open').length,
      resolved: mine.filter((r) => r.status === 'resolved').length,
      matches: computeMyMatches(reports, user?.uid).size,
    };
  }, [reports, user?.uid]);

  const save = async () => {
    if (!name.trim()) return Alert.alert('Nama kosong', 'Nama nggak boleh kosong ya.');
    if (name.trim() === user?.displayName) return;
    try {
      setSaving(true);
      await updateName(name);
      Alert.alert('Tersimpan', 'Nama kamu sudah diperbarui.');
    } catch (e: any) {
      Alert.alert('Gagal menyimpan', e?.message ?? 'Coba lagi nanti.');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () =>
    Alert.alert('Keluar?', 'Kamu bakal perlu login lagi nanti.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => logout() },
    ]);

  return (
    <Screen title="Profile">
      <View style={s.top}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{inisial}</Text>
        </View>
        <Text style={s.name}>{user?.displayName ?? 'Pengguna REVA'}</Text>
        <Text style={s.email}>{user?.email}</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stat n={stats.active} label="Laporan aktif" />
        <Stat n={stats.resolved} label="Selesai" />
        <Stat n={stats.matches} label="Potensi cocok" />
      </View>

      <View style={s.card}>
        <Field label="Nama" value={name} onChangeText={setName} maxLength={40} />
        <PrimaryButton title="Simpan perubahan" onPress={save} loading={saving} />
      </View>

      <View style={s.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Image source={require('@/assets/images/reva-logo.png')} style={{ width: 34, height: 42 }} contentFit="contain" />
          <View style={{ flex: 1 }}>
            <Text style={s.aboutTitle}>Tentang REVA</Text>
            <Text style={s.aboutSub}>Find. Connect. Return.</Text>
          </View>
        </View>
        <Text style={s.aboutText}>
          REVA mencocokkan laporan barang hilang dan ditemukan dari kategori, jarak lokasi, kata kunci, dan waktu kejadian. Hasilnya berupa potensi kecocokan, bukan kepastian, jadi tetap cek detailnya dan hubungi pelapor untuk memastikan.
        </Text>
        <Text style={s.version}>Versi {Constants.expoConfig?.version ?? '1.0.0'}</Text>
      </View>

      <TouchableOpacity style={s.logout} onPress={confirmLogout}>
        <Text style={s.logoutText}>Keluar</Text>
      </TouchableOpacity>
    </Screen>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statNum}>{n}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  top: { alignItems: 'center', paddingVertical: 10 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: Reva.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 34, fontWeight: '800' },
  name: { fontSize: 20, fontWeight: '800', color: Reva.text, marginTop: 10 },
  email: { color: Reva.textSecondary },
  stat: { flex: 1, backgroundColor: Reva.card, borderRadius: Radius.md, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: Reva.border },
  statNum: { fontSize: 22, fontWeight: '800', color: Reva.primaryDark },
  statLabel: { color: Reva.textSecondary, fontSize: 11, textAlign: 'center' },
  card: { backgroundColor: Reva.card, borderRadius: Radius.lg, padding: 18, borderWidth: 1, borderColor: Reva.border },
  aboutTitle: { fontWeight: '800', color: Reva.text, fontSize: 16 },
  aboutSub: { color: Reva.textSecondary, letterSpacing: 1 },
  aboutText: { color: Reva.textSecondary, lineHeight: 20, marginTop: 12 },
  version: { color: Reva.textSecondary, fontSize: 12, marginTop: 10 },
  logout: { borderWidth: 1, borderColor: Reva.danger, borderRadius: Radius.pill, paddingVertical: 13, alignItems: 'center' },
  logoutText: { color: Reva.danger, fontWeight: '700' },
});
