import { cn } from '@/lib/utils';

export function BrandMark({ className }) {
  return (
    <svg className={cn('shrink-0', className)} viewBox="0 0 48 48" fill="none" aria-label="Logo Nhà hàng Nhóm 6">
      <rect width="48" height="48" rx="13" fill="currentColor" />
      <circle cx="24" cy="24" r="16" stroke="#FFF8ED" strokeWidth="2" />
      <circle cx="24" cy="24" r="10.5" stroke="#FFF8ED" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
      <path d="M18 30V18H21.1L26.9 26.2V18H30V30H26.9L21.1 21.8V30H18Z" fill="#FFF8ED" />
    </svg>
  );
}

export default function Brand({ compact = false, className }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <BrandMark className="h-10 w-10 text-primary" />
      {!compact && (
        <div className="leading-tight">
          <p className="brand-name text-[15px] font-bold">Nhà hàng Nhóm 6</p>
          <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-current opacity-55">Quản lý nhà hàng</p>
        </div>
      )}
    </div>
  );
}
