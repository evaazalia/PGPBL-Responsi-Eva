import { haversine } from '@/lib/geo';
import type { Report } from '@/lib/reports';

/**
 * REVA MATCH — skor kecocokan sederhana berbasis aturan (tanpa AI).
 * Bobot ini rancangan awal dan boleh diubah setelah diuji dengan data contoh.
 *   Kategori   : 40  (wajib sama, kalau beda langsung tidak dianggap cocok)
 *   Jarak      : 25  (penuh di titik yang sama, habis di MAX_DISTANCE_M)
 *   Kata kunci : 20  (irisan kata pada nama + warna + deskripsi)
 *   Waktu      : 15  (penuh di hari yang sama, habis di MAX_TIME_DAYS)
 * Total 100. Laporan dengan skor di bawah MIN_SCORE tidak ditampilkan.
 */
export const WEIGHTS = { category: 40, distance: 25, keywords: 20, time: 15 } as const;
export const MAX_DISTANCE_M = 5000;
export const MAX_TIME_DAYS = 7;
export const MIN_SCORE = 55;
const DAY = 86400000;

const STOP = new Set([
  'yang', 'dan', 'dari', 'dengan', 'atau', 'untuk', 'pada', 'ini', 'itu', 'ada', 'saya', 'aku', 'dalam', 'tadi',
  'kemarin', 'hari', 'warna', 'merek', 'ciri', 'barang', 'punya', 'milik', 'sebuah', 'satu', 'lagi', 'sudah',
  'belum', 'hilang', 'ditemukan', 'kehilangan', 'menemukan', 'tertinggal', 'jatuh', 'ketinggalan', 'ketemu',
]);

function tokens(r: Pick<Report, 'title' | 'color' | 'description'>) {
  const text = `${r.title} ${r.color} ${r.description}`.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const out = new Set<string>();
  for (const raw of text.split(/\s+/)) {
    const w = raw.replace(/nya$/, '');
    if (w.length >= 3 && !STOP.has(w)) out.add(w);
  }
  return out;
}

export interface MatchResult {
  other: Report;
  score: number; // 0–100
  label: string;
  distance: number; // meter
  parts: { category: number; distance: number; keywords: number; time: number };
  sharedWords: string[];
}

export function matchLabel(score: number) {
  if (score >= 80) return 'Potensi cocok tinggi';
  if (score >= 65) return 'Potensi cocok sedang';
  return 'Potensi cocok';
}

/** Skor antara dua laporan (urutan bebas). null kalau tidak layak dibandingkan. */
export function scoreMatch(a: Report, b: Report): MatchResult | null {
  if (a.type === b.type) return null;
  if (a.status !== 'open' || b.status !== 'open') return null;
  if (a.category !== b.category) return null;

  const lost = a.type === 'lost' ? a : b;
  const found = a.type === 'found' ? a : b;

  const distance = haversine(a, b);
  if (distance > MAX_DISTANCE_M * 2) return null;
  const dScore = WEIGHTS.distance * Math.max(0, 1 - distance / MAX_DISTANCE_M);

  const ta = tokens(a);
  const tb = tokens(b);
  const shared = [...ta].filter((w) => tb.has(w));
  const ratio = ta.size && tb.size ? Math.min(1, shared.length / Math.min(ta.size, tb.size)) : 0;
  const kScore = WEIGHTS.keywords * ratio;

  // barang ditemukan tidak mungkin jauh lebih dulu daripada kehilangannya (toleransi 1 hari)
  const diffDays = (found.eventTime - lost.eventTime) / DAY;
  const tScore = diffDays < -1 ? 0 : WEIGHTS.time * Math.max(0, 1 - Math.abs(diffDays) / MAX_TIME_DAYS);

  const parts = {
    category: WEIGHTS.category,
    distance: Math.round(dScore),
    keywords: Math.round(kScore),
    time: Math.round(tScore),
  };
  const score = Math.round(parts.category + dScore + kScore + tScore);
  if (score < MIN_SCORE) return null;
  return { other: b, score, label: matchLabel(score), distance, parts, sharedWords: shared.slice(0, 6) };
}

/** Kandidat cocok untuk satu laporan, diurutkan dari skor tertinggi. */
export function findMatches(target: Report, all: Report[], limit = 10): MatchResult[] {
  return all
    .filter((o) => o.id !== target.id && o.ownerId !== target.ownerId)
    .map((o) => scoreMatch(target, o))
    .filter((m): m is MatchResult => m !== null)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit);
}

/** Semua kecocokan untuk laporan aktif milik satu pengguna: id laporan → daftar kandidat. */
export function computeMyMatches(all: Report[], uid?: string) {
  const map = new Map<string, MatchResult[]>();
  if (!uid) return map;
  for (const r of all) {
    if (r.ownerId !== uid || r.status !== 'open') continue;
    const m = findMatches(r, all);
    if (m.length) map.set(r.id, m);
  }
  return map;
}
