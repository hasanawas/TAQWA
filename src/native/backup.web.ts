export async function saveBackup(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const openBackup = () =>
  new Promise<string | null>((done, fail) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) file.text().then(done, fail);
      else done(null);
    };
    input.oncancel = () => done(null);
    input.click();
  });
