import type { LucideIcon } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface Props {
  title?: string;
  icon?: LucideIcon;
  right?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Başlıklı kart kutusu. */
export function Panel({ title, icon, right, className, children }: Props) {
  return (
    <View className={cn('overflow-hidden rounded-2xl border border-border bg-card', className)}>
      {title ? (
        <View className="flex-row items-center gap-3 px-4 pt-4">
          {icon ? <Icon as={icon} className="size-5 text-primary" /> : null}
          <Text className="flex-1 text-[15px] font-bold uppercase tracking-wide">{title}</Text>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}
