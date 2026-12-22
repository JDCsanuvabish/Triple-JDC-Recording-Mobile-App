import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from 'react-native';
import { colors } from '@/theme/colors';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textSecondary,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, height: 58 + insets.bottom, paddingTop: 7, paddingBottom: Math.max(insets.bottom, 6), elevation: 0 },
      tabBarItemStyle: { paddingVertical: 2 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: ({ color }) => <Glyph glyph="⌂" color={color} /> }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: ({ color }) => <Glyph glyph="▤" color={color} /> }} />
      <Tabs.Screen name="expenses" options={{ title: 'Expenses', tabBarIcon: ({ color }) => <Glyph glyph="₱" color={color} /> }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: ({ color }) => <Glyph glyph="◷" color={color} /> }} />
    </Tabs>
  );
}

function Glyph({ glyph, color }: { glyph: string; color: string }) {
  return <Text style={{ color, fontSize: 23, lineHeight: 26, fontWeight: '600' }}>{glyph}</Text>;
}
