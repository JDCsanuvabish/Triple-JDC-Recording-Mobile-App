import { ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

type Props = { title: string; summary?: string; children: ReactNode };

export default function Collapsible({ title, summary, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderBottomWidth: 1, borderColor: '#e5e7eb' }}>
      <Pressable onPress={() => setOpen(!open)} style={{ flexDirection: 'row', gap: 12, paddingVertical: 14 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold', flex: 1 }}>{title}</Text>
        {summary !== undefined && <Text style={{ fontSize: 16, color: '#6b7280' }}>{summary}</Text>}
        <Text>{open ? '▲' : '▼'}</Text>
      </Pressable>
      {open && <View style={{ gap: 8, paddingBottom: 14 }}>{children}</View>}
    </View>
  );
}