import tailwindcssForm from '@tailwindcss/forms'
import tailwindcssAnimate from 'tailwindcss-animate'

// Every colour is an Orbit token from src/assets/theme.css. color-mix keeps
// Tailwind's opacity modifiers (bg-accent/10) working on hex and rgba values.
function token(name: string) {
  return `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`
}

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './src/**/*.{ts,tsx,vue}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font)'],
        display: ['var(--display)'],
      },
      colors: {
        ink: {
          DEFAULT: token('ink'),
          2: token('ink-2'),
          3: token('ink-3'),
          4: token('ink-4'),
        },
        line: {
          DEFAULT: token('line'),
          2: token('line-2'),
        },
        pane: {
          DEFAULT: token('pane'),
          2: token('pane-2'),
        },
        rail: token('rail'),
        hover: token('hover'),
        raise: token('raise'),
        menu: token('menu'),
        track: token('track'),
        accent: token('accent'),
        'on-accent': token('on-accent'),
        warn: token('warn'),
        danger: token('danger'),
        ok: token('ok'),
        adapter: token('adapter'),
        battery: token('battery'),
        screen: token('screen'),
        soc: token('soc'),
        fans: token('fans'),
        other: token('other'),
        loss: token('loss'),
      },
      boxShadow: {
        menu: 'var(--menu-shadow)',
      },
      transitionTimingFunction: {
        orbit: 'var(--ease)',
      },
      animation: {
        rise: 'rise 240ms var(--ease) both',
      },
    },
  },
  plugins: [tailwindcssForm, tailwindcssAnimate],
}
