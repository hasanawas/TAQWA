/** A long text that comes with the app. Read it with `readFile` from src/native/file. */
declare module '*.txt' {
  const file: number;
  export default file;
}
declare module '*.page' {
  const file: number;
  export default file;
}
