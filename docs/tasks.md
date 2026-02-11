# ReKindle — Phase 1 Build

## 1. Project Setup
- [ ] Initialize Next.js project in `/Users/prateeksharma/.gemini/antigravity/scratch/rekindle`
- [ ] Install dependencies (epub.js, pdfjs-dist)
- [ ] Set up PWA manifest and icons
- [ ] Configure project structure

## 2. Design System — "Analog Contrast" Theme
- [ ] Create design tokens (CSS custom properties)
- [ ] Build `analog.css` theme (light + dark mode)
- [ ] Create `globals.css` with reset and base styles
- [ ] Set up ThemeProvider component
- [ ] Typography system (Google Fonts — serif for reading)

## 3. Library View (Landing Page)
- [ ] BookGrid component — displays user's uploaded books
- [ ] BookCard component — cover art, title, author, progress
- [ ] Drag-and-drop / file picker for importing books (EPUB + PDF)
- [ ] IndexedDB storage for book files and metadata

## 4. Core Reader — EPUB
- [x] EPUB parsing and chapter extraction via epub.js
- [x] Paginated reading view
- [x] Page navigation (click, swipe, keyboard)
- [x] Typography controls (font, size, line height, margins)

## 5. Core Reader — PDF
- [ ] PDF rendering via pdf.js
- [ ] Page-based navigation
- [ ] Zoom controls

## 6. Functional Testing & Polish (Reading Interface)
- [x] Verify Click Navigation (Right/Left zones)
- [x] Verify Keyboard Navigation (Arrows, Space)
- [x] Fix Page Turn issues (User Reported)
- [x] Verify UI Toggle (Center Tap)
- [x] Verify UI Toggle (Center Tap)
- [x] Refine "Reading..." state to show Title/Chapter immediately
- [x] Migrate Requirements to Codebase (`docs/`)

## 6. Reading Progress Tracking
- [ ] Per-book, per-chapter progress in IndexedDB
- [ ] Last-read timestamp tracking
- [ ] Progress bar in reader and library view

## 7. BYOK Settings Page
- [ ] API key input for OpenAI / Gemini / Anthropic
- [ ] Local storage of keys (encrypted in IndexedDB)
- [ ] Connection test button
- [ ] Graceful degradation when no key configured

## 8. "Where Was I?" Recap Feature
- [ ] **Infrastructure**
    - [ ] Create `RecapService` for AI integration
    - [ ] Implement text extraction from `epub.js` (previous chapters)
    - [ ] Implement robust error handling for API failures
- [ ] **UI Implementation**
    - [ ] Build `RecapOverlay` component (Glassmorphism style)
    - [ ] Implement 'No API Key' state and input flow (per mockup)
    - [ ] Implement Depth Toggle (Quick/Moderate/Detailed)
    - [ ] Add "Recap" button to Top Bar
- [ ] **State Management**
    - [ ] Track inactivity duration (`lastReadTime`)
    - [ ] Trigger logic (Auto-show vs Manual)
- [ ] **Verification**
    - [ ] Test with different API keys
    - [ ] verify token limit handling

## 9. Responsive Design & Polish
- [ ] Mobile layout (375px)
- [ ] Tablet layout (768px)
- [ ] Desktop layout (1440px)
- [ ] Smooth transitions and micro-animations

## 10. Verification
- [ ] Test with Project Gutenberg EPUBs and PDFs
- [ ] Verify reader rendering quality
- [ ] Test BYOK flow end-to-end
- [ ] Test recap feature
- [ ] Cross-viewport responsive testing
- [ ] Create walkthrough
