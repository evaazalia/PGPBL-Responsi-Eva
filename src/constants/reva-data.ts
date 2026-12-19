export const CATEGORIES = ['Dompet', 'HP & Elektronik', 'Tas', 'Kunci', 'Dokumen & Kartu', 'Pakaian', 'Lainnya'] as const;

export const TIME_CHOICES = [
  { label: 'Hari ini', days: 0 },
  { label: 'Kemarin', days: 1 },
  { label: '2 hari lalu', days: 2 },
  { label: '3 hari lalu', days: 3 },
  { label: 'Seminggu lalu', days: 7 },
] as const;

export const TYPE_LABEL = { lost: 'Kehilangan', found: 'Ditemukan' } as const;
