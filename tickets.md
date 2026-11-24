# Habit Tracker Tickets 4–9

## Ticket 4 — 30-day heatmap + completion rate
- **Goal**: Render a 30-cell rolling heatmap per habit, today rightmost; display completion rate ("N of M days · XX%") below the grid.
- **Spec reference**: §5 "30-day window": cells `[addDays(today, -29) … today]`, oldest left. §6 "Completion rate": eligible = dates in window where `d >= created AND d < today`; if today is pending it joins the denominator once checked; denominator caps at 30; display `null` as `—`, else `"13 of 21 days · 62%"`.
- **Acceptance**: Heatmap cells render with habit colour for done days, faint/disabled for `d < created`, outlined empty for today, missed for other past days. Rate respects pending-today grace. Empty habit shows `—`.
- **Key invariants**: All comparisons are string comparisons on `YYYY-MM-DD`; `addDays` is DST-safe at noon; no epoch-ms arithmetic.

## Ticket 5 — Edit habit
- **Goal**: Open an existing habit in the `HabitFormDialog` with pre-filled name, description, and colour; save changes, persist updated habit to `localStorage`; re-render card with new values.
- **Spec reference**: §7 "HabitFormDialog" supports edit mode; fields name (required, 1–60 chars), description (optional, max 200 chars, empty → null), 8 swatch radio/group. §4 schema: `name`, `description`, `color`, `createdAt` day string.
- **Acceptance**: Edit opens with current values; Save updates the habit in storage; card reflects new name/description/colour; duplicate names allowed; validation inline (Save disabled while invalid).

## Ticket 6 — Hard delete with confirm
- **Goal**: Delete a habit permanently; user confirms via a `ConfirmDialog`; habit and all its check-in history removed from `localStorage`; cross-tab sync via `storage` event; after delete, empty state renders if no habits remain.
- **Spec reference**: §7 "ConfirmDialog": "Delete 'Meditate'? Its check-in history will be permanently removed. This can't be undone." Cancel is default focus; destructive Delete removes. §9 "Edge cases": hard delete, no archive/undo.
- **Acceptance**: ConfirmDialog opens on "Delete" button; pressing Delete removes habit from storage and list; Esc or Cancel aborts; cross-tab the other panel updates instantly; empty state appears when last habit deleted.

## Ticket 7 — Corrupt storage backup + banner
- **Goal**: Detect unreadable/envelope-version-mismatch storage; back up raw value to `habit-tracker.v1.corrupt.<ts>`, keep valid habits, show a dismissible banner at top of the page.
- **Spec reference**: §4.4: "`version > 1` treated as unreadable"; §4.5: read path drops invalid habits, salvages completions; §9: "Corruption: back up raw value to `habit-tracker.v1.corrupt.<ts>`, keep valid habits, show dismissible banner; `version > 1` treated as unreadable."
- **Acceptance**: On load, if JSON parse fails or version mismatch, raw value backed up with timestamp; valid habits extracted and displayed; banner appears with "Dismiss" button; after dismiss, banner does not re-appear unless store is again corrupted.

## Ticket 8 — Cross-tab storage rehydrate
- **Goal**: When another tab modifies `habit-tracker.v1`, the current tab receives a `storage` event and rehydrates its in-memory store; last-write-wins semantics; concurrent edits resolved by timestamp/commit order.
- **Spec reference**: §8 "Persist effect: skip while `!hydrated`; skip when serialization is unchanged"; §9 "Cross-tab `storage` rehydrate, last write wins."
- **Acceptance**: Add habit in one tab → immediately visible in open another tab; toggle in one tab → reflected in other; delete in one tab → removed in other; if both tabs save simultaneously, the later `localStorage.setItem` win (last-write-wins). No duplicate habits or lost writes.

## Ticket 9 — Accessibility hardening
- **Goal**: Ensure full keyboard navigation, sufficient touch targets, ARIA labels, focus management, and live region announcements for all interactive elements.
- **Spec reference**: §7 "Touch targets ≥ 44px on the today button; heatmap cells ≥ 24px with ≥ 4px gaps"; heatmap `aria-label` / `title`: `Nov 24 — done`, `Nov 3 — missed`, `Nov 1 — before habit existed`; §7 "Global: `aria-live="polite"` status region announcing "Habit saved", "Habit deleted", "Check-in updated""; focus returns to opener on dialog close.
- **Acceptance**: All buttons have `aria-label`; dialogs use native `<focus trap>` and restore focus on close; heatmap cells are minimum 24px with 4px gap; today button ≥ 44px; live region announces save/delete/check-in updates; Escape closes dialog and restores focus; color-only state not relied upon (icon + text for checked).