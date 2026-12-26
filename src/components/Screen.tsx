import * as React from 'react';
import { ScrollView, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Güvenli alanı hesaba katan kaydırmalı sayfa kabuğu. */
export function Screen({ children, contentContainerStyle, ...props }: ScrollViewProps) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 24, gap: 12 }, contentContainerStyle]}
      {...props}>
      {children}
    </ScrollView>
  );
}
