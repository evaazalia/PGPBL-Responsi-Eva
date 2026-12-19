import React, { useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Reva, Radius } from '@/constants/reva-theme';
import { CATEGORIES, TIME_CHOICES } from '@/constants/reva-data';
import { formatDate } from '@/lib/format';
import { isPhone } from '@/lib/validate';
import { PrimaryButton } from '@/components/reva/auth-form';
import { LocationPicker } from '@/components/reva/location-picker';
import type { Report, ReportInput, ReportType } from '@/lib/reports';

/** uri: foto baru dipilih, null: foto dihapus, undefined: tidak berubah */
export type PhotoChange = { uri: string | null } | undefined;

type Props = {
  initial?: Report;
  initialPhoto?: string | null;
  submitLabel: string;
  onSubmit: (values: ReportInput, photo: PhotoChange) => Promise<void>;
};

export function ReportForm({ initial, initialPhoto, submitLabel, onSubmit }: Props) {
  const [type, setType] = useState<ReportType>(initial?.type ?? 'lost');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [color, setColor] = useState(initial?.color ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [contact, setContact] = useState(initial?.contact ?? '');
  const [locationName, setLocationName] = useState(initial?.locationName ?? '');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(
    initial ? { latitude: initial.latitude, longitude: initial.longitude } : null,
  );
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [days, setDays] = useState<number | null>(initial ? null : 0);
  const [photoUri, setPhotoUri] = useState<string | null>(initialPhoto ?? null);
  const [photoChange, setPhotoChange] = useState<PhotoChange>(undefined);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const pick = async (from: 'camera' | 'gallery') => {
    const perm =
      from === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('Izin ditolak', 'Aktifkan izin di pengaturan HP untuk memilih foto.');
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsEditing: true };
    const res = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled) {
      setPhotoUri(res.assets[0].uri);
      setPhotoChange({ uri: res.assets[0].uri });
    }
  };

  const removePhoto = () => {
    setPhotoUri(null);
    setPhotoChange(initialPhoto ? { uri: null } : undefined);
  };

  const useGps = async () => {
    try {
      setGpsLoading(true);
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') return Alert.alert('Izin ditolak', 'REVA butuh izin lokasi untuk menandai tempatnya.');
      if (!(await Location.hasServicesEnabledAsync()) && Platform.OS === 'android') {
        try { await Location.enableNetworkProviderAsync(); } catch { return Alert.alert('GPS mati', 'Aktifkan layanan lokasi dulu ya.'); }
      }
      let pos: Location.LocationObject | null = null;
      try {
        pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      } catch {
        pos = await Location.getLastKnownPositionAsync({});
      }
      if (!pos) return Alert.alert('Gagal', 'Lokasi belum bisa ditentukan, coba lagi sebentar.');
      setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      setAccuracy(pos.coords.accuracy ?? null);
    } finally {
      setGpsLoading(false);
    }
  };

  const submit = async () => {
    if (!title.trim()) return Alert.alert('Belum lengkap', 'Nama barang wajib diisi.');
    if (!category) return Alert.alert('Belum lengkap', 'Pilih kategori barangnya dulu.');
    if (!locationName.trim()) return Alert.alert('Belum lengkap', 'Isi nama tempat kejadiannya.');
    if (!coords) return Alert.alert('Belum lengkap', 'Tandai titik lokasi dengan "Gunakan lokasi saya" atau "Pilih di peta".');
    if (contact.trim() && !isPhone(contact)) return Alert.alert('Nomor belum benar', 'Isi nomor WhatsApp yang valid (9–15 digit) atau kosongkan saja.');
    const eventTime = days === null ? (initial?.eventTime ?? Date.now()) : Date.now() - days * 86400000;
    try {
      setSaving(true);
      await onSubmit(
        { type, title: title.trim(), category, color: color.trim(), description: description.trim(), contact: contact.trim(), eventTime, locationName: locationName.trim(), ...coords },
        photoChange,
      );
    } catch (e: any) {
      Alert.alert('Gagal menyimpan', e?.message ?? 'Coba lagi nanti.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: 18 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['lost', 'found'] as const).map((t) => {
          const active = type === t;
          const c = t === 'lost' ? Reva.lost : Reva.found;
          return (
            <TouchableOpacity key={t} onPress={() => setType(t)} style={[s.typeBtn, { borderColor: c }, active && { backgroundColor: c }]}>
              <Text style={[s.typeText, { color: active ? '#fff' : c }]}>{t === 'lost' ? 'Saya kehilangan' : 'Saya menemukan'}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Block label="Foto barang (opsional)">
        {photoUri ? (
          <View>
            <Image source={{ uri: photoUri }} style={s.preview} contentFit="cover" />
            <TouchableOpacity onPress={removePhoto} style={s.removeBtn}><Text style={{ color: '#fff', fontWeight: '700' }}>Hapus foto</Text></TouchableOpacity>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <GhostButton text="📷  Kamera" onPress={() => pick('camera')} />
            <GhostButton text="🖼️  Galeri" onPress={() => pick('gallery')} />
          </View>
        )}
      </Block>

      <Block label="Nama barang">
        <TextInput style={s.input} value={title} maxLength={60} onChangeText={setTitle} placeholder="Contoh: Dompet kulit hitam" placeholderTextColor="#9DB5B8" />
      </Block>

      <Block label="Kategori">
        <View style={s.wrap}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity key={c} onPress={() => setCategory(c)} style={[s.pill, category === c && s.pillActive]}>
              <Text style={[s.pillText, category === c && { color: '#fff' }]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Block>

      <Block label="Warna (opsional)">
        <TextInput style={s.input} value={color} maxLength={30} onChangeText={setColor} placeholder="Contoh: hitam" placeholderTextColor="#9DB5B8" />
      </Block>

      <Block label="Ciri-ciri / deskripsi">
        <TextInput style={[s.input, { height: 96, textAlignVertical: 'top' }]} multiline value={description} maxLength={300} onChangeText={setDescription} placeholder="Merek, ciri khusus, isi di dalamnya, dll." placeholderTextColor="#9DB5B8" />
        <Text style={[s.hint, { textAlign: 'right' }]}>{description.length}/300</Text>
      </Block>

      <Block label="Kapan kejadiannya?">
        {initial && days === null && <Text style={s.hint}>Tercatat: {formatDate(initial.eventTime)}</Text>}
        <View style={s.wrap}>
          {TIME_CHOICES.map((t) => (
            <TouchableOpacity key={t.label} onPress={() => setDays(t.days)} style={[s.pill, days === t.days && s.pillActive]}>
              <Text style={[s.pillText, days === t.days && { color: '#fff' }]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Block>

      <Block label="Lokasi kejadian">
        <TextInput style={s.input} value={locationName} maxLength={80} onChangeText={setLocationName} placeholder="Nama tempat, misal: Perpustakaan Pusat" placeholderTextColor="#9DB5B8" />
        <TouchableOpacity style={s.gps} onPress={useGps} disabled={gpsLoading}>
          {gpsLoading ? <ActivityIndicator color={Reva.primary} /> : <Text style={s.gpsText}>📍  Gunakan lokasi saya</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={[s.gps, { backgroundColor: Reva.card }]} onPress={() => setPickerOpen(true)}>
          <Text style={s.gpsText}>🗺️  Pilih di peta</Text>
        </TouchableOpacity>
        <LocationPicker
          visible={pickerOpen}
          initial={coords}
          onCancel={() => setPickerOpen(false)}
          onConfirm={(c) => {
            setCoords(c);
            setAccuracy(null);
            setPickerOpen(false);
          }}
        />
        {coords && (
          <Text style={s.hint}>
            Titik: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
            {accuracy != null ? `  (±${accuracy.toFixed(0)} m)` : ''}
          </Text>
        )}
      </Block>

      <Block label="Kontak (opsional)">
        <TextInput style={s.input} value={contact} maxLength={20} onChangeText={setContact} keyboardType="phone-pad" placeholder="Nomor WhatsApp, misal 0812xxxx" placeholderTextColor="#9DB5B8" />
        <Text style={s.hint}>Hanya dipakai supaya pemilik/penemu bisa menghubungimu.</Text>
      </Block>

      <PrimaryButton title={submitLabel} onPress={submit} loading={saving} />
    </View>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      {children}
    </View>
  );
}

function GhostButton({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={s.ghost}>
      <Text style={{ color: Reva.primaryDark, fontWeight: '600' }}>{text}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  typeBtn: { flex: 1, borderWidth: 2, borderRadius: Radius.pill, paddingVertical: 12, alignItems: 'center' },
  typeText: { fontWeight: '800' },
  label: { color: Reva.text, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: Reva.border, borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: Reva.text, backgroundColor: Reva.card },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderWidth: 1, borderColor: Reva.border, backgroundColor: Reva.card, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  pillActive: { backgroundColor: Reva.primary, borderColor: Reva.primary },
  pillText: { color: Reva.text, fontWeight: '600' },
  hint: { color: Reva.textSecondary, fontSize: 12 },
  gps: { borderWidth: 1, borderColor: Reva.primary, borderRadius: Radius.pill, paddingVertical: 11, alignItems: 'center', backgroundColor: Reva.soft },
  gpsText: { color: Reva.primaryDark, fontWeight: '700' },
  ghost: { flex: 1, borderWidth: 1, borderStyle: 'dashed', borderColor: Reva.primary, borderRadius: Radius.md, paddingVertical: 22, alignItems: 'center', backgroundColor: Reva.card },
  preview: { width: '100%', height: 200, borderRadius: Radius.md },
  removeBtn: { position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 6 },
});
