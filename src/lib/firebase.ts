import { getApp, getApps, initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getAuth, initializeAuth } from 'firebase/auth';
// @ts-ignore — tipe bawaan belum mengekspos fungsi ini, padahal tersedia di build React Native
import { getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Satu tempat untuk konfigurasi Firebase (sebelumnya dobel di tiap file).
const firebaseConfig = {
  apiKey: "AIzaSyAPulxz3ICRknN4miwxb2L6EvPP2VdQjb4",
  authDomain: "pgpbl26.firebaseapp.com",
  databaseURL: "https://pgpbl26-default-rtdb.firebaseio.com",
  projectId: "pgpbl26",
  storageBucket: "pgpbl26.firebasestorage.app",
  messagingSenderId: "469607359031",
  appId: "1:469607359031:web:f8bae886ab94ac3fc755b2"
};

const isNew = getApps().length === 0;
export const app = isNew ? initializeApp(firebaseConfig) : getApp();

export const auth =
  isNew && Platform.OS !== 'web'
    ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
    : getAuth(app);

export const db = getDatabase(app);
