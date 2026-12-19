import React, { useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Reva, Radius } from '@/constants/reva-theme';
import { useAuth } from '@/context/auth-context';
import { useReports } from '@/hooks/use-reports';
import { ReportCard } from '@/components/reva/report-card';
import { ComingSoon } from '@/components/reva/screen';
import { computeMyMatches } from '@/lib/match';
import { SkeletonList } from '@/components/reva/skeleton';

type Filter = 'all' | 'lost' | 'found';

export default function HomeScreen() {
  const { user } = useAuth();
  const { reports, loading, error } = useReports();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const matchCount = useMemo(() => computeMyMatches(reports, user?.uid).size, [reports, user?.uid]);
  const nama = user?.displayName?.split(' ')[0] ?? 'kamu';

  const stats = useMemo(
    () => ({
      lost: reports.filter((r) => r.type === 'lost' && r.status === 'open').length,
      found: reports.filter((r) => r.type === 'found' && r.status === 'open').length,
      resolved: reports.filter((r) => r.status === 'resolved').length,
    }),
    [reports],
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports
      .filter((r) => r.status === 'open')
      .filter((r) => filter === 'all' || r.type === filter)
      .filter((r) => !q || [r.title, r.category, r.color, r.description, r.locationName].join(' ').toLowerCase().includes(q))
      .slice(0, 30);
  }, [reports, query, filter]);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Image source={require('@/assets/images/reva-logo.png')} style={{ width: 38, height: 46 }} contentFit="contain" />
          <View style={{ marginLeft: 12 }}>
            <Text style={s.brand}>REVA</Text>
            <Text style={s.hello}>Halo, {nama} 👋</Text>
          </View>
        </View>

        {matchCount > 0 && (
          <TouchableOpacity style={s.matchBanner} onPress={() => router.navigate('/activity')} activeOpacity={0.9}>
            <Text style={s.matchTitle}>🎯 Ada potensi kecocokan!</Text>
            <Text style={s.matchText}>{matchCount} laporanmu punya kandidat yang mirip. Ketuk untuk melihat.</Text>
          </TouchableOpacity>
        )}

        <TextInput value={query} onChangeText={setQuery} placeholder="Cari barang, misalnya dompet hitam…" placeholderTextColor="#9DB5B8" style={s.search} />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity style={[s.action, { backgroundColor: Reva.lost }]} onPress={() => router.navigate('/report')}>
            <Text style={s.actionText}>I Lost{'\n'}Something</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.action, { backgroundColor: Reva.primary }]} onPress={() => router.navigate('/report')}>
            <Text style={s.actionText}>I Found{'\n'}Something</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Stat n={stats.lost} label="Lost" />
          <Stat n={stats.found} label="Found" />
          <Stat n={stats.resolved} label="Resolved" />
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          {([['all', 'Semua'], ['lost', 'Kehilangan'], ['found', 'Ditemukan']] as const).map(([k, label]) => (
            <TouchableOpacity key={k} onPress={() => setFilter(k)} style={[s.pill, filter === k && s.pillActive]}>
              <Text style={[s.pillText, filter === k && { color: '#fff' }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading && <SkeletonList />}
        {error && <Text style={{ color: Reva.danger }}>Gagal memuat: {error}</Text>}
        {!loading && !error && shown.length === 0 && (
          <ComingSoon icon="🔍" heading="Belum ada laporan" text={query ? 'Tidak ada yang cocok dengan pencarianmu.' : 'Jadi yang pertama bikin laporan lewat tombol di atas.'} />
        )}
        <View style={{ gap: 12 }}>
          {shown.map((r) => (
            <ReportCard key={r.id} report={r} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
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
  safe: { flex: 1, backgroundColor: Reva.background },
  header: { flexDirection: 'row', alignItems: 'center' },
  brand: { fontSize: 20, fontWeight: '800', color: Reva.primaryDark, letterSpacing: 3 },
  hello: { color: Reva.textSecondary },
  matchBanner: { backgroundColor: Reva.primaryDark, borderRadius: Radius.lg, padding: 16 },
  matchTitle: { color: '#fff', fontWeight: '800', fontSize: 16 },
  matchText: { color: '#D6F1F3', marginTop: 4 },
  search: { backgroundColor: Reva.card, borderRadius: Radius.pill, paddingHorizontal: 18, paddingVertical: 12, borderWidth: 1, borderColor: Reva.border, color: Reva.text },
  action: { flex: 1, borderRadius: Radius.lg, padding: 18, minHeight: 96, justifyContent: 'flex-end' },
  actionText: { color: '#fff', fontWeight: '800', fontSize: 17, lineHeight: 22 },
  stat: { flex: 1, backgroundColor: Reva.card, borderRadius: Radius.md, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: Reva.border },
  statNum: { fontSize: 22, fontWeight: '800', color: Reva.primaryDark },
  statLabel: { color: Reva.textSecondary, fontSize: 12 },
  pill: { borderWidth: 1, borderColor: Reva.border, backgroundColor: Reva.card, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
  pillActive: { backgroundColor: Reva.primary, borderColor: Reva.primary },
  pillText: { color: Reva.text, fontWeight: '600' },
});
