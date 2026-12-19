import React, { useEffect, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LeafletMap, MapMarker, MapView } from '@/components/reva/leaflet-map';
import { Chip } from '@/components/reva/report-card';
import { useReports } from '@/hooks/use-reports';
import { useUserLocation } from '@/hooks/use-user-location';
import { DEFAULT_CENTER, formatDistance, haversine } from '@/lib/geo';
import { Reva, Radius } from '@/constants/reva-theme';
import { TYPE_LABEL } from '@/constants/reva-data';
import { timeAgo } from '@/lib/format';

type Filter = 'all' | 'lost' | 'found';
const RADIUS_OPTIONS: { label: string; km: number | null }[] = [
  { label: 'Semua', km: null },
  { label: '500 m', km: 0.5 },
  { label: '1 km', km: 1 },
  { label: '3 km', km: 3 },
  { label: '5 km', km: 5 },
];

export default function ExploreScreen() {
  const { reports } = useReports();
  const { loc, status, refresh } = useUserLocation();
  const [filter, setFilter] = useState<Filter>('all');
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<MapView>({ key: 0, lat: DEFAULT_CENTER.latitude, lng: DEFAULT_CENTER.longitude, zoom: 14 });

  const activeRadius = loc && radiusKm ? radiusKm * 1000 : null;

  const visible = useMemo(
    () =>
      reports
        .filter((r) => r.status === 'open')
        .filter((r) => filter === 'all' || r.type === filter)
        .map((r) => ({ r, dist: loc ? haversine(loc, r) : null }))
        .filter((x) => activeRadius == null || (x.dist as number) <= activeRadius)
        .sort((a, b) => (a.dist ?? 0) - (b.dist ?? 0)),
    [reports, filter, loc, activeRadius],
  );

  const markers: MapMarker[] = useMemo(
    () => visible.map(({ r }) => ({ id: r.id, lat: r.latitude, lng: r.longitude, type: r.type, status: r.status })),
    [visible],
  );

  const selected = visible.find((x) => x.r.id === selectedId) ?? null;

  // pusatkan peta ke posisi pengguna begitu pertama kali ketemu
  const [centered, setCentered] = useState(false);
  useEffect(() => {
    if (loc && !centered) {
      setCentered(true);
      setView((v) => ({ key: v.key + 1, lat: loc.latitude, lng: loc.longitude, zoom: 15 }));
    }
  }, [loc, centered]);

  const locate = async () => {
    const c = await refresh();
    const target = c ?? loc;
    if (target) setView((v) => ({ key: v.key + 1, lat: target.latitude, lng: target.longitude, zoom: 16, fitRadius: !!activeRadius }));
  };

  const pickRadius = (km: number | null) => {
    setRadiusKm(km);
    if (loc && km) setView((v) => ({ key: v.key + 1, lat: loc.latitude, lng: loc.longitude, fitRadius: true }));
  };

  const onMarkerPress = (id: string) => {
    setSelectedId(id);
    const r = reports.find((x) => x.id === id);
    if (r) setView((v) => ({ key: v.key + 1, lat: r.latitude, lng: r.longitude, zoom: Math.max(v.zoom ?? 15, 16) }));
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.top}>
        <Text style={s.title}>Explore</Text>
        <View style={s.row}>
          {([['all', 'Semua'], ['lost', 'Kehilangan'], ['found', 'Ditemukan']] as const).map(([k, label]) => (
            <TouchableOpacity key={k} onPress={() => setFilter(k)} style={[s.pill, filter === k && s.pillActive]}>
              <Text style={[s.pillText, filter === k && { color: '#fff' }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={[s.row, { marginTop: 8 }]}>
          <Text style={s.rowLabel}>Radius</Text>
          {RADIUS_OPTIONS.map((o) => (
            <TouchableOpacity key={o.label} onPress={() => pickRadius(o.km)} style={[s.pill, s.pillSm, radiusKm === o.km && s.pillActive]}>
              <Text style={[s.pillText, { fontSize: 12 }, radiusKm === o.km && { color: '#fff' }]}>{o.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {radiusKm != null && !loc && (
          <Text style={s.warn}>{status === 'denied' ? 'Izin lokasi ditolak, filter radius belum aktif.' : 'Menunggu lokasimu… filter radius aktif setelah lokasi ditemukan.'}</Text>
        )}
      </View>

      <View style={{ flex: 1 }}>
        <LeafletMap
          markers={markers}
          user={loc}
          radiusM={activeRadius}
          view={view}
          onMarkerPress={onMarkerPress}
          onMapPress={() => setSelectedId(null)}
        />

        <View style={s.count}>
          <Text style={s.countText}>{markers.length} laporan</Text>
          <View style={[s.dot, { backgroundColor: Reva.lost }]} />
          <Text style={s.legend}>Lost</Text>
          <View style={[s.dot, { backgroundColor: Reva.found }]} />
          <Text style={s.legend}>Found</Text>
        </View>

        <TouchableOpacity style={s.locate} onPress={locate}>
          <Text style={{ fontSize: 20 }}>{status === 'loading' ? '⏳' : '📍'}</Text>
        </TouchableOpacity>

        {selected && (
          <TouchableOpacity
            activeOpacity={0.9}
            style={s.sheet}
            onPress={() => router.push({ pathname: '/laporan/[id]', params: { id: selected.r.id } })}>
            {selected.r.thumb ? (
              <Image source={{ uri: selected.r.thumb }} style={s.thumb} contentFit="cover" />
            ) : (
              <View style={[s.thumb, { backgroundColor: Reva.soft, alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ fontSize: 24 }}>{selected.r.type === 'lost' ? '🔎' : '🎁'}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Chip text={TYPE_LABEL[selected.r.type]} color={selected.r.type === 'lost' ? Reva.lost : Reva.found} solid />
              <Text style={s.sheetTitle} numberOfLines={1}>{selected.r.title}</Text>
              <Text style={s.sheetMeta} numberOfLines={1}>
                {selected.dist != null ? `${formatDistance(selected.dist)} dari kamu · ` : ''}
                {selected.r.locationName}
              </Text>
              <Text style={s.sheetMeta}>{timeAgo(selected.r.createdAt)} · ketuk untuk detail</Text>
            </View>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Reva.background },
  top: { paddingHorizontal: 16, paddingBottom: 10 },
  title: { fontSize: 24, fontWeight: '800', color: Reva.primaryDark, paddingTop: 8, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  rowLabel: { color: Reva.textSecondary, fontSize: 12, marginRight: 2 },
  pill: { borderWidth: 1, borderColor: Reva.border, backgroundColor: Reva.card, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
  pillSm: { paddingHorizontal: 10, paddingVertical: 5 },
  pillActive: { backgroundColor: Reva.primary, borderColor: Reva.primary },
  pillText: { color: Reva.text, fontWeight: '600' },
  warn: { color: Reva.textSecondary, fontSize: 12, marginTop: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legend: { color: Reva.textSecondary, fontSize: 12 },
  count: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Reva.card, borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: Reva.border },
  countText: { fontWeight: '700', color: Reva.primaryDark, fontSize: 12 },
  locate: { position: 'absolute', right: 10, top: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: Reva.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Reva.border, elevation: 3 },
  sheet: { position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', gap: 12, backgroundColor: Reva.card, borderRadius: Radius.lg, padding: 12, borderWidth: 1, borderColor: Reva.border, elevation: 6 },
  thumb: { width: 72, height: 72, borderRadius: Radius.sm },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: Reva.text, marginTop: 4 },
  sheetMeta: { color: Reva.textSecondary, fontSize: 12, marginTop: 2 },
});
