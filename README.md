# Habits

A daily habit tracker built with Next.js, TypeScript, and Tailwind CSS.

## Status

Work in progress. This commit is the walking skeleton: page shell, date header,
empty state, theme tokens, light/dark support, and the responsive card grid.
Habits, check-ins, streaks, the 30-day heatmap, and `localStorage` persistence
land in the following tickets; there is no data layer yet.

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
  derived from it must render only after mount (see `lib/use-mounted.ts`).
- Tailwind class names are resolved by a source scan; habit colours are CSS
  variables in `app/globals.css` exposed as `bg-habit-*` utilities and listed
  in `lib/colors.ts`. Never build a class name by concatenation.
