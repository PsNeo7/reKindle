# ReKindle — Checkpoint Roadmap

Each checkpoint has a clear **Product Goal** (what the user gets) and **Technical Goal** (what we build to deliver it). Behavioral tests define "done" for each checkpoint.

---

## 🚩 Checkpoint 1: Import & Read

### Product Goal
> A user can import an EPUB or PDF and read it cover-to-cover with a comfortable, distraction-free experience.

### Technical Goals
| Change | Supports |
|---|---|
| `epub.js` integration in `ReaderPage` | EPUB chapter extraction + paginated rendering |
| `pdf.js` canvas rendering in `ReaderPage` | PDF page-by-page reading |
| Drag-and-drop file import on Library page | Zero-friction book onboarding |
| IndexedDB book storage (`storage.js`) | Persistent book library across sessions |
| Typography controls (font size, line height) | Reading comfort customization |
| "Analog Contrast" theme (light + dark) | Visually premium reading experience |

### Behavioral Tests
```
GIVEN I am on the Library page
WHEN  I drag-and-drop an EPUB file onto the page
THEN  the book appears in my library with its cover, title, and author

GIVEN I am on the Library page
WHEN  I click on a book in my library
THEN  the reader opens and displays the first page of the book

GIVEN I am reading an EPUB
WHEN  I click the right navigation zone or press ArrowRight
THEN  I advance to the next page

GIVEN I am reading an EPUB
WHEN  I click the left navigation zone or press ArrowLeft
THEN  I go back to the previous page

GIVEN I am reading a PDF
WHEN  I navigate forward past the last page
THEN  I stay on the last page (no crash, no blank screen)

GIVEN I am in the reader
WHEN  I adjust the font size from the typography panel
THEN  the text re-renders at the new size without losing my position

GIVEN I am in the reader
WHEN  I toggle the theme from light to dark
THEN  all UI elements and book text update instantly without a page reload

GIVEN I am in the reader
WHEN  I press Escape
THEN  I return to the Library page
```

### Current Status
- [x] EPUB rendering and navigation
- [x] PDF rendering and navigation
- [x] Typography controls
- [x] Theme toggle
- [x] File import and IndexedDB storage
- [ ] Drag-and-drop import (file picker exists, drag-and-drop needs verification)
- [ ] Cover art extraction for EPUB

---

## 🚩 Checkpoint 2: Remember My Place

### Product Goal
> A user can close the app, come back later, and resume exactly where they left off — with a visual sense of progress.

### Technical Goals
| Change | Supports |
|---|---|
| `saveProgress()` on every page turn | Persistent reading position |
| `getProgress()` on book open → `rendition.display(cfi)` | Seamless resume |
| `lastReadAt` timestamp in progress record | Foundation for Recap trigger |
| Progress bar in reader bottom bar | Visual feedback on reading position |
| Progress percentage on Library `BookCard` | At-a-glance progress in library view |

### Behavioral Tests
```
GIVEN I am reading a book at page 10
WHEN  I close the browser and reopen the app
THEN  the book shows my last position (page 10) when I open it again

GIVEN I have read 25% of a book
WHEN  I look at the Library page
THEN  the book card shows "25%" progress

GIVEN I am reading
WHEN  I navigate through pages
THEN  the bottom progress bar updates in real-time

GIVEN I have multiple books in my library
WHEN  I switch between them
THEN  each book remembers its own independent position
```

### Current Status
- [x] Progress saving on page turn (EPUB)
- [x] Resume from saved CFI
- [x] Progress bar in reader
- [ ] Progress on Library BookCard
- [ ] PDF progress save/restore
- [ ] `lastReadAt` timestamp verified

---

## 🚩 Checkpoint 3: Bring Your Own Key (BYOK)

### Product Goal
> A user can configure their own AI API key so that all intelligent features work — privately, with no backend.

### Technical Goals
| Change | Supports |
|---|---|
| Settings page (`/settings`) with key input | User-facing key management |
| `saveAIConfig()` / `getAIConfig()` in `storage.js` | Secure local key persistence |
| Connection test button → test API call | User confidence that key works |
| `ai.js` client with provider abstraction | Multi-provider support (OpenAI, Gemini, Anthropic) |
| Graceful "no key" states across all AI features | Non-breaking UX without a key |

### Behavioral Tests
```
GIVEN I am on the Settings page
WHEN  I enter a valid OpenAI API key and click "Save"
THEN  the key is stored in IndexedDB and a success message appears

GIVEN I have saved an API key
WHEN  I click "Test Connection"
THEN  the app makes a lightweight API call and shows "Connection successful ✓"

GIVEN I have NOT configured an API key
WHEN  I open the Recap overlay
THEN  I see the "No API Key" state with an inline input to add one

GIVEN I enter an invalid API key
WHEN  I click "Test Connection"
THEN  I see a clear error message (e.g., "Invalid API key" or "Authentication failed")

GIVEN I have a saved API key
WHEN  I navigate to Settings
THEN  the key field shows a masked version (e.g., "sk-****...****") and I can update or delete it
```

### Current Status
- [x] Settings page exists
- [x] `ai.js` service with OpenAI support
- [x] `getAIConfig()` / `saveAIConfig()` implemented
- [x] "No API Key" state in RecapOverlay
- [ ] Connection test button
- [ ] Key masking display
- [ ] Multi-provider support (Gemini, Anthropic)

