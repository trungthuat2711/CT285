import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export function Pagination({ page, pageCount, pageSize, total, onPageChange, onPageSizeChange }) {
  if (total <= pageSize) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const shownPages = pageCount <= 5
    ? Array.from({ length: pageCount }, (_, index) => index + 1)
    : [...new Set([1, page - 1, page, page + 1, pageCount].filter((n) => n >= 1 && n <= pageCount))];

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
      <p className="text-muted-foreground">Hiển thị {first}–{last} trong {total}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="mr-1 flex items-center gap-2 text-xs text-muted-foreground">
          Số dòng
          <Select aria-label="Số dòng mỗi trang" className="h-8" value={pageSize} onChange={(e) => onPageSizeChange(e.target.value)}>
            {[10, 20, 50].map((size) => <option key={size} value={size}>{size}</option>)}
          </Select>
        </label>
        <button type="button" aria-label="Trang trước" disabled={page <= 1} onClick={() => onPageChange(page - 1)}
          className="grid h-8 w-8 place-items-center rounded-md border text-muted-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" />
        </button>
        {shownPages.map((number, index) => (
          <span key={number} className="flex items-center gap-1.5">
            {index > 0 && number - shownPages[index - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
            <button type="button" aria-label={`Trang ${number}`} aria-current={page === number ? 'page' : undefined}
              onClick={() => onPageChange(number)}
              className={cn('h-8 min-w-8 rounded-md border px-2 text-xs font-medium hover:bg-muted', page === number && 'border-primary bg-primary text-primary-foreground hover:bg-primary/90')}>
              {number}
            </button>
          </span>
        ))}
        <button type="button" aria-label="Trang sau" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}
          className="grid h-8 w-8 place-items-center rounded-md border text-muted-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
