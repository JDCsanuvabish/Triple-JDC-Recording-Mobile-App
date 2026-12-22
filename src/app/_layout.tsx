import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { migrateDb } from '@/db/database';
import { colors } from '@/theme/colors';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="trucking-records.db" onInit={migrateDb}>
      <StatusBar style="light" backgroundColor={colors.background} />
      <Stack screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="start-day" options={{ title: 'Start Working Day' }} />
        <Stack.Screen name="settlement" options={{ title: 'Daily Settlement' }} />
        <Stack.Screen name="add-booking" options={{ title: 'Add Booking' }} />
        <Stack.Screen name="booking/[id]" options={{ title: 'Booking Details' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="add-expense" options={{ title: 'Add Expense' }} />
      </Stack>
    </SQLiteProvider>
  );
}
