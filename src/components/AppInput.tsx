import { Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '@/theme/colors';

type Props = TextInputProps & { label: string };

export default function AppInput({ label, ...props }: Props) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, color: colors.textSecondary }}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textSecondary}
        {...props}
        style={{
          minHeight: 52,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 12,
          backgroundColor: colors.surface,
          color: colors.text,
          paddingHorizontal: 16,
          fontSize: 18,
        }}
      />
    </View>
  );
}