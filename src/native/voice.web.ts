import type { Playing, Voice } from './voice';

/** One player for the whole app. An iPhone lets a page go on by itself only with the player that was tapped. */
export function openVoice(tell: (playing: Playing) => void, step?: (by: 1 | -1) => void): Voice {
  const sound = new Audio();
  sound.preload = 'auto';
  // GitHub sends the recordings without saying that they are sound. Safari plays them only when the page says it.
  const source = document.createElement('source');
  source.type = 'audio/mp4';
  sound.append(source);
  let from = 0;
  let speed = 1;
  let closed = false;
  let broken = false;
  const say = (more: Partial<Playing> = {}) => {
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
  // A recording that can't be reached is told to its source, one that breaks off later to the player.
  sound.onerror = source.onerror = () => {
    broken = true;
    say({ failed: true, playing: false });
  };
  // The browser itself reports the time only four times a second.
  const clock = setInterval(() => { if (!sound.paused && !sound.seeking) say(); }, 100);
  const play = () => void sound.play().catch((e: Error) => { if (e.name !== 'AbortError') say({ failed: e.name !== 'NotAllowedError', playing: false }); });
  const lock = 'mediaSession' in navigator ? navigator.mediaSession : null;
  return {
    start: (uri, at, rate, title, artist) => {
      from = at;
      speed = rate;
      if (source.src !== uri || broken) {
        source.src = uri;
        broken = false;
        sound.load();
      } else sound.currentTime = at;
      sound.playbackRate = rate;
      play();
      if (lock) {
        lock.metadata = new MediaMetadata({ title, artist, album: 'Taqwa' });
        lock.setActionHandler('play', play);
        lock.setActionHandler('pause', () => sound.pause());
        // The keys of a keyboard or of headphones.
        lock.setActionHandler('previoustrack', () => step?.(-1));
        lock.setActionHandler('nexttrack', () => step?.(1));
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
      source.remove();
      sound.load();
      if (lock) lock.metadata = null;
    },
  };
}
