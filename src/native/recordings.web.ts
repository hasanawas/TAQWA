/** A browser plays a page while it comes, and keeps nothing that the person would have to look after. */
export const recordingAt = (url: string, _name: string): string | Promise<string> => url;
export const keptRecordings = (): { pages: number; bytes: number } | null => null;
export function dropRecordings() {}
