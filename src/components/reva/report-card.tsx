import React from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Reva, Radius } from '@/constants/reva-theme';
import { TYPE_LABEL } from '@/constants/reva-data';
import { timeAgo } from '@/lib/format';
import type { Report } from '@/lib/reports';

export function Chip({ text, color, solid }: { text: string; color: string; solid?: boolean }) {
  return (
    <View style={[s.chip, solid ? { backgroundColor: color } : { borderColor: color, borderWidth: 1 }]}>
      <Text style={[s.chipText, { color: solid ? '#fff' : color }]}>{text}</Text>
    </View>
  );
}

export function ReportCard({ report, matchCount = 0 }: { report: Report; matchCount?: number }) {
  const typeColor = report.type === 'lost' ? Reva.lost : Reva.found;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[s.card, report.status === 'resolved' && { opacity: 0.65 }]}
      onPress={() => router.push({ pathname: '/laporan/[id]', params: { id: report.id } })}>
      {report.thumb ? (
        <Image source={{ uri: report.thumb }} style={s.thumb} contentFit="cover" />
      ) : (
        <View style={[s.thumb, s.noPhoto]}>
          <Text style={{ fontSize: 26 }}>{report.type === 'lost' ? '🔎' : '🎁'}</Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>
          <Chip text={TYPE_LABEL[report.type]} color={typeColor} solid />
          {report.status === 'resolved' && <Chip text="Selesai" color={Reva.primaryDark} />}
        </View>
        <Text style={s.title} numberOfLines={1}>{report.title}</Text>
        <Text style={s.meta} numberOfLines={1}>{report.category} · {report.locationName}</Text>
        <Text style={s.time}>{timeAgo(report.createdAt)}</Text>
        {matchCount > 0 && (
          <TouchableOpacity style={s.match} onPress={() => router.push({ pathname: '/match/[id]', params: { id: report.id } })}>
            <Text style={s.matchText}>🎯 {matchCount} potensi cocok · Lihat</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, backgroundColor: Reva.card, borderRadius: Radius.md, padding: 10, borderWidth: 1, borderColor: Reva.border },
  thumb: { width: 82, height: 82, borderRadius: Radius.sm },
  noPhoto: { backgroundColor: Reva.soft, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: Reva.text },
  meta: { color: Reva.textSecondary, marginTop: 2 },
  time: { color: Reva.textSecondary, fontSize: 12, marginTop: 4 },
  match: { alignSelf: 'flex-start', marginTop: 6, backgroundColor: Reva.soft, borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  matchText: { color: Reva.primaryDark, fontSize: 12, fontWeight: '700' },
  chip: { borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 2 },
  chipText: { fontSize: 11, fontWeight: '700' },
});
