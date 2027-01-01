import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Text } from '@/components/Themed';
import { colors } from '@/theme/colors';

type Props = { label: string; confirmText: string; onConfirm: () => void; yesLabel?: string };
export default function ConfirmButton({ label, confirmText, onConfirm, yesLabel = 'Yes, delete' }: Props) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <Pressable onPress={() => setAsking(true)} style={{ paddingVertical: 8 }}>
        <Text style={{ color: colors.danger, fontSize: 16 }}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <View style={{ gap: 8, padding: 12, borderRadius: 8, backgroundColor: '#3B1219' }}>
      <Text style={{ fontSize: 16 }}>{confirmText}</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable
          onPress={() => setAsking(false)}
          style={{ flex: 1, padding: 10, borderRadius: 8, alignItems: 'center', backgroundColor: colors.border }}
        >
          <Text style={{ fontSize: 16 }}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setAsking(false);
            onConfirm();
          }}
          style={{ flex: 1, padding: 10, borderRadius: 8, alignItems: 'center', backgroundColor: colors.danger }}
        >
          <Text style={{ fontSize: 16, color: colors.white }}>{yesLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}