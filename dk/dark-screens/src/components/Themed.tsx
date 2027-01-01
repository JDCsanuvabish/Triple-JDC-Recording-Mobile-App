import { Text as RNText, TextInput as RNTextInput, TextInputProps, TextProps } from 'react-native';
import { colors } from '@/theme/colors';

// Same as React Native's Text and TextInput, with dark theme colors.
export function Text({ style, ...props }: TextProps) {
  return <RNText {...props} style={[{ color: colors.text }, style]} />;
}

export function TextInput({ style, ...props }: TextInputProps) {
  return (
    <RNTextInput
      placeholderTextColor={colors.textSecondary}
      {...props}
      style={[style, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]}
    />
  );
}
