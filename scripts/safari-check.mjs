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
  await call('POST', `${s}/url`, { url: 'https://hasanawas.github.io/TAQWA/quran' });
  await run(`localStorage.setItem('taqwa.v1', JSON.stringify({v:1,welcomed:true,language:'en',hadith:{opening:'off'},quran:{printed:true},place:{name:'Colombo',country:'LK',lat:6.927,lon:79.861,tz:'Asia/Colombo'}}))`);
  await call('POST', `${s}/url`, { url: 'https://hasanawas.github.io/TAQWA/quran' });
  await wait(3000);
  await run('const A=window.Audio;window.Audio=function(){const a=new A();window.__a=a;return a}');
  await click('Listen and follow');
  await wait(1500);
  await click('Begin where I read');
  for (let i = 0; i < 5; i++) {
    await wait(3000);
    console.log('APP', JSON.stringify(await run('const a=window.__a;return a?[a.src,a.currentTime,a.duration,a.paused,a.readyState,a.error&&[a.error.code,a.error.message]]:null')));
  }
  await run(`const s=document.createElement('audio');s.preload='auto';const c=document.createElement('source');c.type='audio/mp4';c.src='https://github.com/hasanawas/TAQWA/releases/download/quran-muaiqly/002.m4a';c.onerror=()=>{window.__e='source error'};s.append(c);document.body.append(s);s.load();window.__b=s`);
  await wait(5000);
  console.log('TYPED', JSON.stringify(await run('return [__b.duration,__b.readyState,window.__e]')));
} finally {
  await call('DELETE', s).catch(() => {});
  driver.kill();
}
