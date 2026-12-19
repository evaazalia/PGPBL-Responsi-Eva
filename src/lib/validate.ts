export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
/** Nomor telepon: 9–15 digit, boleh diawali + dan berisi spasi/strip. */
export const isPhone = (v: string) => /^\+?[\d\s-]{9,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 9 && v.replace(/\D/g, '').length <= 15;
