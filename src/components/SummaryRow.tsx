import { View, Text } from 'react-native';

type Props = { label: string; value: string; bold?: boolean; muted?: boolean };

export default function SummaryRow({ label, value, bold, muted }: Props) {
  const weight = bold ? 'bold' : 'normal';
  const color = muted ? '#6b7280' : 'black';
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ fontSize: 16, fontWeight: weight, color, flex: 1 }}>{label}</Text>
      <Text style={{ fontSize: 16, fontWeight: weight, color }}>{value}</Text>
    </View>
  );
}