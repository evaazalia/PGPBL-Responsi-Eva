import React, { useEffect, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, Alert, Linking, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { onValue, ref } from 'firebase/database';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/auth-context';
import { Report, deleteReport, getPhoto, setReportStatus } from '@/lib/reports';
import { Chip } from '@/components/reva/report-card';
import { Reva, Radius } from '@/constants/reva-theme';
import { TYPE_LABEL } from '@/constants/reva-data';
import { formatDate, timeAgo } from '@/lib/format';
import { LeafletMap } from '@/components/reva/leaflet-map';
import { useUserLocation } from '@/hooks/use-user-location';
import { formatDistance, haversine } from '@/lib/geo';
import { useReports } from '@/hooks/use-reports';
import { findMatches } from '@/lib/match';

export default function DetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState<string | null>(null);
  const { loc } = useUserLocation();
  const { reports: allReports } = useReports();
  const matchCount = useMemo(() => (report && report.status === 'open' ? findMatches(report, allReports).length : 0), [report, allReports]);

  useEffect(() => {
    const unsub = onValue(ref(db, `reports/${id}`), (snap) => {
      setReport(snap.exists() ? ({ id, ...snap.val() } as Report) : null);
      setLoading(false);
    });
    getPhoto(id).then(setPhoto).catch(() => setPhoto(null));
    return unsub;
  }, [id]);

  if (loading) return <View style={s.center}><ActivityIndicator color={Reva.primary} /></View>;
  if (!report) return <View style={s.center}><Text style={{ color: Reva.textSecondary }}>Laporan tidak ditemukan atau sudah dihapus.</Text></View>;

  const isOwner = report.ownerId === user?.uid;
  const typeColor = report.type === 'lost' ? Reva.lost : Reva.found;
  const digits = report.contact.replace(/\D/g, '');
  const wa = digits.length >= 9 ? `https://wa.me/${digits.startsWith('0') ? '62' + digits.slice(1) : digits}` : null;

  const toggleStatus = async () => {
    try {
      await setReportStatus(report.id, report.status === 'open' ? 'resolved' : 'open');
    } catch (e: any) {
      Alert.alert('Gagal', e?.message ?? 'Coba lagi nanti.');
    }
  };

  const shareReport = () =>
    Share.share({
      message:
        `${report.type === 'lost' ? '🔎 Barang hilang' : '🎁 Barang ditemukan'}: ${report.title}\n` +
        `Lokasi: ${report.locationName}\n` +
        `https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}\n\n` +
        `Dilaporkan lewat REVA — Find. Connect. Return.`,
    });

  const confirmDelete = () =>
    Alert.alert('Hapus laporan?', 'Laporan ini akan dihapus permanen.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteReport(report.id);
            router.back();
          } catch (e: any) {
            Alert.alert('Gagal menghapus', e?.message ?? 'Coba lagi nanti.');
          }
        },
      },
    ]);

  return (
    <ScrollView style={{ backgroundColor: Reva.background }} contentContainerStyle={{ padding: 20, gap: 16 }}>
      {photo ? <Image source={{ uri: photo }} style={s.photo} contentFit="cover" /> : report.thumb ? <Image source={{ uri: report.thumb }} style={s.photo} contentFit="cover" /> : null}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip text={TYPE_LABEL[report.type]} color={typeColor} solid />
        <Chip text={report.status === 'open' ? 'Aktif' : 'Selesai'} color={Reva.primaryDark} />
      </View>

      <Text style={s.title}>{report.title}</Text>
      <Text style={s.sub}>Dilaporkan {timeAgo(report.createdAt)} oleh {report.ownerName}</Text>

      <View style={s.card}>
        <Row label="Kategori" value={report.category} />
        {!!report.color && <Row label="Warna" value={report.color} />}
        <Row label="Kejadian" value={formatDate(report.eventTime)} />
        <Row label="Lokasi" value={report.locationName} />
        <Row label="Koordinat" value={`${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}`} />
        {loc && <Row label="Jarak" value={`${formatDistance(haversine(loc, report))} dari lokasimu`} />}
      </View>

      {!!report.description && (
        <View style={s.card}>
          <Text style={s.label}>Deskripsi</Text>
          <Text style={{ color: Reva.text, lineHeight: 21 }}>{report.description}</Text>
        </View>
      )}

      <View style={s.miniMap}>
        <LeafletMap
          interactive={false}
          markers={[{ id: report.id, lat: report.latitude, lng: report.longitude, type: report.type, status: report.status }]}
          user={loc}
          view={{ key: 1, lat: report.latitude, lng: report.longitude, zoom: 16 }}
        />
      </View>

      <TouchableOpacity style={s.outline} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`)}>
        <Text style={s.outlineText}>🗺️  Lihat di Google Maps</Text>
      </TouchableOpacity>

      <TouchableOpacity style={s.outline} onPress={shareReport}>
        <Text style={s.outlineText}>📤  Bagikan laporan</Text>
      </TouchableOpacity>

      {!isOwner && !!report.contact && (
        <View style={s.card}>
          <Text style={s.label}>Kontak</Text>
          <Text style={{ color: Reva.text, marginBottom: wa ? 10 : 0 }}>{report.contact}</Text>
          {wa && (
            <TouchableOpacity style={s.solid} onPress={() => Linking.openURL(wa)}>
              <Text style={s.solidText}>Chat via WhatsApp</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {isOwner && (
        <View style={{ gap: 10 }}>
          {matchCount > 0 && (
            <TouchableOpacity style={[s.solid, { backgroundColor: Reva.primaryDark }]} onPress={() => router.push({ pathname: '/match/[id]', params: { id: report.id } })}>
              <Text style={s.solidText}>🎯  Lihat {matchCount} potensi cocok</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={s.solid} onPress={toggleStatus}>
            <Text style={s.solidText}>{report.status === 'open' ? '✅  Tandai selesai' : '↩️  Buka kembali'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.outline} onPress={() => router.push({ pathname: '/laporan/edit/[id]', params: { id: report.id } })}>
            <Text style={s.outlineText}>✏️  Edit laporan</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.outline, { borderColor: Reva.danger }]} onPress={confirmDelete}>
            <Text style={[s.outlineText, { color: Reva.danger }]}>🗑️  Hapus laporan</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 5 }}>
      <Text style={{ width: 92, color: Reva.textSecondary }}>{label}</Text>
      <Text style={{ flex: 1, color: Reva.text, fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: Reva.background },
  photo: { width: '100%', height: 260, borderRadius: Radius.lg, backgroundColor: Reva.soft },
  title: { fontSize: 24, fontWeight: '800', color: Reva.text },
  sub: { color: Reva.textSecondary, marginTop: -8 },
  miniMap: { height: 200, borderRadius: Radius.md, overflow: 'hidden', borderWidth: 1, borderColor: Reva.border },
  card: { backgroundColor: Reva.card, borderRadius: Radius.md, padding: 16, borderWidth: 1, borderColor: Reva.border },
  label: { fontWeight: '700', color: Reva.text, marginBottom: 6 },
  solid: { backgroundColor: Reva.primary, borderRadius: Radius.pill, paddingVertical: 13, alignItems: 'center' },
  solidText: { color: '#fff', fontWeight: '700' },
  outline: { borderWidth: 1, borderColor: Reva.primary, borderRadius: Radius.pill, paddingVertical: 13, alignItems: 'center', backgroundColor: Reva.card },
  outlineText: { color: Reva.primaryDark, fontWeight: '700' },
});
