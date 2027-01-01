import { Text, View } from 'react-native';
import { colors } from '@/theme/colors';

type Props = { label: string; value: string; bold?: boolean };

export default function DetailRow({ label, value, bold }: Props) {
  const weight = bold ? 'bold' : 'normal';
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ flex: 1, fontSize: 14, fontWeight: weight, color: colors.textSecondary }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: weight, color: colors.text }}>{value}</Text>
    </View>
  );
}