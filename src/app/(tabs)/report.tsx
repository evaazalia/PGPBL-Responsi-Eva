import React, { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/reva/screen';
import { ReportForm } from '@/components/reva/report-form';
import { useAuth } from '@/context/auth-context';
import { createReport, prepareImage, Report } from '@/lib/reports';
import { useReports } from '@/hooks/use-reports';
import { findMatches } from '@/lib/match';

export default function ReportScreen() {
  const { user } = useAuth();
  const [formKey, setFormKey] = useState(0);
  const { reports } = useReports();

  return (
    <Screen title="Buat Laporan">
      <ReportForm
        key={formKey}
        submitLabel="Kirim laporan"
        onSubmit={async (values, photo) => {
          if (!user) return;
          const img = photo?.uri ? await prepareImage(photo.uri) : undefined;
          const name = user.displayName ?? 'Pengguna REVA';
          const id = await createReport({ uid: user.uid, name }, values, img);
          setFormKey((k) => k + 1); // kosongkan form

          // langsung cek REVA MATCH untuk laporan yang baru dibuat
          const now = Date.now();
          const fresh: Report = { ...values, id, status: 'open', ownerId: user.uid, ownerName: name, createdAt: now, updatedAt: now };
          const found = findMatches(fresh, reports);
          if (found.length > 0) {
            Alert.alert('🎯 Ada yang mungkin cocok!', `Laporanmu terkirim, dan REVA menemukan ${found.length} potensi kecocokan.`, [
              { text: 'Nanti', style: 'cancel', onPress: () => router.navigate('/activity') },
              { text: 'Lihat', onPress: () => router.push({ pathname: '/match/[id]', params: { id } }) },
            ]);
          } else {
            Alert.alert('Berhasil', 'Laporanmu sudah terkirim. REVA akan memberi tahu kalau ada yang mirip.');
            router.navigate('/activity');
          }
        }}
      />
    </Screen>
  );
}
