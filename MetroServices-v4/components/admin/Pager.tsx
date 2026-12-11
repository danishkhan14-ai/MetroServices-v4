import React from 'react';
import { PAGE_SIZE, btn } from './ui.ts';

const Pager: React.FC<{ page: number; total: number; onPage: (p: number) => void }> = ({ page, total, onPage }) => {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <div className="flex items-center justify-between gap-3 mt-4 text-xs font-bold">
      <span className="opacity-60">{total} total</span>
      <div className="flex items-center gap-2">
        <button className={`${btn} bg-gray-500`} disabled={page <= 0} onClick={() => onPage(page - 1)}>‹ Prev</button>
        <span>{page + 1} / {pages}</span>
        <button className={`${btn} bg-gray-500`} disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>Next ›</button>
      </div>
    </div>
  );
};
export default Pager;
