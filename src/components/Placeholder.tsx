import { View, Text } from 'react-native';
import { Link, Href } from 'expo-router';

type Props = { title: string; links?: { label: string; href: Href }[] };

export default function Placeholder({ title, links = [] }: Props) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: 'white' }}>
      <Text style={{ fontSize: 24 }}>{title}</Text>
      {links.map((l) => (
        <Link key={l.label} href={l.href} style={{ fontSize: 18, color: '#1d4ed8' }}>
          {l.label}
        </Link>
      ))}
    </View>
  );
}