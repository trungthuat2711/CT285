import { cn } from '@/lib/utils';
export const Card = ({ className, ...p }) => <div className={cn('rounded-xl border bg-card text-card-foreground shadow-sm', className)} {...p} />;
export const CardHeader = ({ className, ...p }) => <div className={cn('flex flex-col space-y-1 p-5 pb-2', className)} {...p} />;
export const CardTitle = ({ className, ...p }) => <h3 className={cn('font-semibold leading-none tracking-tight', className)} {...p} />;
export const CardContent = ({ className, ...p }) => <div className={cn('p-5 pt-3', className)} {...p} />;
