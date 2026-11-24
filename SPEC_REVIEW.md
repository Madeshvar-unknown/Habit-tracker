## Spec

### (a) Missing / partial requirements

- **Ticket 4**: Completion rate not rendered. Spec: "display completion rate ("N of M days · XX%") below the grid" (§6). The `completionRate()` function in `lib/habits.ts` computes correctly but is never called from the UI; `HabitTracker` shows only `{doneToday} of {habits.length} done today`, not the per-habit rate string.

- **Ticket 6**: No ConfirmDialog for deletion. Spec: "Delete habit permanently with user confirmation via ConfirmDialog" (§7, §9). The delete button calls `deleteHabit(habit.id)` instantly with no confirmation dialog. The required message "Delete 'Meditate'? Its check-in history will be permanently removed. This can't be undone." and Cancel-as-default focus are absent.

- **Ticket 7**: Corruption banner never appears. Spec: "show dismissible banner at top of the page" (§9 acceptance). The backup mechanism works (`backupCorruptRaw`), but `corruptionDetected` flag is **never set to `true`** — `loadOnce()` and `commit()` always set it to `false`. The banner condition `corruptionDetected && !isCorruptionDismissed()` is never satisfied.

- **Ticket 9**: `null` → `—` not handled. Spec: "display `null` as `—`" (§6 acceptance). `completionRate()` returns `null` when `createdAt > today`, but no UI code maps this to `—`.

### (b) Scope creep (behaviour not asked for)

- **Ticket 4**: `completionRate()` is a new functional implementation beyond the previous codebase, but since the rate is not rendered it is effectively non-functional add-on behaviour.
- **Ticket 5**: `HabitFormDialog` supports both create and edit modes; create mode is additional scope but consistent with the dialog's purpose.
- **Ticket 8**: Both `HabitTracker.tsx` and `useHabits.ts` define `handleStorageEvent` for cross-tab rehydration; only the `HabitTracker` listener is registered via `window.addEventListener`. The `useHabits.ts` version is defined but never hooked up — redundant but not contradictory.
- **Ticket 9**: `use-mounted.ts` deleted and replaced by a `hydrated` guard pattern — a refactor, not scope creep.

### (c) Implemented but wrong

- **Ticket 7**: `corruptionDetected` flag logic is broken. Spec: "On load, if JSON parse fails or version mismatch, raw value backed up with timestamp; valid habits extracted and displayed; banner appears with 'Dismiss' button" (§9 acceptance). The backup code runs, but the flag is never set to `true`, so the banner **never appears** — the core acceptance criterion fails.

- **Ticket 4**: `completionRate()` implementation is correct per spec (eligible = `d >= created`, today in denominator, cap at 30, string output, null→—), but it is **completely unconnected** to the component layer. No component imports or displays it.

- **Ticket 6**: Delete works functionally (removes from storage, cross-tab sync, empty state) but **lacks the required ConfirmDialog**. Spec: "user confirms via a ConfirmDialog" (§7, §9 acceptance).

- **Ticket 9**: Heatmap "done" vs "missed" cells rely on color alone (`bg-habit-${color}` vs `bg-white`). Spec: "color-only state not relied upon (icon + text for checked)" (§7 acceptance). Aria labels exist for screen readers, but sighted users see only color difference.

- **Ticket 5**: Description `maxLength={200}` is present but no inline character counter or visual feedback — user may not know when they approach the limit.