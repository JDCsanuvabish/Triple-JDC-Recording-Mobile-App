import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput } from '@/components/Themed';
import { colors } from '@/theme/colors';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import { startWorkingDay } from '@/db/workingDays';
import { pesosToCentavos } from '@/logic/money';

const inputStyle = {
  borderWidth: 1,
  borderColor: '#9ca3af',
  borderRadius: 8,
  padding: 12,
  fontSize: 20,
};

export default function StartDay() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [odometer, setOdometer] = useState('');
  const [fuelPrice, setFuelPrice] = useState('');
  const [error, setError] = useState('');

  async function handleStart() {
    const odo = Number(odometer.replace(/,/g, ''));
    const price = fuelPrice.trim() === '' ? null : pesosToCentavos(fuelPrice);

    if (odometer.trim() === '' || !Number.isFinite(odo) || odo < 0) {
      setError('Enter the starting odometer as a number, such as 125430.');
      return;
    }
    if (fuelPrice.trim() !== '' && (price === null || price <= 0)) {
      setError('Enter a price such as 65.50, or leave it blank for now.');
      return;
    }
    try {
      await startWorkingDay(db, odo, price);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the day.');
    }
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 16, backgroundColor: colors.background }}>
      <Text style={{ fontSize: 18 }}>Starting odometer (km)</Text>
      <TextInput
        value={odometer}
        onChangeText={setOdometer}
        keyboardType="numeric"
        placeholder="e.g. 125430"
        style={inputStyle}
      />
      <Text style={{ fontSize: 18 }}>Gasoline price (₱ per liter, optional)</Text>
      <TextInput
        value={fuelPrice}
        onChangeText={setFuelPrice}
        keyboardType="decimal-pad"
        placeholder="e.g. 65.50"
        style={inputStyle}
      />
      {error !== '' && <Text style={{ color: colors.danger, fontSize: 16 }}>{error}</Text>}
      <AppButton label="Start Working Day" onPress={handleStart} />
    </View>
  );
}