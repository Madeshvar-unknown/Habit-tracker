# Code Review: HEAD vs 41920dc

**Diff**: `git diff 41920dc...HEAD` | **Commits**: 8 commits from "add habit tracker shell with theme tokens" to "add accessibility hardening"

---

## Standards

**Total findings: 6** | **Worst issue**: `Heatmap.tsx` builds Tailwind class by runtime string concatenation (`bg-habit-${color}`), breaching "Never build a class name by concatenation" convention

### Hard documented-standard violation

1. **Class name concatenation in Heatmap.tsx** — `components/Heatmap.tsx` line ~92 uses `className="bg-habit-${color}"`, building a Tailwind class name by runtime string concatenation. The `color` prop is typed as `string` (not constrained to the 8 known `HabitColor` values), so Tailwind's source scanner cannot resolve which `bg-habit-*` utility is intended. This directly breaches the Conventions rule: "Never build a class name by concatenation." (Convention: lines 27-37, README.md "Tailwind class names are resolved by a source scan; habit colours are CSS variables in `app/globals.css` exposed as `bg-habit-*` utilities and listed in `lib/colors.ts`. Never build a class name by concatenation.")

### Weaker standard violation (judgement call)

2. **Template literal class names in HabitFormDialog.tsx** — `components/HabitFormDialog.tsx` color buttons use `className={`... ${COLOR_CLASSES[option].fill} ...`}`, where `COLOR_CLASSES[option].fill` always resolves to a sanctioned `bg-habit-sky` etc. string from `lib/colors.ts`. The template literal *technically* concatenates the class name, but the values are from the closed, designated color set. Whether Tailwind can scan this is debatable — the intent of the standard (preventing arbitrary class name construction) is less clearly violated than in `Heatmap.tsx`, making this a judgement call. The documented standard still applies, but the infraction is weaker.

### No documented-standard violations

3. **Hydration gating** — The `hydrated` flag correctly gates the clock, list, and empty state per the Conventions. No violation.

4. **Day-string comparisons** — `isDone` uses `includes` (plain string comparison), and `addDays` in `lib/dates.ts` uses local-parts arithmetic at noon — both comply with the YYYY-MM-DD / DST-safety standard.

### Baseline Fowler smells (all judgement calls)

5. **Mysterious Name** — `useBubbleAnimation()` in `lib/storage.ts` returns `null` with comment "Simple CSS animation trigger" — name suggests behavior the function doesn't deliver.

6. **Divergent Change** — `lib/useHabits.ts` handles hydration gating, storage rehydration, add/toggle/edit/delete ops, and corruption banner integration.

7. **Speculative Generality** — `useBubbleAnimation()` and the cross-tab `storage` effect (dependency on `habits.length` alone) were added for features in `tickets.md` that may not be fully validated.

8. **Middle Man** — `useBubbleAnimation()` is a no-op function that could be inlined.

**Standards summary**: 1 hard documented-standard violation (Heatmap.tsx class concatenation), 1 weaker violation (HabitFormDialog template literals, judgement call), no hydration or day-comparison breaches. 4 Fowler baseline smells, all judgement calls. The documented Tailwind class-name standard is violated in one location (Heatmap.tsx); the other template-literal case is a judgement call.

---

## Spec

**Total findings: 8** | **Worst issue**: Missing ConfirmDialog for hard delete (Ticket 6) + broken corruption banner (Ticket 7)

### (a) Missing / partial requirements

1. **Ticket 4: Completion rate not rendered** — Spec line: "display completion rate ("N of M days · XX%") below the grid" (§6). The `completionRate()` function in `lib/habits.ts` computes correctly but is never called from the UI; `HabitTracker` shows only `{doneToday} of {habits.length} done today`, not the per-habit rate string.

2. **Ticket 6: No ConfirmDialog for deletion** — Spec line: "Delete habit permanently with user confirmation via ConfirmDialog" (§7, §9). The delete button calls `deleteHabit(habit.id)` instantly with no confirmation dialog. The required message "Delete 'Meditate'? Its check-in history will be permanently removed. This can't be undone." and Cancel-as-default focus are absent.

