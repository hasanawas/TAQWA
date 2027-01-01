import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/** What a player says while it plays. `at` is in seconds. */
export type Playing = { at: number; playing: boolean; waiting: boolean; ended: boolean; failed: boolean };
export type Voice = {
  /** Plays a file from this second. */
  start: (uri: string, at: number, speed: number, title: string, artist: string) => void;
  play: () => void;
  pause: () => void;
  seek: (at: number) => void;
  speed: (speed: number) => void;
  close: () => void;
};

/** One player for the whole app. It goes on while the phone is locked and can be paused there. */
export function openVoice(tell: (playing: Playing) => void, _step?: (by: 1 | -1) => void): Voice {
  void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix', shouldPlayInBackground: true });
  const player: AudioPlayer = createAudioPlayer(null, { updateInterval: 100 });
  let uri = '';
  let ended = false;
  let going = 0; // while a file is opened, what the player says is still about the one before
  player.addListener('playbackStatusUpdate', (s) => {
    if (going) return;
    ended = s.didJustFinish;
    tell({ at: s.currentTime, playing: s.playing, waiting: s.isBuffering && !s.playing, ended, failed: !!s.error });
  });
  const seek = async (at: number) => {
    going += 1;
    try {
      await player.seekTo(at);
    } finally {
      going -= 1;
    }
  };
  return {
    start: (file, at, speed, title, artist) => {
      const same = file === uri;
      uri = file;
      if (!same) player.replace({ uri: file });
      void seek(at).then(() => {
        if (uri !== file) return;
        player.setPlaybackRate(speed);
        player.play();
        player.setActiveForLockScreen(true, { title, artist, albumTitle: 'Taqwa' });
      });
    },
    play: () => player.play(),
    pause: () => player.pause(),
    seek: (at) => void seek(at),
    speed: (speed) => player.setPlaybackRate(speed),
    close: () => {
      player.setActiveForLockScreen(false);
      player.remove();
    },
  };
}
