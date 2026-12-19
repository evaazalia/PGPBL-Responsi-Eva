import { get, push, ref, remove, set, update } from 'firebase/database';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { db } from '@/lib/firebase';

export type ReportType = 'lost' | 'found';
export type ReportStatus = 'open' | 'resolved';

export interface Report {
  id: string;
  type: ReportType;
  title: string;
  category: string;
  description: string;
  color: string;
  eventTime: number;
  locationName: string;
  latitude: number;
  longitude: number;
  contact: string;
  thumb?: string; // foto kecil untuk daftar
  status: ReportStatus;
  ownerId: string;
  ownerName: string;
  createdAt: number;
  updatedAt: number;
}

export type ReportInput = Pick<
  Report,
  'type' | 'title' | 'category' | 'description' | 'color' | 'eventTime' | 'locationName' | 'latitude' | 'longitude' | 'contact'
>;

// undefined ditolak Firebase, null artinya "hapus field"
const strip = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/** Foto besar (800px) disimpan terpisah dari thumbnail (160px) supaya daftar laporan tetap ringan. */
export async function prepareImage(uri: string) {
  const full = await manipulateAsync(uri, [{ resize: { width: 800 } }], { compress: 0.6, format: SaveFormat.JPEG, base64: true });
  const thumb = await manipulateAsync(uri, [{ resize: { width: 160 } }], { compress: 0.5, format: SaveFormat.JPEG, base64: true });
  return {
    photo: `data:image/jpeg;base64,${full.base64}`,
    thumb: `data:image/jpeg;base64,${thumb.base64}`,
  };
}

type Prepared = { photo: string; thumb: string };

export async function createReport(owner: { uid: string; name: string }, input: ReportInput, img?: Prepared) {
  const r = push(ref(db, 'reports'));
  const id = r.key as string;
  const now = Date.now();
  await set(
    r,
    strip({ ...input, thumb: img?.thumb, status: 'open', ownerId: owner.uid, ownerName: owner.name, createdAt: now, updatedAt: now }),
  );
  if (img) await set(ref(db, `report_photos/${id}`), img.photo);
  return id;
}

/** img: undefined = foto tidak berubah, null = hapus foto, objek = ganti foto */
export async function updateReport(id: string, input: ReportInput, img?: Prepared | null) {
  const patch: Record<string, unknown> = { ...input, updatedAt: Date.now() };
  if (img) patch.thumb = img.thumb;
  if (img === null) patch.thumb = null;
  await update(ref(db, `reports/${id}`), strip(patch));
  if (img) await set(ref(db, `report_photos/${id}`), img.photo);
  if (img === null) await remove(ref(db, `report_photos/${id}`));
}

export async function setReportStatus(id: string, status: ReportStatus) {
  await update(ref(db, `reports/${id}`), { status, updatedAt: Date.now() });
}

export async function deleteReport(id: string) {
  // foto dihapus dulu, karena aturan keamanan mengecek pemilik lewat data laporan
  await remove(ref(db, `report_photos/${id}`));
  await remove(ref(db, `reports/${id}`));
}

export async function getPhoto(id: string): Promise<string | null> {
  const snap = await get(ref(db, `report_photos/${id}`));
  return snap.exists() ? (snap.val() as string) : null;
}
