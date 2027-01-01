import { useEffect, useState } from 'react';
import { ScrollView, Pressable, View } from 'react-native';
import { Text, TextInput } from '@/components/Themed';
import { colors } from '@/theme/colors';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import { addExpense, getExpenseById, updateExpense } from '@/db/expenses';
import { pesosToCentavos } from '@/logic/money';
import { EXPENSE_CATEGORIES, GAS_RECEIPT_CATEGORY } from '@/logic/categories';

const inputStyle = {
  borderWidth: 1,
  borderColor: '#9ca3af',
  borderRadius: 8,
  padding: 12,
  fontSize: 18,
};

export default function AddExpense() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const isEditing = editId !== undefined;

  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;
    getExpenseById(db, Number(editId)).then((e) => {
      if (!e) return;
      setCategory(e.category);
      setAmount((e.amount / 100).toFixed(2));
      setDescription(e.description ?? '');
    });
  }, [db, editId, isEditing]);

  async function handleSave() {
    const centavos = pesosToCentavos(amount);
    if (centavos === null || centavos <= 0) {
      setError('Enter an amount such as 150 or 150.50.');
      return;
    }
    try {
      if (isEditing) {
        await updateExpense(db, Number(editId), category, centavos, description.trim() || null);
      } else {
        await addExpense(db, category, centavos, description.trim() || null);
      }
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the expense.');
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 24, gap: 12 }}
      keyboardShouldPersistTaps="handled"
    >
      {isEditing && <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Editing expense #{editId}</Text>}

      <Text style={{ fontSize: 18 }}>Category</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {EXPENSE_CATEGORIES.map((c) => (
          <Pressable
            key={c}
            onPress={() => setCategory(c)}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: 20,
              backgroundColor: category === c ? '#1d4ed8' : colors.border,
            }}
          >
            <Text style={{ color: category === c ? colors.white : colors.text, fontSize: 16 }}>{c}</Text>
          </Pressable>
        ))}
      </View>

      {category === GAS_RECEIPT_CATEGORY && (
        <Text style={{ fontSize: 14, color: colors.warning }}>
          Gas receipts are for your records only. They are not deducted from earnings.
        </Text>
      )}
      <Text style={{ fontSize: 14, color: colors.textSecondary }}>
        Tolls and fees that belong to a booking go on that booking, not here.
      </Text>

      <Text style={{ fontSize: 18 }}>Amount (₱)</Text>
      <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" style={inputStyle} />

      <Text style={{ fontSize: 18 }}>Description (optional)</Text>
      <TextInput value={description} onChangeText={setDescription} style={inputStyle} />

      {error !== '' && <Text style={{ color: colors.danger, fontSize: 16 }}>{error}</Text>}
      <AppButton label={isEditing ? 'Save Changes' : 'Save Expense'} onPress={handleSave} />
    </ScrollView>
  );
}