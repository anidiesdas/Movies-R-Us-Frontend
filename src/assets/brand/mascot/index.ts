import action from './action.webp'
import amazed from './amazed.webp'
import cheering from './cheering.webp'
import clapperboard from './clapperboard.webp'
import crying from './crying.webp'
import grumpy from './grumpy.webp'
import halloween from './halloween.webp'
import hello from './hello.webp'
import hero from './hero.webp'
import inLove from './in-love.webp'
import laughing from './laughing.webp'
import panicked from './panicked.webp'
import popcorn from './popcorn.webp'
import redCarpet from './red-carpet.webp'
import sciFi from './sci-fi.webp'
import sleepy from './sleepy.webp'
import snacks from './snacks.webp'
import spooked from './spooked.webp'
import thinking from './thinking.webp'

/** Alle Posen der Fledermaus; wofür welche steht, zeigt docs/designkonzept.md */
export const MASCOTS = {
  action,
  amazed,
  cheering,
  clapperboard,
  crying,
  grumpy,
  halloween,
  hello,
  hero,
  'in-love': inLove,
  laughing,
  panicked,
  popcorn,
  'red-carpet': redCarpet,
  'sci-fi': sciFi,
  sleepy,
  snacks,
  spooked,
  thinking,
}

export type MascotPose = keyof typeof MASCOTS
