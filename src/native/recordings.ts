import { Directory, File, Paths } from 'expo-file-system';

const folder = () => new Directory(Paths.document, 'recitation');
const fileOf = (name: string) => new File(folder(), name);
const coming = new Map<string, Promise<string>>();

/** Where a page can be played from: the file on this phone, downloaded the first time. */
export function recordingAt(url: string): string | Promise<string> {
  const name = url.slice(url.lastIndexOf('/') + 1);
  const file = fileOf(name);
  if (file.exists) return file.uri;
  const begun = coming.get(name);
  if (begun) return begun;
  const work = (async () => {
    const part = new File(Paths.cache, `part-${name}`);
    if (part.exists) part.delete(); // left over from a download that was cut off
    await File.downloadFileAsync(url, part);
    if (!folder().exists) folder().create({ intermediates: true });
    await part.move(file);
    return fileOf(name).uri;
  })();
  coming.set(name, work);
  void work.catch(() => {}).then(() => coming.delete(name));
  return work;
}

/** The pages kept on this phone. */
export function keptRecordings(): { pages: number; bytes: number } | null {
  if (!folder().exists) return { pages: 0, bytes: 0 };
  const files = folder().list();
  return { pages: files.length, bytes: files.reduce((sum, f) => sum + (f.size ?? 0), 0) };
}
export function dropRecordings() {
  if (folder().exists) folder().delete();
}
