# Feature Specification: "Where Was I?" Recap

## 1. Overview
The "Where Was I?" feature uses Generative AI to provide a context-aware summary of the book when a user returns after a period of inactivity. It helps users reconnect with the story without re-reading previous chapters.

## 2. User Stories
- **As a reader**, I want to see a summary of what happened just before my current position so I can jump back into the story seamlessly.
- **As a reader**, I want to choose the depth of the recap (Quick / Moderate / Detailed) depending on how much I remember.
- **As a user**, I want to configure my own API key (BYOK) for privacy and control.
- **As a user**, I want this feature to trigger automatically if I haven't read for a few days, but also be manually accessible.

## 3. UI/UX Requirements
> **[Placeholders for Image Mockups]**
> *Please attach or describe the desired visual design for the Recap Overlay here.*

### 3.1 Recap Overlay
> **Mockup Reference**: [`mockups/Recap popup no api key.png`](mockups/Recap%20popup%20no%20api%20key.png) shows the "No API Key" state.

- **Trigger**:
    - **Automatic**: Appears on launch if `lastReadTime > 3 days` (configurable).
    - **Manual**: "Recap" button in the top bar (circular arrow icon).
- **States**:
    1.  **No API Key** (Initial State if key missing):
        - **Title**: "Recap"
        - **Message**: "Looks like you have not provided an API key, please provide one to use this feature"
        - **Input**: Large input field with placeholder "Api Key".
        - **Action**: Saving valid key immediately triggers State 2 (Generating).
    2.  **Generating**:
        - **Appearance**: Modal/Overlay covering the center of the screen.
        - **Glassmorphism**: Consistent with "Analog" theme.
        - **Header**: "Where Were You?" / "Previously in [Book Title]...".
        - **Body**: Text content of the summary.
        - **Controls**:
            - Depth Toggle: Segmented control [Quick | Moderate | Detailed].
            - Dismiss: "Resume Reading" button (primary action).
            - Close Icon: Top right.

### 3.2 Loading State
- While generating, show a non-intrusive spinner with text "Recallling the story...".
- Handling failures gracefully (e.g., "Could not generate recap. Check API key.").

## 4. Technical Implementation

### 4.1 Data Extraction
- **Scope**: Extract the last ~2000-3000 tokens of text *preceding* the current CFI/Location.
- **Method**: Use `epub.js` to retrieve text from previous spine items if necessary.

### 4.2 AI Integration (BYOK)
- **Service**: OpenAI (GPT-4o-mini), Anthropic (Claude 3 Haiku), or Gemini Flash.
- **Prompting**:
    - System: "You are a helpful reading assistant. Summarize the provided text..."
    - User: Text chunk + Depth parameter.

### 4.3 Task Breakdown
See `task.md` for the granular implementation checklist.
