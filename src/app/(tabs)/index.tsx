import { useCallback, useState } from 'react';
import { View, Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import { getOpenDay } from '@/db/workingDays';
import { WorkingDay } from '@/types';
import { formatPeso } from '@/logic/money';

export default function Dashboard() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [day, setDay] = useState<WorkingDay | null>(null);

  useFocusEffect(
    useCallback(() => {
      getOpenDay(db).then(setDay);
    }, [db])
  );

  return (
    <View style={{ flex: 1, padding: 24, gap: 16, backgroundColor: 'white' }}>
      <Text style={{ fontSize: 22, fontWeight: 'bold' }}>
        {day ? 'Working day open' : 'No working day open'}
      </Text>
      {day && (
        <>
          <Text style={{ fontSize: 18 }}>Date: {day.work_date}</Text>
          <Text style={{ fontSize: 18 }}>Starting odometer: {day.start_odometer} km</Text>
          {day.fuel_price_per_liter != null && (
            <Text style={{ fontSize: 18 }}>Gasoline price: {formatPeso(day.fuel_price_per_liter)}/L</Text>
          )}
        </>
      )}
      {!day && <AppButton label="Start Working Day" onPress={() => router.push('/start-day')} />}
      {day && <AppButton label="Daily Settlement" onPress={() => router.push('/settlement')} />}
        <AppButton label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}