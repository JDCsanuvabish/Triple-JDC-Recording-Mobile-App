import { useState } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/Themed';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import AppButton from '@/components/AppButton';
import ConfirmButton from '@/components/ConfirmButton';
import { createBackup, restoreBackup } from '@/db/backup';
import { todayLocal } from '@/logic/dates';

export default function BackupSection() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [message, setMessage] = useState('');

  async function handleBackup() {
    try {
      const file = new File(Paths.cache, `trucking-backup-${todayLocal()}.json`);
      file.create({ overwrite: true });
      file.write(await createBackup(db));
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your backup' });
      setMessage('Check that the file was saved somewhere outside this phone.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not create the backup.');
    }
  }

  async function handleRestore() {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (picked.canceled) return;
      await restoreBackup(db, await new File(picked.assets[0].uri).text());
      // Leave Settings so no screen keeps showing the old values.
      router.replace('/(tabs)');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not restore the backup.');
    }
  }

  return (
    <View style={{ gap: 12, marginTop: 24 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Backup and restore</Text>
      <AppButton label="Back up my records" onPress={handleBackup} />
      <ConfirmButton
        label="Restore from a backup"
        yesLabel="Yes, restore"
        confirmText="Restoring replaces ALL records on this phone with the ones in the backup file."
        onConfirm={handleRestore}
      />
      {message !== '' && <Text style={{ fontSize: 16 }}>{message}</Text>}
    </View>
  );
}
