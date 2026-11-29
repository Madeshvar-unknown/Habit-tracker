# Habits

A daily habit tracker built with Next.js, TypeScript, and Tailwind CSS.

## Status

Shipped: habit create/edit/delete, check-ins with streaks, 30-day heatmap with
weekday-aligned header, category assignment with card badge, category + status
filter bar, daily progress bar, export/import backup (v1→v2 migration), and
cross-tab rehydration.

In progress: none.

There is no backend and no account.

## Running

```bash
npm install
npm run dev
```

## Checks

```bash
npm test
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
- Days are local `YYYY-MM-DD` strings and every comparison between them is a
  plain string comparison. `addDays` in `lib/dates.ts` does local-parts
  arithmetic, so a DST change cannot shift a day.
