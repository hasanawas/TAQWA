for (const url of [process.env.RECITER, 'https://qurancomplex.gov.sa/', 'https://qurancomplex.gov.sa/en', 'https://qurancomplex.gov.sa/sitemap.xml', 'https://qurancomplex.gov.sa/en/category/moratal']) {
  try {
    const r = await fetch(url); const h = await r.text();
    console.log('=====', url, r.status, r.url, h.length, /<title>([^<]*)/.exec(h)?.[1]);
    const links = [...new Set([...h.matchAll(/(?:href|src)=["']([^"']+)["']/g)].map((m) => m[1]).filter((x) => !/_next|\.css|favicon/.test(x)))];
    console.log(links.slice(0, 150).join('\n'));
    console.log('FILES', [...new Set([...h.matchAll(/[^"'\s\\<>]*(?:\.zip|\.mp3|\.rar|audio|recit|moratal|download)[^"'\s\\<>]*/gi)].map((m) => m[0]))].slice(0, 80).join('\n'));
    if (/sitemap/.test(url)) console.log([...h.matchAll(/<loc>([^<]*)/g)].map((m) => m[1]).filter((x) => /audio|recit|moratal|quran|tilaw|%D8%AA%D9%84/i.test(x)).slice(0, 100).join('\n'), h.slice(0, 500));
  } catch (e) { console.log('=====', url, String(e), e.cause); }
}
