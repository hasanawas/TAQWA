import { Asset } from 'expo-asset';

export async function readFile<T>(file: number): Promise<T> {
  const answer = await fetch(Asset.fromModule(file).uri);
  if (!answer.ok) throw new Error(`The text did not load: ${answer.status}`);
  return answer.json();
}
