import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function MenuItemImage({ item, Icon, className = 'h-10 w-10 rounded-lg' }) {
  const [imageError, setImageError] = useState(false);
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden bg-secondary text-primary', className)}>
      {item.hinh_anh && !imageError
        ? <img src={item.hinh_anh} alt={item.ten_mon} onError={() => setImageError(true)} className="h-full w-full object-cover" />
        : <Icon className="h-5 w-5" />}
    </span>
  );
}
