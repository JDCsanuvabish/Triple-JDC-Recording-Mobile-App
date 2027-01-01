import { Pressable, Text } from 'react-native';
import { colors } from '@/theme/colors';

type Props = { label: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'secondary' };

export default function AppButton({ label, onPress, disabled = false, variant = 'primary' }: Props) {
  const secondary = variant === 'secondary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        minHeight: 52,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: secondary ? colors.border : 'transparent',
        backgroundColor: disabled ? '#64748B' : secondary ? colors.surface : '#2563EB',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text style={{ color: colors.white, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}