import { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import ConfirmButton from '@/components/ConfirmButton';
import { getOpenDay } from '@/db/workingDays';
import { deleteExpense, getExpensesForDay, getExpenseTotals } from '@/db/expenses';
import { formatPeso } from '@/logic/money';
import { GAS_RECEIPT_CATEGORY } from '@/logic/categories';
import { Expense, WorkingDay } from '@/types';

export default function Expenses() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [day, setDay] = useState<WorkingDay | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totals, setTotals] = useState({ counted: 0, recordOnly: 0 });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const openDay = await getOpenDay(db);
    setDay(openDay);
    if (openDay) {
      setExpenses(await getExpensesForDay(db, openDay.id));
      setTotals(await getExpenseTotals(db, openDay.id));
    } else {
      setExpenses([]);
      setTotals({ counted: 0, recordOnly: 0 });
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleDelete(id: number) {
    try {
      await deleteExpense(db, id);
      setError('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete the expense.');
    }
  }

  if (!day) {
    return (
      <View style={{ flex: 1, padding: 24, backgroundColor: 'white' }}>
        <Text style={{ fontSize: 18 }}>Start a working day from the Dashboard to add expenses.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 16, backgroundColor: 'white' }}>
      <AppButton label="Add Expense" onPress={() => router.push('/add-expense')} />
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Expenses counted: {formatPeso(totals.counted)}</Text>
        <Text style={{ fontSize: 16, color: '#6b7280' }}>
          Gas receipts (record only): {formatPeso(totals.recordOnly)}
        </Text>
      </View>
      {error !== '' && <Text style={{ color: '#dc2626', fontSize: 16 }}>{error}</Text>}
      <FlatList
        data={expenses}
        keyExtractor={(e) => String(e.id)}
        ListEmptyComponent={<Text style={{ fontSize: 16 }}>No expenses yet today.</Text>}
        renderItem={({ item }) => (
          <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e5e7eb', gap: 4 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold' }}>
              #{item.id} · {item.category} · {formatPeso(item.amount)}
            </Text>
            {item.description ? <Text style={{ fontSize: 16 }}>{item.description}</Text> : null}
            {item.category === GAS_RECEIPT_CATEGORY && (
              <Text style={{ fontSize: 14, color: '#92400e' }}>Not deducted</Text>
            )}
            <View style={{ flexDirection: 'row', gap: 24, alignItems: 'center' }}>
              <Pressable
                onPress={() => router.push({ pathname: '/add-expense', params: { id: item.id } })}
              >
                <Text style={{ color: '#1d4ed8', fontSize: 16 }}>Edit</Text>
              </Pressable>
            </View>
            <ConfirmButton
              label="Delete"
              confirmText={`Delete ${item.category} (${formatPeso(item.amount)})?`}
              onConfirm={() => handleDelete(item.id)}
            />
          </View>
        )}
      />
    </View>
  );
}