# Habits

A daily habit tracker built with Next.js, TypeScript, and Tailwind CSS.

## Status

Work in progress. Habits can be added and persist to `localStorage`; check-ins,
streaks, the 30-day heatmap, editing, and deletion land in the following
tickets. There is no backend and no account.

## Running

```bash
npm install
npm run dev
```

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Conventions

- Client-only data: everything persisted lives in `localStorage`, so anything
  derived from it must render only after hydration. `lib/useHabits.ts` wraps the
  store in `useSyncExternalStore`, whose server snapshot reports
  `hydrated: false`; that flag gates the clock, the list, and the empty state.
- Tailwind class names are resolved by a source scan; habit colours are CSS
  variables in `app/globals.css` exposed as `bg-habit-*` utilities and listed
  in `lib/colors.ts`. Never build a class name by concatenation.
