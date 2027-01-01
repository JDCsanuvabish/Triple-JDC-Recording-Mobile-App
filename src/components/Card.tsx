import { ReactNode } from 'react';
import { View } from 'react-native';
import { colors } from '@/theme/colors';

export default function Card({ children }: { children: ReactNode }) {
  return (
    <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 }}>
      {children}
    </View>
  );
}