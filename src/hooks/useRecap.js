import { useState, useCallback } from 'react';
import { generateRecap } from '../services/ai';
import { getProgress } from '../services/storage';

const RECAP_THRESHOLD_MS = 3 * 24 * 60 * 60 * 1000; // 3 days
const MAX_CONTEXT_CHARS = 12000; // ~3000 tokens

export function useRecap(bookId) {
    const [isGenerating, setIsGenerating] = useState(false);
    const [recapText, setRecapText] = useState(null);
    const [error, setError] = useState(null);
    const [showRecap, setShowRecap] = useState(false); // Controls overlay visibility

    // Check if recap should be shown based on last read time
    const checkRecapNeeded = useCallback(async () => {
        try {
            const progress = await getProgress(bookId);
            if (!progress || !progress.lastReadAt) return false;

            const timeDiff = Date.now() - progress.lastReadAt;
            return timeDiff > RECAP_THRESHOLD_MS;
        } catch (err) {
            console.error('Failed to check recap status:', err);
            return false;
        }
    }, [bookId]);

    // Extract text from previous chapters
    const extractContext = useCallback(async (epub, currentCfi) => {
        if (!epub || !currentCfi) return '';

        let context = '';
        const spine = epub.spine;
        const currentSpineItem = spine.get(currentCfi);
        let currentIndex = currentSpineItem ? currentSpineItem.index : -1;

        if (currentIndex === -1) return '';

        // Start from current chapter and go backwards
        // (Note: ideally we split current chapter at CFI, but for now take whole chapter if close directly)
        // Actually, let's just take previous chapters to avoid spoilers from current page forward.
        // Or take text *up to* CFI in current chapter.

        // Strategy:
        // 1. Get text of current chapter up to CFI (hard with simple extraction)
        // 2. Just get previous chapters.

        // If we serve "Where was I?", user is usually at start of a session.
        // Context is what happened *before*.

        // Let's iterate backwards from currentIndex - 1
        let index = currentIndex - 1;

        while (index >= 0 && context.length < MAX_CONTEXT_CHARS) {
            const section = spine.get(index);
            try {
                // Load the section content
                // epub.load is the loader. passing it to section.load
                const doc = await section.load(epub.load.bind(epub));

                // Get text content
                // We use doc.innerText or simpler
                // Note: doc might be undefined if load fails, or it returns the document object
                const text = doc?.body?.innerText || doc?.innerText || '';

                // Prepend to context (since we are going backwards)
                context = text + '\n\n' + context;

                // Unload to free memory? epub.js caches.
            } catch (e) {
                console.warn(`Failed to load chapter ${index}`, e);
            }
            index--;
        }

        // Add start of current chapter if meaningful?
        // For simplicity v1: Just previous chapters.
        return context;
    }, []);

    const generate = useCallback(async (epub, currentCfi, depth = 'quick') => {
        setIsGenerating(true);
        setError(null);
        setRecapText(null);

        try {
            const context = await extractContext(epub, currentCfi);

            if (!context || context.length < 50) {
                throw new Error('Not enough context to generate recap (at start of book?)');
            }

            const summary = await generateRecap(context, depth);
            setRecapText(summary);
            return summary;
        } catch (err) {
            console.error('Recap generation failed:', err);
            setError(err.message || 'Failed to generate recap');
            throw err;
        } finally {
            setIsGenerating(false);
        }
    }, [extractContext]);

    const closeRecap = useCallback(() => {
        setShowRecap(false);
        setRecapText(null);
        setError(null);
    }, []);

    return {
        isGenerating,
        recapText,
        error,
        showRecap,
        setShowRecap,
        checkRecapNeeded,
        generate,
        closeRecap
    };
}
