<script setup lang="ts">
/** Strichsymbole im Stil des Logos: runde Enden, 24er-Raster, Farbe vom Text */
export type IconName =
  | 'home'
  | 'groups'
  | 'user'
  | 'search'
  | 'play'
  | 'star'
  | 'clock'
  | 'back'
  | 'plus'
  | 'copy'
  | 'check'
  | 'close'
  | 'trash'
  | 'logout'
  | 'eye'
  | 'eye-off'
  | 'sparkle'
  | 'heart'
  | 'ticket'
  | 'film'
  | 'devices'
  | 'compass'
  | 'bookmark'
  | 'share'
  | 'shield'
  | 'settings'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'edit'
  | 'chevron-down'
  | 'chart'
  | 'trophy'
  | 'upload'
  | 'camera'
  | 'calendar'
  | 'swap'
  | 'qr'
  | 'repeat'
  | 'dice'
  | 'reset'
  | 'globe'
  | 'lock'
  | 'layer-background'
  | 'layer-aura'
  | 'layer-hair-back'
  | 'layer-body'
  | 'layer-eyes'
  | 'layer-eyebrows'
  | 'layer-nose'
  | 'layer-mouth'
  | 'layer-hair'
  | 'layer-outfit'
  | 'layer-shoes'
  | 'layer-hand-item'
  | 'layer-glasses'
  | 'layer-headwear'
  | 'layer-pet'
  | 'layer-frame'
  | 'layer-status'
  | 'hanger'

const props = withDefaults(defineProps<{ name: IconName; size?: number }>(), { size: 22 })

