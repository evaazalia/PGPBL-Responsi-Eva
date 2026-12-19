import { useEffect, useState } from 'react';
import { onValue, ref } from 'firebase/database';
import { db } from '@/lib/firebase';
import type { Report } from '@/lib/reports';

export function useReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onValue(
      ref(db, 'reports'),
      (snap) => {
        const val = snap.val() as Record<string, Omit<Report, 'id'>> | null;
        const list = val ? Object.entries(val).map(([id, r]) => ({ id, ...r })) : [];
        list.sort((a, b) => b.createdAt - a.createdAt);
        setReports(list);
        setLoading(false);
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      },
    );
    return unsub;
  }, []);

  return { reports, loading, error };
}
