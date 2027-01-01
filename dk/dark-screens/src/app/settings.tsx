import { useCallback, useState } from 'react';
import { ScrollView } from 'react-native';
import { Text, TextInput } from '@/components/Themed';
import { colors } from '@/theme/colors';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import { pesosToCentavos } from '@/logic/money';
import BackupSection from '@/components/BackupSection';
import { getSettings, saveSettings } from '@/db/settings';

export default function Settings() {
  const db = useSQLiteContext();
  const [efficiency, setEfficiency] = useState('');
  const [rate, setRate] = useState('20');
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      getSettings(db).then((s) => {
        setRate(String(Math.round(s.commission_rate * 10000) / 100));
        setPrice(s.fuel_price_per_liter ? (s.fuel_price_per_liter / 100).toFixed(2) : '');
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
    const percent = rate.trim() === '' ? NaN : Number(rate);
    const centavos = price.trim() === '' ? null : pesosToCentavos(price);
    if (price.trim() !== '' && centavos === null) {
      setMessage('');
      setError('Enter the fuel price as an amount such as 60, or leave it blank.');
      return;
    }
    try {
      await saveSettings(db, {
        commission_rate: percent / 100,
        fuel_efficiency_km_per_l: value,
        fuel_price_per_liter: centavos,
      });
    } catch (e) {
      setMessage('');
      setError(e instanceof Error ? e.message : 'Could not save.');
      return;
    }
    setError('');
    setMessage('Saved. Bookings already recorded are not changed.');
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 18 }}>Default Lalamove commission (%)</Text>
      <TextInput value={rate} onChangeText={setRate} keyboardType="decimal-pad" style={{ borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 12, fontSize: 20 }} />
      <Text style={{ fontSize: 18 }}>Default fuel price (₱ per liter)</Text>
      <TextInput value={price} onChangeText={setPrice} keyboardType="decimal-pad" style={{ borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 12, fontSize: 20 }} />
      <Text style={{ fontSize: 18 }}>Vehicle fuel efficiency (km per liter)</Text>
      <TextInput
        value={efficiency}
        onChangeText={setEfficiency}
        keyboardType="decimal-pad"
        placeholder="e.g. 8.5"
        style={{ borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 12, fontSize: 20 }}
      />
      {error !== '' && <Text style={{ color: colors.danger, fontSize: 16 }}>{error}</Text>}
      {message !== '' && <Text style={{ color: colors.success, fontSize: 16 }}>{message}</Text>}
      <AppButton label="Save" onPress={handleSave} />
      <BackupSection />
    </ScrollView>
  );
}