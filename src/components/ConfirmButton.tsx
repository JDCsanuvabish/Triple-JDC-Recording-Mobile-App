import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';

type Props = { label: string; confirmText: string; onConfirm: () => void; yesLabel?: string };
export default function ConfirmButton({ label, confirmText, onConfirm, yesLabel = 'Yes, delete' }: Props) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <Pressable onPress={() => setAsking(true)} style={{ paddingVertical: 8 }}>
        <Text style={{ color: '#dc2626', fontSize: 16 }}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <View style={{ gap: 8, padding: 12, borderRadius: 8, backgroundColor: '#fef2f2' }}>
      <Text style={{ fontSize: 16 }}>{confirmText}</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable
          onPress={() => setAsking(false)}
          style={{ flex: 1, padding: 10, borderRadius: 8, alignItems: 'center', backgroundColor: '#e5e7eb' }}
        >
          <Text style={{ fontSize: 16 }}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setAsking(false);
            onConfirm();
          }}
          style={{ flex: 1, padding: 10, borderRadius: 8, alignItems: 'center', backgroundColor: '#dc2626' }}
        >
          <Text style={{ fontSize: 16, color: 'white' }}>Yes, delete</Text>
        </Pressable>
      </View>
    </View>
  );
}