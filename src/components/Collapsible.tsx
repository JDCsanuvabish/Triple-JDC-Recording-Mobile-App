import { ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors } from '@/theme/colors';

type Props = { title: string; summary?: string; children: ReactNode };

export default function Collapsible({ title, summary, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderBottomWidth: 1, borderColor: colors.border }}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 }}
      >
        <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: colors.text }}>{title}</Text>
        {summary !== undefined && <Text style={{ fontSize: 14, color: colors.textSecondary }}>{summary}</Text>}
        <Text style={{ fontSize: 16, color: colors.textSecondary }}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {open && <View style={{ gap: 8, paddingBottom: 16 }}>{children}</View>}
    </View>
  );
}