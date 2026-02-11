# Checkpoint 2: "Remember My Place" — Product Breakdown

> **Product Goal:** A user can close the app, come back later, and resume exactly where they left off — with a visual sense of progress.

---

## Code Audit — What Actually Exists

Before breaking down tasks, I reviewed the actual codebase. **This checkpoint is more complete than `checkpoints.md` reflects.** Here's reality:

| Item | `checkpoints.md` Status | Code Reality |
|------|------------------------|--------------|
| Progress saving on EPUB page turn | ✅ Done | ✅ Confirmed — `relocated` event calls `saveProgress()` |
| Resume from saved CFI | ✅ Done | ✅ Confirmed — `rendition.display(savedProgress.location)` |
| Progress bar in reader | ✅ Done | ✅ Confirmed — bottom bar with `reader-progress-fill` |
| Progress on Library BookCard | ❌ Not done | ✅ **Actually implemented** — `progressPercent` + `book-progress-bar` renders in `page.js:269-276` |
| PDF progress save/restore | ❌ Not done | ✅ **Actually implemented** — saves `pdfPage` on render, restores via `savedProgress?.pdfPage` in `loadPdf()` |
| `lastReadAt` timestamp | ❌ Not done | ✅ **Actually implemented** — `saveProgress()` in `storage.js` auto-adds `lastReadAt: Date.now()` |

> [!IMPORTANT]
> **5 out of 6 items are already in code.** The `checkpoints.md` is stale and needs a status update.

---

## User Stories

| # | Story | Priority | Status |
|---|-------|----------|--------|
| US-1 | As a reader, I want to return to a book and continue from where I left off, so that I don't lose my place | 🟢 MVP | ✅ Implemented (EPUB + PDF) |
| US-2 | As a reader, I want to see my reading progress on each book card in the library, so that I know how far along I am at a glance | 🟢 MVP | ✅ Implemented (progress bar renders) |
| US-3 | As a reader, I want the progress bar to show a **percentage label** (e.g., "25%") on the BookCard, not just a thin bar | 🟡 Enhancement | ❌ Not done — bar exists but no text label |
| US-4 | As a reader, I want my progress to be independent per book, so switching between books doesn't lose my place | 🟢 MVP | ✅ Implemented (keyed by `bookId`) |
| US-5 | As a reader, I want to see when I last read each book in the library | 🟡 Enhancement | ✅ Implemented (`formatDate(progress.lastReadAt)` shows "3d ago" etc.) |

---

## Behavioral Tests

**BT-1:** Resume Position (EPUB)
```
GIVEN I am reading an EPUB at chapter 5
WHEN  I close the browser and reopen the app
THEN  the book opens at chapter 5 exactly where I left off
```

**BT-2:** Resume Position (PDF)
```
GIVEN I am reading a PDF at page 10
WHEN  I close the browser and reopen the app
THEN  the PDF opens at page 10
```

**BT-3:** Progress Display on BookCard
```
GIVEN I have read 25% of a book
WHEN  I look at the Library page
THEN  the book card shows a progress bar filled to 25%
```

**BT-4:** Progress Label on BookCard
```
GIVEN I have read 25% of a book
WHEN  I look at the Library page
THEN  the book card shows "25%" as a text label alongside the progress bar
```

**BT-5:** Independent Book Progress
```
GIVEN I have Book A at 50% and Book B at 10%
WHEN  I look at the Library page
THEN  Book A shows 50% and Book B shows 10% independently
```

**BT-6:** Real-time Progress Update in Reader
```
GIVEN I am reading an EPUB
WHEN  I navigate through several pages
THEN  the bottom progress bar and percentage update after each page turn
```

---

## Task Breakdown

| # | Task | Agent | Depends On | Acceptance Criteria | Status |
|---|------|-------|------------|---------------------|--------|
| 1 | **Verify EPUB resume works end-to-end** — Open an EPUB, read to chapter 5, close the tab, reopen, confirm it resumes at chapter 5 | `/junior-engineer` | — | BT-1 | 🔲 Needs verification |
| 2 | **Verify PDF resume works end-to-end** — Open a PDF, navigate to page 10, close the tab, reopen, confirm it resumes at page 10 | `/junior-engineer` | — | BT-2 | 🔲 Needs verification |
| 3 | **Verify progress bar shows on BookCard** — Read partway through a book, go back to Library, confirm the progress bar is visible and roughly accurate | `/junior-engineer` | — | BT-3 | 🔲 Needs verification |
| 4 | **Add percentage text label to BookCard** — Next to or above the progress bar on each book card, display "25%" text so the user doesn't have to eyeball the bar | `/junior-engineer` | Task 3 | BT-4 | 🔲 New work |
| 5 | **Verify independent book progress** — Import two books, read each to different positions, confirm the Library shows different progress for each | `/junior-engineer` | Tasks 1-3 | BT-5 | 🔲 Needs verification |
| 6 | **Update `checkpoints.md` status** — Mark all verified items as complete. Flag any failures for the Senior Engineer | `/junior-engineer` | Tasks 1-5 | — | 🔲 |

---

## Scope Decisions

- 🟢 **Included:** EPUB resume, PDF resume, progress bar on BookCard, `lastReadAt` timestamp display
- 🟡 **Enhancement (MVP+):** Percentage text label on BookCard (Task 4) — nice-to-have but the bar alone conveys progress
- 🔴 **Deferred to CP5:** Smooth page transition animations, swipe gestures

---

## Open Questions

- [ ] The progress bar on BookCard fills by percentage — should it also show an exact fraction like "Page 42 of 312" for PDFs? (I'd recommend **no** for MVP — keep it clean with just the bar + "25%")

---

## Handoff Summary

> **This checkpoint is ~90% done.** The remaining work is mostly **verification** (confirming existing code works correctly in real usage) plus one small **enhancement** (percentage text label). All tasks are `/junior-engineer` level — no architecture or complex logic needed.
>
> **Estimated effort:** ~30 minutes of verification + 1 small code change.
