import { useCallback, useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import { getSettings, setFuelEfficiency } from '@/db/settings';
import BackupSection from '@/components/BackupSection';

export default function Settings() {
  const db = useSQLiteContext();
  const [efficiency, setEfficiency] = useState('');
  const [rate, setRate] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      getSettings(db).then((s) => {
        setRate(s.commission_rate);
        setEfficiency(s.fuel_efficiency_km_per_l ? String(s.fuel_efficiency_km_per_l) : '');
      });
    }, [db])
  );

  async function handleSave() {
    const value = Number(efficiency);
    if (efficiency.trim() === '' || !Number.isFinite(value) || value <= 0) {
      setMessage('');
      setError('Enter the truck fuel efficiency in km per liter, such as 8.5.');
      return;
    }
    await setFuelEfficiency(db, value);
    setError('');
    setMessage('Saved. This applies to working days started from now on.');
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 16, backgroundColor: 'white' }}>
      <Text style={{ fontSize: 18 }}>Lalamove commission: {Math.round(rate * 100)}% of the posted payment</Text>
      <Text style={{ fontSize: 18 }}>Vehicle fuel efficiency (km per liter)</Text>
      <TextInput
        value={efficiency}
        onChangeText={setEfficiency}
        keyboardType="decimal-pad"
        placeholder="e.g. 8.5"
        style={{ borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 12, fontSize: 20 }}
      />
      {error !== '' && <Text style={{ color: '#dc2626', fontSize: 16 }}>{error}</Text>}
      {message !== '' && <Text style={{ color: '#15803d', fontSize: 16 }}>{message}</Text>}
      <AppButton label="Save" onPress={handleSave} />
      <BackupSection />
    </View>
  );
}