import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { AuthShell, Field, PrimaryButton } from '@/components/reva/auth-form';
import { authErrorMessage, useAuth } from '@/context/auth-context';
import { Reva } from '@/constants/reva-theme';
import { isEmail } from '@/lib/validate';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Belum lengkap', 'Nama, email, dan password wajib diisi.');
      return;
    }
    if (!isEmail(email)) return Alert.alert('Email belum benar', 'Cek lagi penulisan emailnya ya.');
    if (password.length < 6) return Alert.alert('Password terlalu pendek', 'Minimal 6 karakter ya.');
    if (password !== confirm) return Alert.alert('Password tidak sama', 'Pastikan konfirmasi password sama persis.');
    try {
      setLoading(true);
      await register(name, email, password);
    } catch (e) {
      Alert.alert('Gagal daftar', authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Buat akun REVA" subtitle="Cuma sebentar, habis itu kamu bisa langsung bikin laporan.">
      <Field label="Nama" value={name} onChangeText={setName} maxLength={40} placeholder="Nama kamu" />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="nama@email.com" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Minimal 6 karakter" />
      <Field label="Ulangi password" value={confirm} onChangeText={setConfirm} secureTextEntry placeholder="Ketik password lagi" />
      <PrimaryButton title="Daftar" onPress={onSubmit} loading={loading} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 18 }}>
        <Text style={{ color: Reva.textSecondary }}>Sudah punya akun? </Text>
        <Link href="/login" style={{ color: Reva.primary, fontWeight: '700' }}>Masuk</Link>
      </View>
    </AuthShell>
  );
}