---

## 🚩 Checkpoint 4: "Where Was I?" Recap

### Product Goal
> A user who hasn't read in a while gets an AI-generated summary of where they left off, so they can jump back into the story without confusion.

### Technical Goals
| Change | Supports |
|---|---|
| `useRecap` hook with inactivity detection | Auto-trigger after configurable gap |
| Text extraction from `epub.js` spine items | Feed AI with context before bookmark |
| `RecapOverlay` component with depth controls | User-facing recap UI |
| Depth toggle (Quick / Moderate / Detailed) | User controls summary granularity |
| `RecapService` → `ai.js` → OpenAI | End-to-end AI summarization pipeline |
| Token limit handling (truncation strategy) | Prevent API errors on large books |

### Behavioral Tests
```
GIVEN I have an API key configured
 AND  I open a book I haven't read in 3+ days
WHEN  the reader loads
THEN  the Recap overlay appears automatically with a "Quick" summary

GIVEN the Recap overlay is open
WHEN  I click "Moderate"
THEN  a new, more detailed summary generates and replaces the quick one

GIVEN the Recap overlay is open
WHEN  I click "Detailed"
THEN  a comprehensive chapter-by-chapter summary generates

GIVEN the Recap overlay is open
WHEN  I click "Resume Reading" or the ✕ button
THEN  the overlay closes and I see my book at my last position

GIVEN I am reading
WHEN  I click the 🔄 recap button in the top bar
THEN  the Recap overlay opens on-demand (regardless of inactivity gap)

GIVEN I have NOT configured an API key
WHEN  the Recap overlay opens
THEN  I see the "No API Key" state with an input field
 AND  after entering a valid key, the recap generates immediately

GIVEN I have a configured API key but the API call fails
WHEN  a recap is requested
THEN  I see a clear error message (not a blank screen or crash)

GIVEN I am at the very beginning of a book (< 100 words read)
WHEN  I trigger recap
THEN  I see a friendly message like "Not enough text to recap yet"
```

### Current Status
- [x] `useRecap` hook created
- [x] `RecapOverlay` component with depth tabs
- [x] "No API Key" state with inline key input
- [x] Manual trigger via top bar button
- [x] Auto-trigger on inactivity gap
- [ ] End-to-end test with real API key
- [ ] Token truncation verified for large books
- [ ] "Not enough text" edge case handling

---

## 🚩 Checkpoint 5: Responsive & Installable

### Product Goal
> The app feels native on phone, tablet, and desktop. Users can install it to their home screen and use it offline.

### Technical Goals
| Change | Supports |
|---|---|
| CSS media queries for 375px / 768px / 1440px | Mobile-first responsive layout |
| Touch gesture support (swipe to turn pages) | Natural mobile navigation |
| PWA manifest (`manifest.json`) + icons | Home screen installability |
| Service Worker for offline caching | Read books without internet |
| Micro-animations (page transitions, overlay entrances) | Premium native feel |

### Behavioral Tests
```
GIVEN I am on a 375px-wide screen (phone)
WHEN  I open the Library page
THEN  books display in a single-column grid with readable text

GIVEN I am reading on a phone
WHEN  I swipe left
THEN  I advance to the next page with a smooth transition

GIVEN I am on a desktop browser (Chrome)
WHEN  I click "Install" in the browser address bar
THEN  the app installs as a standalone window with the ReKindle icon

GIVEN I have previously loaded a book with internet access
WHEN  I go offline and open the app
THEN  I can still read the book and navigate pages

GIVEN I am using the app
WHEN  the Recap overlay opens
THEN  it animates in with a glassmorphism fade (not a hard pop)
```

### Current Status
- [ ] Mobile responsive layout
- [ ] Touch/swipe navigation
- [ ] PWA manifest and icons
- [ ] Service Worker
- [ ] Page turn animations

---

## 🚩 Checkpoint 6: Final Verification & Launch

### Product Goal
> The app is tested end-to-end with real books, real API keys, and across devices. Ready for users.

### Technical Goals
| Change | Supports |
|---|---|
| Test suite with Project Gutenberg EPUBs + PDFs | Real-world content validation |
| Cross-browser testing (Chrome, Safari, Firefox) | Compatibility |
| Performance audit (Lighthouse) | Load time, accessibility |
| README with setup instructions | Developer onboarding |
| Walkthrough documentation | User guide |

### Behavioral Tests
```
GIVEN I load "Pride and Prejudice" (EPUB) from Project Gutenberg
WHEN  I read through 3 chapters and close the app
THEN  on return, the recap correctly summarizes events from those chapters

GIVEN I load a scanned PDF (image-based)
WHEN  I open it in the reader
THEN  pages render correctly (even if text extraction for recap is unavailable)

GIVEN I run a Lighthouse audit
WHEN  the report generates
THEN  Performance > 90, Accessibility > 90, PWA badge is present

GIVEN a new developer clones the repo
WHEN  they run `npm install && npm run dev`
THEN  the app starts on localhost without errors
```

### Current Status
- [ ] All checkpoints 1-5 verified
- [ ] Cross-browser testing
- [ ] Lighthouse audit
- [ ] README complete
- [ ] Walkthrough documentation
