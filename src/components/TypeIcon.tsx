import {
  Briefcase,
  Buildings,
  ClockCountdown,
  FolderSimple,
  ListChecks,
  Package,
  Receipt,
  Star,
} from '@phosphor-icons/react';
import type { TypeIconKey } from '../types';

interface Props {
  icon: TypeIconKey;
  size?: number;
  weight?: 'regular' | 'bold' | 'duotone' | 'fill';
  className?: string;
}

export function TypeIcon({ icon, size = 16, weight = 'duotone', className = '' }: Props) {
  switch (icon) {
    case 'briefcase':
      return <Briefcase size={size} weight={weight} className={className} />;
    case 'buildings':
      return <Buildings size={size} weight={weight} className={className} />;
    case 'receipt':
      return <Receipt size={size} weight={weight} className={className} />;
    case 'package':
      return <Package size={size} weight={weight} className={className} />;
    case 'clock':
      return <ClockCountdown size={size} weight={weight} className={className} />;
    case 'folder':
      return <FolderSimple size={size} weight={weight} className={className} />;
    case 'star':
      return <Star size={size} weight={weight} className={className} />;
    case 'list':
    default:
      return <ListChecks size={size} weight={weight} className={className} />;
  }
}
