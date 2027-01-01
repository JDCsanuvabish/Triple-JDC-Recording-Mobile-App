import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { migrateDb } from '@/db/database';
import { colors } from '@/theme/colors';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="trucking-records.db" onInit={migrateDb}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="start-day" options={{ title: 'Start Working Day' }} />
        <Stack.Screen name="settlement" options={{ title: 'Daily Settlement' }} />
        <Stack.Screen name="add-booking" options={{ title: 'Add Booking' }} />
        <Stack.Screen name="booking/[id]" options={{ title: 'Booking Details' }} />
        <Stack.Screen name="profit-checker" options={{ title: 'Profitability Checker' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="add-expense" options={{ title: 'Add Expense' }} />
      </Stack>
    </SQLiteProvider>
  );
}
