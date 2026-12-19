import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LeafletMap, MapView } from '@/components/reva/leaflet-map';
import { useUserLocation } from '@/hooks/use-user-location';
import { Coords, DEFAULT_CENTER } from '@/lib/geo';
import { Reva, Radius } from '@/constants/reva-theme';

type Props = { visible: boolean; initial: Coords | null; onCancel: () => void; onConfirm: (c: Coords) => void };

export function LocationPicker({ visible, initial, onCancel, onConfirm }: Props) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      {visible && <Inner initial={initial} onCancel={onCancel} onConfirm={onConfirm} />}
    </Modal>
  );
}

function Inner({ initial, onCancel, onConfirm }: Omit<Props, 'visible'>) {
  const { loc, status, refresh } = useUserLocation();
  const [picked, setPicked] = useState<Coords | null>(initial);
  const start = initial ?? DEFAULT_CENTER;
  const [view, setView] = useState<MapView>({ key: 1, lat: start.latitude, lng: start.longitude, zoom: initial ? 17 : 15 });

  // kalau belum ada titik sebelumnya, arahkan peta ke posisi pengguna begitu ketemu
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    if (loc && !initial && !moved) {
      setMoved(true);
      setView((v) => ({ key: v.key + 1, lat: loc.latitude, lng: loc.longitude, zoom: 17 }));
    }
  }, [loc, initial, moved]);

  const goToMe = async () => {
    const c = (await refresh()) ?? loc;
    if (c) setView((v) => ({ key: v.key + 1, lat: c.latitude, lng: c.longitude, zoom: 17 }));
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Text style={s.title}>Pilih lokasi di peta</Text>
        <Text style={s.hint}>Ketuk peta untuk menaruh pin di tempat kejadian.</Text>
      </View>

      <View style={{ flex: 1 }}>
        <LeafletMap mode="pick" picked={picked} user={loc} view={view} onPick={setPicked} />
        <TouchableOpacity style={s.locate} onPress={goToMe}>
          <Text style={{ fontSize: 20 }}>{status === 'loading' ? '⏳' : '📍'}</Text>
        </TouchableOpacity>
      </View>

      <View style={s.footer}>
        <Text style={s.coords}>
          {picked ? `Titik: ${picked.latitude.toFixed(5)}, ${picked.longitude.toFixed(5)}` : 'Belum ada titik dipilih'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity style={[s.btn, s.btnGhost]} onPress={onCancel}>
            <Text style={{ color: Reva.primaryDark, fontWeight: '700' }}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btn, !picked && { opacity: 0.5 }]} disabled={!picked} onPress={() => picked && onConfirm(picked)}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>Pakai titik ini</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Reva.background },
  header: { padding: 16, paddingBottom: 10 },
  title: { fontSize: 20, fontWeight: '800', color: Reva.primaryDark },
  hint: { color: Reva.textSecondary, marginTop: 2 },
  locate: { position: 'absolute', right: 10, top: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: Reva.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Reva.border, elevation: 3 },
  footer: { padding: 16, gap: 10, backgroundColor: Reva.card, borderTopWidth: 1, borderColor: Reva.border },
  coords: { color: Reva.text, fontWeight: '600' },
  btn: { flex: 1, backgroundColor: Reva.primary, borderRadius: Radius.pill, paddingVertical: 13, alignItems: 'center' },
  btnGhost: { backgroundColor: Reva.card, borderWidth: 1, borderColor: Reva.primary },
});
