import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { get, ref } from 'firebase/database';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/auth-context';
import { Report, getPhoto, prepareImage, updateReport } from '@/lib/reports';
import { ReportForm } from '@/components/reva/report-form';
import { Reva } from '@/constants/reva-theme';

export default function EditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [report, setReport] = useState<Report | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const snap = await get(ref(db, `reports/${id}`));
        if (snap.exists()) setReport({ id, ...snap.val() } as Report);
        setPhoto(await getPhoto(id));
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={Reva.primary} /></View>;
  if (!report || report.ownerId !== user?.uid) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><Text style={{ color: Reva.textSecondary }}>Laporan tidak bisa diedit.</Text></View>;
  }

  return (
    <ScrollView style={{ backgroundColor: Reva.background }} contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
      <ReportForm
        initial={report}
        initialPhoto={photo}
        submitLabel="Simpan perubahan"
        onSubmit={async (values, photoChange) => {
          const img = photoChange === undefined ? undefined : photoChange.uri ? await prepareImage(photoChange.uri) : null;
          await updateReport(report.id, values, img);
          Alert.alert('Tersimpan', 'Laporanmu sudah diperbarui.');
          router.back();
        }}
      />
    </ScrollView>
  );
}