const PATHS: Record<IconName, string[]> = {
  home: ['M3 11.5 12 4l9 7.5', 'M5.5 9.5V20h13V9.5', 'M10 20v-5.5h4V20'],
  groups: [
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
    'M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5',
    'M16 4.3a3.5 3.5 0 0 1 0 6.4',
    'M18 14.8c2 .7 3.2 2.5 3.5 5.2',
  ],
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.5 20.5c.8-4 3.7-6.5 7.5-6.5s6.7 2.5 7.5 6.5'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z', 'm20 20-4-4'],
  play: ['M8 5.5v13l10.5-6.5L8 5.5Z'],
  star: ['m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8L12 3.8Z'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7.5V12l3 2'],
  back: ['M15 5 8 12l7 7'],
  plus: ['M12 5v14', 'M5 12h14'],
  copy: ['M9 9h10v11H9z', 'M5 15V4h10'],
  check: ['m5 12.5 4.5 4.5L19 7.5'],
  globe: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
    'M3.5 9h17',
    'M3.5 15h17',
    'M12 3c2.4 2.5 3.5 5.5 3.5 9s-1.1 6.5-3.5 9c-2.4-2.5-3.5-5.5-3.5-9S9.6 5.5 12 3Z',
  ],
  lock: ['M6 11h12v9.5H6Z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  dice: [
    'M7 3.5h10A3.5 3.5 0 0 1 20.5 7v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5Z',
    'M8.5 8.5h.01',
    'M15.5 8.5h.01',
    'M12 12h.01',
    'M8.5 15.5h.01',
    'M15.5 15.5h.01',
  ],
  'layer-background': ['M3.5 5h17v14h-17z', 'm3.5 16 5-5 4 4 3-3 4.5 4.5', 'M15.5 9h.01'],
  'layer-aura': [
    'M5 6.5C5 5.1 8.1 4 12 4s7 1.1 7 2.5S15.9 9 12 9 5 7.9 5 6.5Z',
    'M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Z',
  ],
  'layer-hair-back': ['M6.5 20.5V10a5.5 5.5 0 0 1 11 0v10.5', 'M9.5 20.5V16', 'M14.5 20.5V16'],
  'layer-body': [
    'M12 8a2.75 2.75 0 1 0 0-5.5A2.75 2.75 0 0 0 12 8Z',
    'M6.5 14.5a5.5 5.5 0 0 1 11 0v1h-2v5h-7v-5h-2Z',
  ],
  'layer-eyes': [
    'M5 11a3 4 0 1 0 6 0 3 4 0 1 0-6 0Z',
    'M13 11a3 4 0 1 0 6 0 3 4 0 1 0-6 0Z',
    'M8.5 12h.01',
    'M16.5 12h.01',
  ],
  'layer-eyebrows': [
    'M3.5 11c1.6-2 4.6-2.6 7-1.2',
    'M20.5 11c-1.6-2-4.6-2.6-7-1.2',
    'M7 15h.01',
    'M17 15h.01',
  ],
  'layer-nose': ['M13 4c-.4 4-1.9 8-4 11.5 1.2 1.8 3.6 2.3 6 1.2'],
  'layer-mouth': ['M4.5 10c2.5 5 12.5 5 15 0', 'M4.5 10c4.5 1.2 10.5 1.2 15 0'],
  'layer-hair': [
    'M5.5 13a6.5 6.5 0 0 1 13 0',
    'M5.5 13c2.2-.8 3.6-2.6 4.2-4.8 1.2 2.2 4 3.8 8.8 4.8',
    'M6.5 13v3a5.5 5.5 0 0 0 11 0v-3',
  ],
  'layer-outfit': [
    'M8.5 3.5 4 6l-1.5 4.5 3 1L7 10v10.5h10V10l1.5 1.5 3-1L20 6l-4.5-2.5a3.5 3.5 0 0 1-7 0Z',
  ],
  'layer-shoes': [
    'M3 17.5v-8h4.5L9 12l6.5 2c3.5.8 5.5 1.8 5.5 3.5v1H3Z',
    'M10 12.5l-1 1.6',
    'M12.6 13.3l-1 1.6',
    'M3 16h18',
  ],
  'layer-hand-item': [
    'M6 9.5h12l-1.5 11h-9Z',
    'M10 9.5l.5 11',
    'M14 9.5l-.5 11',
    'M7 9.5a2 2 0 0 1 2-3 2.5 2.5 0 0 1 4.5-1 2.5 2.5 0 0 1 4 1.5 2 2 0 0 1-.5 2.5',
  ],
  'layer-glasses': [
    'M6.5 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
    'M17.5 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
    'M10 12a2.5 2.5 0 0 1 4 0',
  ],
  'layer-headwear': ['M5 15a7 7 0 0 1 14 0Z', 'M19 15h2.5c0 1.4-1.6 2.5-4 2.5H5V15', 'M12 8V6.5'],
  'layer-pet': [
    'M12 20.5c-3 0-5-1.6-5-3.6 0-2.2 2.2-4.4 5-4.4s5 2.2 5 4.4c0 2-2 3.6-5 3.6Z',
    'M4.5 11.5a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Z',
    'M8 6.5a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Z',
    'M13 6.5a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Z',
    'M16.5 11.5a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Z',
  ],
  'layer-frame': ['M4 4h16v16H4Z', 'M7.5 7.5h9v9h-9Z'],
  'layer-status': ['M4 5h16v11h-9.5L6 20v-4H4Z', 'M8.5 10.5h.01', 'M12 10.5h.01', 'M15.5 10.5h.01'],
  hanger: [
    'M10 5.5a2 2 0 1 1 3 1.7c-.6.4-1 .9-1 1.6V9',
    'M12 9 3.6 15.2c-.8.6-.4 1.8.6 1.8h15.6c1 0 1.4-1.2.6-1.8L12 9Z',
  ],
  reset: ['M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4 9.5', 'M4 4.5v5h5'],
  repeat: [
    'M4 12a8 8 0 0 1 13.7-5.6L20 8.5',
    'M20 4v4.5h-4.5',
    'M20 12a8 8 0 0 1-13.7 5.6L4 15.5',
    'M4 20v-4.5h4.5',
  ],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  trash: ['M4 7h16', 'M9.5 7V4.5h5V7', 'M6.5 7l1 13h9l1-13', 'M10.5 11v5.5', 'M13.5 11v5.5'],
  logout: ['M14 4h5v16h-5', 'M10 8l-4 4 4 4', 'M6 12h10'],
  eye: [
    'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z',
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  ],
  'eye-off': [
    'M3 3l18 18',
    'M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8',
    'M6.6 6.7A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1',
    'M9.9 9.9a3 3 0 0 0 4.2 4.2',
  ],
  heart: [
    'M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z',
  ],
  sparkle: ['M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z'],
  ticket: [
    'M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 1 0-4V6H3v2Z',
    'M15 6v12',
  ],
  devices: ['M4 15V6h12v3', 'M2.5 18h11', 'M15 10h6v10h-6z', 'M17.5 17.5h1'],
  compass: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'm15.5 8.5-2 5-5 2 2-5 5-2Z'],
  bookmark: ['M6.5 4h11v16.5L12 16.5l-5.5 4V4Z'],
  share: ['M12 15V3.5', 'M8 7.5l4-4 4 4', 'M5 12v8h14v-8'],
  shield: ['M12 3.5 19 6v5.5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-2.5Z', 'm9 12 2 2 4-4'],
  settings: [
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  ],
  sun: [
    'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    'M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  ],
  moon: ['M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z'],
  monitor: ['M3.5 5h17v11h-17z', 'M9 20h6', 'M12 16v4'],
  edit: ['M4 20h4L19 9l-4-4L4 16v4Z', 'm13.5 6.5 4 4'],
  'chevron-down': ['m6 9 6 6 6-6'],
  chart: ['M4 20h16', 'M7 16v-5', 'M12 16V6', 'M17 16v-8'],
  trophy: [
    'M8 4h8v5a4 4 0 0 1-8 0V4Z',
    'M8 6H5a3 3 0 0 0 3 4',
    'M16 6h3a3 3 0 0 1-3 4',
    'M12 13v4',
    'M8.5 20h7',
  ],
  upload: ['M12 15V4', 'm7.5 8.5 4.5-4.5 4.5 4.5', 'M4.5 15v4.5h15V15'],
  camera: ['M3.5 8h4l1.5-2.5h6L16.5 8h4v11h-17z', 'M12 16.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  calendar: ['M4 6h16v14H4z', 'M4 10h16', 'M8.5 3.5V7', 'M15.5 3.5V7'],
  swap: ['M7 4 3.5 7.5 7 11', 'M3.5 7.5h13', 'M17 13l3.5 3.5L17 20', 'M20.5 16.5h-13'],
  qr: [
    'M4 4h6v6H4z',
    'M14 4h6v6h-6z',
    'M4 14h6v6H4z',
    'M14 14h2v2h-2z',
    'M18 18h2v2h-2z',
    'M14 18h2',
  ],
  film: ['M4 4h16v16H4z', 'M8 4v16', 'M16 4v16', 'M4 9h4', 'M4 15h4', 'M16 9h4', 'M16 15h4'],
}
</script>

<template>
  <svg
    class="app-icon"
    :width="props.size"
    :height="props.size"
    :style="{ '--app-icon-size': props.size }"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path v-for="(path, index) in PATHS[props.name]" :key="index" :d="path" />
  </svg>
</template>

<style scoped>
/* Die Größe steht in Bildpunkten bei 16 px Grundgröße und wächst mit der fluiden Grundgröße (siehe main.css) */
.app-icon {
  flex-shrink: 0;
  inline-size: calc(var(--app-icon-size) * 0.0625rem);
  block-size: calc(var(--app-icon-size) * 0.0625rem);
}
</style>
