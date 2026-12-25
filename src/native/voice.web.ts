import type { Heard, Voice } from './voice';

/** One player for the whole app. An iPhone lets a page go on by itself only with the player that was tapped. */
export function openVoice(tell: (heard: Heard) => void): Voice {
  const sound = new Audio();
  sound.preload = 'auto';
  let from = 0;
  let speed = 1;
  let closed = false;
  let broken = false;
  const say = (more: Partial<Heard> = {}) => {
    if (closed || (broken && !more.failed)) return;
    const waiting = !sound.paused && sound.readyState < 3 && !sound.ended;
    tell({ at: sound.readyState ? sound.currentTime : from, playing: !sound.paused, waiting, ended: false, failed: false, ...more });
  };
  sound.onloadedmetadata = () => {
    sound.playbackRate = speed;
    if (from) sound.currentTime = from;
  };
  sound.onplay = sound.onpause = sound.onplaying = sound.onwaiting = () => { if (!sound.ended) say(); };
  sound.onended = () => say({ ended: true, playing: false });
  sound.onerror = () => {
    broken = true;
    say({ failed: true, playing: false });
  };
  // The browser itself reports the time only four times a second.
  const clock = setInterval(() => { if (!sound.paused && !sound.seeking) say(); }, 120);
  const play = () => void sound.play().catch((e: Error) => { if (e.name !== 'AbortError') say({ failed: e.name !== 'NotAllowedError', playing: false }); });
  const lock = 'mediaSession' in navigator ? navigator.mediaSession : null;
  return {
    start: (uri, at, rate, title) => {
      from = at;
      speed = rate;
      if (sound.src !== uri || broken) sound.src = uri;
      else sound.currentTime = at;
      broken = false;
      sound.playbackRate = rate;
      play();
      if (lock) {
        lock.metadata = new MediaMetadata({ title, artist: 'Maher Al-Muaiqly', album: 'Taqwa' });
        lock.setActionHandler('play', play);
        lock.setActionHandler('pause', () => sound.pause());
      }
    },
    play,
    pause: () => sound.pause(),
    seek: (at) => { from = at; sound.currentTime = at; },
    speed: (rate) => { speed = rate; sound.playbackRate = rate; },
    close: () => {
      closed = true;
      clearInterval(clock);
      sound.pause();
      sound.removeAttribute('src');
      if (lock) lock.metadata = null;
    },
  };
}
