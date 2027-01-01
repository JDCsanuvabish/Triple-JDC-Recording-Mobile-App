import { View } from 'react-native';
import { Text } from '@/components/Themed';
import { colors } from '@/theme/colors';

type Props = { label: string; value: string; bold?: boolean; muted?: boolean };

export default function SummaryRow({ label, value, bold, muted }: Props) {
  const weight = bold ? 'bold' : 'normal';
  const color = muted ? colors.textSecondary : colors.text;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ fontSize: 16, fontWeight: weight, color, flex: 1 }}>{label}</Text>
      <Text style={{ fontSize: 16, fontWeight: weight, color }}>{value}</Text>
    </View>
  );
}