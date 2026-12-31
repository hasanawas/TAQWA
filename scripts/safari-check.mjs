import { spawn } from 'node:child_process';
const driver = spawn('safaridriver', ['-p', '4500'], { stdio: 'inherit' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const call = async (method, path, body) => {
  const r = await fetch(`http://localhost:4500${path}`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' } });
  const { value } = await r.json();
  if (value?.error) throw new Error(`${path}: ${value.error} ${value.message}`);
  return value;
};
await wait(3000);
const { sessionId, capabilities } = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } });
console.log(capabilities.browserVersion);
const s = `/session/${sessionId}`;
const run = (script, args = []) => call('POST', `${s}/execute/sync`, { script, args });
const click = async (label) => {
  for (let i = 0; i < 20; i++) {
    const all = await call('POST', `${s}/elements`, { using: 'xpath', value: `//*[@role="button" or self::button][contains(@aria-label,"${label}") or contains(.,"${label}")]` });
    if (all.length) return call('POST', `${s}/element/${Object.values(all.at(-1))[0]}/click`, {});
    await wait(500);
  }
  throw new Error(`no ${label}: ${await run('return document.body.innerText.slice(0,500)')}`);
};
try {
  await call('POST', `${s}/url`, { url: 'http://localhost:8100/TAQWA/quran' });
  await run(`localStorage.setItem('taqwa.v1', JSON.stringify({v:1,welcomed:true,language:'en',hadith:{opening:'off'},quran:{printed:true},place:{name:'Colombo',country:'LK',lat:6.927,lon:79.861,tz:'Asia/Colombo'}}))`);
  await call('POST', `${s}/url`, { url: 'http://localhost:8100/TAQWA/quran' });
  await wait(3000);
  await run('const A=window.Audio;window.Audio=function(){const a=new A();window.__a=a;return a}');
  await click('Listen and follow');
  await wait(1500);
  await click('Begin where I read');
  for (let i = 0; i < 5; i++) {
    await wait(3000);
    console.log('APP', JSON.stringify(await run('const a=window.__a;return a?[a.currentSrc,a.currentTime,a.duration,a.paused,a.readyState,a.error&&[a.error.code,a.error.message]]:null')));
  }
  const state = async (x) => console.log('APP', x, JSON.stringify(await run('const a=window.__a;return [a.currentSrc.slice(-26),a.currentTime,a.paused,a.playbackRate,a.error&&a.error.code]')));
  await click('Next ayah'); await wait(1500); await state('next');
  await run('__a.currentTime=__a.duration-2'); await wait(8000); await state('next page');
  await click('Pause'); await wait(700); await state('paused');
  await click('How it is recited'); await wait(1200);
  await run(`[...document.querySelectorAll('[role=radio]')].find(e=>/Ibrahim/.test(e.textContent+e.getAttribute('aria-label'))).click()`); await wait(3500); await state('voice not there yet');
  console.log('APP', await run('return document.body.innerText.match(/[^\\n]*(internet|could not|try again)[^\\n]*/i)?.[0]??document.body.innerText.slice(0,300)'));
} finally {
  await call('DELETE', s).catch(() => {});
  driver.kill();
}