3. **Ticket 7: Corruption banner never appears** — Spec line: "On load, if JSON parse fails or version mismatch, raw value backed up with timestamp; valid habits extracted and displayed; banner appears with 'Dismiss' button" (§9 acceptance). The backup mechanism works (`backupCorruptRaw`), but `corruptionDetected` flag is **never set to `true`** — `loadOnce()` and `commit()` always set it to `false`. The banner condition `corruptionDetected && !isCorruptionDismissed()` is never satisfied.

4. **Ticket 9: `null` → `—` not handled** — Spec line: "display `null` as `—`" (§6 acceptance). `completionRate()` returns `null` when `createdAt > today`, but no UI code maps this to `—`.

### (b) Scope creep

1. **Ticket 8: Redundant `handleStorageEvent`** — Both `HabitTracker.tsx` and `useHabits.ts` define `handleStorageEvent` for cross-tab rehydration; only the `HabitTracker` listener is registered via `window.addEventListener`. The `useHabits.ts` version is defined but never hooked up — redundant but not contradictory.

2. **Ticket 9: `use-mounted.ts` deleted and replaced** — Replaced by a `hydrated` guard pattern — a refactor, not scope creep.

### (c) Implemented but wrong

1. **Ticket 7: `corruptionDetected` flag logic broken** — Spec line: "On load, if JSON parse fails or version mismatch, raw value backed up with timestamp; valid habits extracted and displayed; banner appears with 'Dismiss' button" (§9 acceptance). The backup code runs, but the flag is never set to `true`, so the banner **never appears** — the core acceptance criterion fails.

2. **Ticket 4: `completionRate()` unconnected to UI** — Implementation is correct per spec (eligible = `d >= created`, today in denominator, cap at 30, string output, null→—), but it is **completely unconnected** to the component layer. No component imports or displays it.

3. **Ticket 6: Delete works functionally but lacks ConfirmDialog** — `deleteHabit` removes from storage, cross-tab sync, empty state — but **lacks the required ConfirmDialog**. Spec line: "user confirms via a ConfirmDialog" (§7, §9 acceptance).

4. **Ticket 9: Heatmap cells rely on color alone** — "done" cells use `bg-habit-${color}`, "missed" cells use `bg-white`. Spec line: "color-only state not relied upon (icon + text for checked)" (§7 acceptance). Aria labels exist for screen readers, but sighted users see only color difference.

**Spec summary**: 4 missing/partial requirements, 1 scope creep (redundant storage listener), 3 implemented-but-wrong items. No scope creep beyond the expected feature extension. Worst issue: Missing ConfirmDialog for hard delete (Ticket 6) + broken corruption banner flag (Ticket 7).

---

## Summary

- **Standards**: 6 findings (1 hard violation, 1 weaker judgement call, 4 Fowler baseline smells); worst: `Heatmap.tsx` `bg-habit-${color}` concatenation breaching "Never build a class name by concatenation"
- **Spec**: 8 findings (4 missing/partial, 1 scope creep, 3 implemented-but-wrong); worst: missing ConfirmDialog for hard delete (Ticket 6) + broken corruption banner flag (Ticket 7)

**Key takeaway**: The code correctly implements the spec's core logic (computation functions, data models, storage format architecture) but has critical gaps in user-visible requirements: the completion rate display, the confirm dialog before permanent deletion, and the corruption banner never appears because the `corruptionDetected` flag is never set to `true`. Standards-wise, the most severe issue is `Heatmap.tsx` building Tailwind class names via runtime string concatenation, which directly violates the repo's documented convention about never concatenating class names. The spec failures are more severe than the standards violations in terms of user-impact, as two core acceptance criteria (ConfirmDialog, corruption banner) are completely non-functional.

---
Report saved to `D:\My-Projects\habit-tracker\CODE_REVIEW.md`.