# ReKindle Reader Requirements

## 1. Core Reading Interface
The reading view is the primary interface of the application. It must provide a distraction-free, immersive experience that mimics the focus of a physical book while leveraging digital conveniences.

### 1.1 Layout & Rendering
- **Pagination**: Content must be paginated horizontally (left-to-right), not scrolled vertically.
- **Margins**: Configurable margins (narrow, normal, wide) to prevent text from spanning too wide on large screens.
- **Responsiveness**:
    - **Desktop**: Single or double-column layout (user toggleable or auto-responsive).
    - **Mobile**: Single-column layout. Content adapts to viewport width.
- **Theme**: High-contrast "Analog" theme (off-white bg, dark grey text) by default. Dark mode support.

### 1.2 Typography
- **Fonts**:
    - Default: Serif (e.g., Lora, Merriweather) for body text.
    - Options: Sans-serif (Inter, Roboto) for those who prefer it.
- **Sizing**: User-adjustable font size (12px - 32px range).
- **Line Height**: User-adjustable line height (1.2 - 2.0).
- **Persistence**: Typography settings must persist across sessions.

## 2. Navigation & Interaction

### 2.1 Page Turning
The user must be able to turn pages seamlessly using multiple input methods.

| Method | Action | Behavior |
|---|---|---|
| **Click / Tap** | Tap Left / Right Edge (20% width) | Go to Previous / Next page |
| **Keyboard** | Left / Right Arrow keys | Go to Previous / Next page |
| **Keyboard** | Spacebar | Go to Next page |
| **Swipe** | Horizontal Swipe (Touch) | Go to Previous / Next page (with transition if possible) |

### 2.2 Menus & Controls
- **Toggle Visibility**: Tapping the **center** of the screen (middle 60%) toggles the visibility of the Top Bar and Bottom Bar.
- **Top Bar**:
    - **Back**: Returns to Library.
    - **Title**: Displays Book Title and/or Chapter Title.
    - **Tools**: Typography settings, Theme toggle, "Where Was I?" button.
- **Bottom Bar**:
    - **Progress**: Current chapter name, Page number (if PDF), Completion %.
    - **Scrubber** (Future): Visual progress bar to jump sections.

## 3. State Management & Persistence

### 3.1 Progress Tracking
- **Granularity**: Exact CFI (EPUB) or Page Number (PDF) must be saved.
- **Timing**: Progress is saved automatically on every page turn.
- **Resume**: Re-opening a book must jump *instantly* to the last saved location.

### 3.2 "Where Was I?" Recap
- **Trigger**: Automatic if inactivity > 3 days (configurable), or Manual via toolbar button.
- **Content**: Summary of text read *prior* to the current location.
- **Privacy**: Text is sent to LLM only upon user action/trigger (BYOK).

## 4. Error Handling
- **Loading State**: Show a non-blocking spinner or skeleton screen while the rendering engine initializes.
- **Failure**: If a book fails to render (corrupt file, engine error), show a user-friendly error message with a "Return to Library" button. Do not leave the user on a blank screen.

## 5. Performance Goals
- **Time to First Paint**: < 1s.
- **Time to Interactive**: < 2s.
- **Page Turn Latency**: < 100ms.
