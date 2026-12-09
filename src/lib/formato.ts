const nf0 = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 });
const usd = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export const fmtNum = (n: number | null | undefined, dec = 0) =>
  n == null || Number.isNaN(n) ? '—' : (dec ? nf1 : nf0).format(n);
export const fmtUSD = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? '—' : usd.format(n));
export const fmtUSDCompacto = (n: number) =>
  Math.abs(n) >= 1e6 ? `US$ ${nf1.format(n / 1e6)} M` : Math.abs(n) >= 1e3 ? `US$ ${nf0.format(n / 1e3)} k` : usd.format(n);
export const fmtPct = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? '—' : `${nf1.format(n)} %`);
/** 'AAAA-MM-DD' → 'DD/MM/AAAA' */
export const fmtFecha = (f: string | null | undefined) => {
  if (!f) return '—';
  const [a, m, d] = f.slice(0, 10).split('-');
  return d ? `${d}/${m}/${a}` : f;
};
export const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** Quita tildes y pasa a minúsculas para búsquedas. */
export const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
