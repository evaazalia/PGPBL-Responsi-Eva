import React, { useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { Link } from 'expo-router';
import { AuthShell, Field, PrimaryButton } from '@/components/reva/auth-form';
import { authErrorMessage, useAuth } from '@/context/auth-context';
import { Reva } from '@/constants/reva-theme';
import { isEmail } from '@/lib/validate';

export default function LoginScreen() {
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Belum lengkap', 'Isi email dan password dulu ya.');
      return;
    }
    if (!isEmail(email)) {
      Alert.alert('Email belum benar', 'Cek lagi penulisan emailnya ya.');
      return;
    }
    try {
      setLoading(true);
      await login(email, password);
    } catch (e) {
      Alert.alert('Gagal masuk', authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const onForgot = async () => {
    if (!isEmail(email)) {
      Alert.alert('Isi emailnya dulu', 'Tulis emailmu di kolom Email, lalu ketuk "Lupa password?" lagi.');
      return;
    }
    try {
      await resetPassword(email);
      Alert.alert('Email terkirim', 'Cek inbox (atau folder spam) untuk link reset password.');
    } catch (e) {
      Alert.alert('Gagal mengirim', authErrorMessage(e));
    }
  };

  return (
    <AuthShell title="Selamat datang kembali" subtitle="Masuk untuk lanjut mencari dan melaporkan barang.">
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="nama@email.com" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Password kamu" />
      <TouchableOpacity onPress={onForgot} style={{ alignSelf: 'flex-end', marginBottom: 10, marginTop: -4 }}>
        <Text style={{ color: Reva.primary, fontWeight: '600', fontSize: 13 }}>Lupa password?</Text>
      </TouchableOpacity>
      <PrimaryButton title="Masuk" onPress={onSubmit} loading={loading} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 18 }}>
        <Text style={{ color: Reva.textSecondary }}>Belum punya akun? </Text>
        <Link href="/register" style={{ color: Reva.primary, fontWeight: '700' }}>Daftar</Link>
      </View>
    </AuthShell>
  );
}
