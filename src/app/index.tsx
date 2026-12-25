import { StyleSheet, Text, View } from 'react-native';
import { Logo } from '../components/Logo';

export default function Home() {
  return (
    <View style={styles.page}>
      <Logo size={120} body="#FAF8F0" light="#D6B56D" />
      <Text style={styles.name}>Hidayah</Text>
      <Text style={styles.line}>The first version is being built here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#064E3B', gap: 12 },
  name: { color: '#FAF8F0', fontSize: 34, fontWeight: '700', marginTop: 12 },
  line: { color: '#A7C4AE', fontSize: 16 },
});
