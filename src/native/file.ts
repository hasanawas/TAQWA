import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

/** Reads one of the long texts that come with the app. */
export async function readFile<T>(file: number): Promise<T> {
  const { localUri } = await Asset.fromModule(file).downloadAsync(); // out of the app's package, not from the internet
  return JSON.parse(await new File(localUri!).text());
}

export async function readBytes(file: number): Promise<Uint8Array> {
  const { localUri } = await Asset.fromModule(file).downloadAsync();
  return new File(localUri!).bytes();
}
