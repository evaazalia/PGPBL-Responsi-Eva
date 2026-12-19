import React, { useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LeafletMap, MapMarker, MapView } from '@/components/reva/leaflet-map';
import { Chip } from '@/components/reva/report-card';
import { useReports } from '@/hooks/use-reports';
import { findMatches, MatchResult, WEIGHTS } from '@/lib/match';
import { formatDistance } from '@/lib/geo';
import { timeAgo } from '@/lib/format';
import { Reva, Radius } from '@/constants/reva-theme';
import { TYPE_LABEL } from '@/constants/reva-data';

export default function MatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { reports, loading } = useReports();
  const mine = reports.find((r) => r.id === id) ?? null;
  const matches = useMemo(() => (mine ? findMatches(mine, reports) : []), [mine, reports]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<MapView>({ key: 1, lat: 0, lng: 0, fitMarkers: true });

  if (loading) return <View style={s.center}><ActivityIndicator color={Reva.primary} /></View>;
  if (!mine) return <View style={s.center}><Text style={{ color: Reva.textSecondary }}>Laporan tidak ditemukan.</Text></View>;

  const selected = matches.find((m) => m.other.id === selectedId) ?? matches[0] ?? null;

  const markers: MapMarker[] = [
    { id: mine.id, lat: mine.latitude, lng: mine.longitude, type: mine.type, status: mine.status },
    ...matches.map((m) => ({ id: m.other.id, lat: m.other.latitude, lng: m.other.longitude, type: m.other.type, status: m.other.status, selected: m.other.id === selected?.other.id })),
  ];
  const lines = selected ? [{ from: { latitude: mine.latitude, longitude: mine.longitude }, to: { latitude: selected.other.latitude, longitude: selected.other.longitude } }] : [];

  const choose = (otherId: string) => {
    setSelectedId(otherId);
    setView((v) => ({ key: v.key + 1, lat: 0, lng: 0, fitMarkers: true }));
  };

  return (
    <ScrollView style={{ backgroundColor: Reva.background }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <TouchableOpacity style={s.mine} onPress={() => router.push({ pathname: '/laporan/[id]', params: { id: mine.id } })}>
        <Text style={s.mineLabel}>Laporanmu · {TYPE_LABEL[mine.type]}</Text>
        <Text style={s.mineTitle}>{mine.title}</Text>
        <Text style={s.mineMeta}>{mine.category} · {mine.locationName}</Text>
      </TouchableOpacity>

      {matches.length === 0 ? (
        <View style={s.empty}>
          <Text style={{ fontSize: 36 }}>🕵️</Text>
          <Text style={s.emptyTitle}>Belum ada potensi cocok</Text>
          <Text style={s.emptyText}>REVA terus memeriksa laporan baru. Kalau ada {mine.type === 'lost' ? 'barang ditemukan' : 'laporan kehilangan'} yang mirip, kamu akan melihatnya di sini.</Text>
        </View>
      ) : (
        <>
          <Text style={s.head}>🎯 {matches.length} potensi kecocokan</Text>
          <Text style={s.note}>Ini hanya perkiraan dari kategori, jarak, kata kunci, dan waktu, bukan kepastian. Cek detailnya lalu hubungi pelapor untuk memastikan.</Text>

          <View style={s.map}>
            <LeafletMap markers={markers} lines={lines} view={view} onMarkerPress={(mid) => mid !== mine.id && choose(mid)} />
          </View>

          {matches.map((m) => (
            <MatchCard key={m.other.id} m={m} active={m.other.id === selected?.other.id} onPress={() => choose(m.other.id)} />
          ))}
        </>
      )}
    </ScrollView>
  );
}

function MatchCard({ m, active, onPress }: { m: MatchResult; active: boolean; onPress: () => void }) {
  const r = m.other;
  const digits = r.contact.replace(/\D/g, '');
  const wa = digits.length >= 9 ? `https://wa.me/${digits.startsWith('0') ? '62' + digits.slice(1) : digits}` : null;
  const tone = m.score >= 80 ? Reva.primary : m.score >= 65 ? Reva.primaryLight : '#9AA9AB';

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={[s.card, active && { borderColor: Reva.primary, borderWidth: 2 }]}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {r.thumb ? (
          <Image source={{ uri: r.thumb }} style={s.thumb} contentFit="cover" />
        ) : (
          <View style={[s.thumb, { backgroundColor: Reva.soft, alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: 26 }}>{r.type === 'lost' ? '🔎' : '🎁'}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Chip text={`${m.score}%`} color={tone} solid />
            <Text style={{ color: Reva.textSecondary, fontSize: 12, flexShrink: 1 }}>{m.label}</Text>
          </View>
          <Text style={s.title} numberOfLines={1}>{r.title}</Text>
          <Text style={s.meta} numberOfLines={1}>{formatDistance(m.distance)} dari laporanmu · {r.locationName}</Text>
          <Text style={s.meta}>{TYPE_LABEL[r.type]} {timeAgo(r.createdAt)}</Text>
        </View>
      </View>

      <View style={{ gap: 6, marginTop: 12 }}>
        <Bar label="Kategori" value={m.parts.category} max={WEIGHTS.category} />
        <Bar label="Jarak" value={m.parts.distance} max={WEIGHTS.distance} />
        <Bar label="Kata kunci" value={m.parts.keywords} max={WEIGHTS.keywords} />
        <Bar label="Waktu" value={m.parts.time} max={WEIGHTS.time} />
      </View>

      {m.sharedWords.length > 0 && (
        <View style={s.words}>
          <Text style={s.meta}>Kata yang sama:</Text>
          {m.sharedWords.map((w) => (
            <View key={w} style={s.word}><Text style={{ color: Reva.primaryDark, fontSize: 12 }}>{w}</Text></View>
          ))}
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <TouchableOpacity style={[s.btn, s.btnGhost]} onPress={() => router.push({ pathname: '/laporan/[id]', params: { id: r.id } })}>
          <Text style={{ color: Reva.primaryDark, fontWeight: '700' }}>Lihat detail</Text>
        </TouchableOpacity>
        {wa && (
          <TouchableOpacity style={s.btn} onPress={() => Linking.openURL(wa)}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>Chat WhatsApp</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={{ width: 78, color: Reva.textSecondary, fontSize: 12 }}>{label}</Text>
      <View style={s.track}><View style={[s.fill, { width: `${Math.round((value / max) * 100)}%` }]} /></View>
      <Text style={{ width: 40, textAlign: 'right', color: Reva.text, fontSize: 12 }}>{value}/{max}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: Reva.background },
  mine: { backgroundColor: Reva.primaryDark, borderRadius: Radius.lg, padding: 16 },
  mineLabel: { color: '#BFE9EC', fontSize: 12, fontWeight: '700' },
  mineTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 4 },
  mineMeta: { color: '#D6F1F3', marginTop: 2 },
  head: { fontSize: 18, fontWeight: '800', color: Reva.text },
  note: { color: Reva.textSecondary, fontSize: 12, lineHeight: 18, marginTop: -8 },
  map: { height: 260, borderRadius: Radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: Reva.border },
  card: { backgroundColor: Reva.card, borderRadius: Radius.lg, padding: 14, borderWidth: 1, borderColor: Reva.border },
  thumb: { width: 76, height: 76, borderRadius: Radius.sm },
  title: { fontSize: 16, fontWeight: '700', color: Reva.text, marginTop: 4 },
  meta: { color: Reva.textSecondary, fontSize: 12, marginTop: 2 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Reva.soft, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: Reva.primary },
  words: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 10 },
  word: { backgroundColor: Reva.soft, borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 2 },
  btn: { flex: 1, backgroundColor: Reva.primary, borderRadius: Radius.pill, paddingVertical: 11, alignItems: 'center' },
  btnGhost: { backgroundColor: Reva.card, borderWidth: 1, borderColor: Reva.primary },
  empty: { backgroundColor: Reva.card, borderRadius: Radius.lg, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: Reva.border },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Reva.text, marginTop: 8 },
  emptyText: { color: Reva.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});
