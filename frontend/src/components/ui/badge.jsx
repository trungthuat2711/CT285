import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const v = cva('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', {
  variants: { variant: { secondary: 'bg-secondary text-muted-foreground', blue: 'bg-blue-100 text-blue-700', amber: 'bg-amber-100 text-amber-700',
    green: 'bg-green-100 text-green-700', destructive: 'bg-red-100 text-red-700', outline: 'border text-foreground' } },
  defaultVariants: { variant: 'secondary' } });
export const Badge = ({ className, variant, ...p }) => <span className={cn(v({ variant }), className)} {...p} />;
