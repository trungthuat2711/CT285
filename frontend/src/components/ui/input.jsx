import * as React from 'react';
import { cn } from '@/lib/utils';
export const Input = React.forwardRef(({ className, type, ...p }, ref) => (
  <input ref={ref} type={type} className={cn('flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50', className)} {...p} />
));
export const Select = ({ className, ...p }) => (
  <select className={cn('h-9 rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring', className)} {...p} />
);
