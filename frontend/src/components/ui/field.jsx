import { cn } from '@/lib/utils';
export const Field = ({ label, children, className }) => (
  <label className={cn('block space-y-1.5', className)}><span className="text-xs font-medium text-muted-foreground">{label}</span>{children}</label>
);
export const PageHeader = ({ title, desc, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-2xl font-semibold tracking-tight">{title}</h1>{desc && <p className="mt-1 text-sm text-muted-foreground">{desc}</p>}</div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
);
export const Empty = ({ children }) => <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
