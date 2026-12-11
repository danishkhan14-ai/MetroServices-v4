export interface Ui { dark: boolean; say: (m: string, err?: boolean) => void }
export const box = (d: boolean) => `rounded-3xl border ${d ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0] shadow-sm'}`;
export const inp = (d: boolean) => `p-3 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 text-sm w-full ${d ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-[#E2E8F0]'}`;
export const btn = 'px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white disabled:opacity-50';
export const PAGE_SIZE = 20;
// keep user-typed search text safe inside a PostgREST .or() filter
export const safeQ = (q: string) => q.trim().replace(/[%,()*\\]/g, ' ');
