import { Asset } from 'expo-asset';

export async function readFile<T>(file: number): Promise<T> {
  const answer = await fetch(Asset.fromModule(file).uri);
  if (!answer.ok) throw new Error(`The text did not load: ${answer.status}`);
  return answer.json();
}

export async function readBytes(file: number): Promise<Uint8Array> {
  const answer = await fetch(Asset.fromModule(file).uri);
  if (!answer.ok) throw new Error(`The page did not load: ${answer.status}`);
  return new Uint8Array(await answer.arrayBuffer());
}
