import { useEffect, useState } from 'react';
import { onValue, ref } from 'firebase/database';
import { db } from '@/lib/firebase';

/** true kalau Firebase terhubung. Baru dianggap offline setelah 3 detik supaya tidak berkedip saat aplikasi dibuka. */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = onValue(ref(db, '.info/connected'), (snap) => {
      if (timer) clearTimeout(timer);
      if (snap.val() === true) setOnline(true);
      else timer = setTimeout(() => setOnline(false), 3000);
    });
    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, []);
  return online;
}
