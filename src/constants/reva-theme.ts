// Palet REVA — diambil langsung dari gradasi warna logo
export const Reva = {
  primary: '#14AEB9', // teal-cyan utama (tombol, tab aktif)
  primaryDark: '#0C6D74', // teal gelap (header, judul)
  primaryLight: '#55C5DB', // biru muda (aksen)
  soft: '#D6F1F3', // latar chip / ikon pendukung
  background: '#F4FAFA',
  card: '#FFFFFF',
  text: '#0B3F45',
  textSecondary: '#5B7C80',
  border: '#DCEBEC',
  lost: '#E5645B', // marker/label kehilangan
  found: '#14AEB9', // marker/label ditemukan
  danger: '#D64545',
} as const;

export const Radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;
