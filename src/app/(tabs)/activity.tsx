import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Screen, ComingSoon } from '@/components/reva/screen';
import { ReportCard } from '@/components/reva/report-card';
import { useReports } from '@/hooks/use-reports';
import { useAuth } from '@/context/auth-context';
import { computeMyMatches } from '@/lib/match';
import { SkeletonList } from '@/components/reva/skeleton';
import { Reva, Radius } from '@/constants/reva-theme';

export default function ActivityScreen() {
  const { user } = useAuth();
  const { reports, loading, error } = useReports();
  const [tab, setTab] = useState<'open' | 'resolved'>('open');

  const mine = reports.filter((r) => r.ownerId === user?.uid);
  const shown = mine.filter((r) => r.status === tab);
  const matches = React.useMemo(() => computeMyMatches(reports, user?.uid), [reports, user?.uid]);
  const matchedReports = matches.size;

  return (
    <Screen title="My Activity">
      <View style={s.seg}>
        {(['open', 'resolved'] as const).map((t) => (
          <TouchableOpacity key={t} style={[s.segBtn, tab === t && s.segActive]} onPress={() => setTab(t)}>
            <Text style={[s.segText, tab === t && { color: '#fff' }]}>
              {t === 'open' ? 'Aktif' : 'Selesai'} ({mine.filter((r) => r.status === t).length})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {matchedReports > 0 && (
        <View style={s.banner}>
          <Text style={s.bannerTitle}>🎯 Kami menemukan yang mungkin cocok!</Text>
          <Text style={s.bannerText}>
            {matchedReports} laporanmu punya potensi kecocokan. Ketuk "Lihat" pada laporan di bawah untuk melihat kandidat dan lokasinya di peta.
          </Text>
        </View>
      )}

      {loading && <SkeletonList />}
      {error && <Text style={{ color: Reva.danger }}>Gagal memuat: {error}</Text>}
      {!loading && shown.length === 0 && (
        <ComingSoon icon={tab === 'open' ? '📭' : '✅'} heading={tab === 'open' ? 'Belum ada laporan aktif' : 'Belum ada yang selesai'} text="Laporan yang kamu buat akan muncul di sini." />
      )}
      {shown.map((r) => (
        <ReportCard key={r.id} report={r} matchCount={matches.get(r.id)?.length ?? 0} />
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: Reva.soft, borderRadius: Radius.pill, padding: 4 },
  segBtn: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: Radius.pill },
  segActive: { backgroundColor: Reva.primary },
  banner: { backgroundColor: Reva.primaryDark, borderRadius: Radius.lg, padding: 16 },
  bannerTitle: { color: '#fff', fontWeight: '800', fontSize: 16 },
  bannerText: { color: '#D6F1F3', marginTop: 4, lineHeight: 19 },
  segText: { fontWeight: '700', color: Reva.primaryDark },
});
