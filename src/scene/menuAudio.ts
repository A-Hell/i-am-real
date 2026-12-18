import { assetUrl } from './assets';

const cueFiles = {
  hum: 'fluorescent-hum.ogg',
  ventilation: 'ventilation.ogg',
  distantStep: 'distant-footsteps.ogg',
  steps: 'officer-footsteps.ogg',
  handle: 'handle-movement.ogg',
  latch: 'latch-click.ogg',
  chair: 'chair-scrape.ogg',
} as const;

type MenuCue = keyof typeof cueFiles;

// Register approved recordings as they land in public/assets/audio/menu/.
const availableRecordings: readonly MenuCue[] = [];

export function createMenuAudio() {
  const players = new Map<MenuCue, HTMLAudioElement>();
  for (const cue of availableRecordings) {
    const player = new Audio();
    player.preload = 'auto';
    player.src = assetUrl(`audio/menu/${cueFiles[cue]}`);
    players.set(cue, player);
  }
  let enabled = false;
  let volume = 0.5;
  let distantTimer: number | undefined;

  function play(cue: MenuCue, loop = false) {
    const player = players.get(cue);
    if (!enabled || volume === 0 || !player) return;
    // A late one-shot would outlive the action it belongs to.
    if (!loop && player.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return;
    if (loop && !player.paused) return;
    player.volume = volume;
    player.loop = loop;
    player.currentTime = 0;
    void player.play().catch(() => {});
  }

  function stop() {
    window.clearTimeout(distantTimer);
    distantTimer = undefined;
    for (const player of players.values()) player.pause();
  }

  function update(sound: boolean, level: number, ambient: boolean) {
    enabled = sound;
    volume = level;
    if (!enabled || volume === 0) {
      stop();
      return;
    }
    for (const player of players.values()) player.volume = volume;
    if (!ambient) return;
    play('hum', true);
    play('ventilation', true);
    if (distantTimer !== undefined || !players.has('distantStep')) return;
    const schedule = () => {
      distantTimer = window.setTimeout(() => {
        play('distantStep');
        schedule();
      }, 21000 + Math.random() * 23000);
    };
    schedule();
  }

  return { play, stop, update };
}

