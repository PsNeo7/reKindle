'use client';

import { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from '@/components/common/ThemeProvider';
import { getBook, saveProgress, getProgress } from '@/services/storage';
import { useRecap } from '@/hooks/useRecap';
import RecapOverlay from '@/components/Recap/RecapOverlay';

function ReaderContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const bookId = searchParams.get('id');
    const { theme, toggleTheme } = useTheme();

    const [book, setBook] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Reader state
    const [currentChapter, setCurrentChapter] = useState(0);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [chapterTitle, setChapterTitle] = useState('');
    const [chapterContent, setChapterContent] = useState('');
    const [chapters, setChapters] = useState([]);
    const [progress, setProgress] = useState(0);

    // UI state
    const [showControls, setShowControls] = useState(true);
    const [showTypography, setShowTypography] = useState(false);

    // Typography state
    const [fontSize, setFontSize] = useState(18);
    const [lineHeight, setLineHeight] = useState(1.8);

    // Recap hook
    const recap = useRecap(bookId);
    const [currentCfi, setCurrentCfi] = useState(null);

    // PDF state
    const [pdfDoc, setPdfDoc] = useState(null);
    const [pdfPage, setPdfPage] = useState(1);
    const [pdfTotalPages, setPdfTotalPages] = useState(0);
    const canvasRef = useRef(null);

    // epub.js rendition ref
    const renditionRef = useRef(null);
    const epubRef = useRef(null);
    const viewerRef = useRef(null);

    // text accumulator removed in favor of hook-based extraction
    const textAccumulatorRef = useRef('');

    // ==========================================
    // Load book
    // ==========================================
    useEffect(() => {
        if (!bookId) {
            router.push('/');
            return;
        }
        loadBookData();
    }, [bookId]);

    // Effect to trigger rendering when book data is loaded
    useEffect(() => {
        if (!loading && book && !epubRef.current && !pdfDoc) {
            if (book.format === 'epub') {
                loadEpub(book);
            } else if (book.format === 'pdf') {
                loadPdf(book);
            }
        }
    }, [book, loading]);

    async function loadBookData() {
        try {
            setLoading(true);
            const bookData = await getBook(bookId);
            if (!bookData) {
                setError('Book not found');
                return;
            }
            setBook(bookData);

            // Check for recap trigger
            const shouldShow = await recap.checkRecapNeeded();
            if (shouldShow) {
                recap.setShowRecap(true);
            }
        } catch (err) {
            console.error('Failed to load book:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    // ==========================================
    // EPUB Loading
    // ==========================================
    async function loadEpub(bookData) {
        const ePub = (await import('epubjs')).default;
        const epub = ePub(bookData.fileData);
        epubRef.current = epub;

        // Render into viewer
        if (viewerRef.current) {
            const rendition = epub.renderTo(viewerRef.current, {
                width: '100%',
                height: '100%',
                flow: 'paginated',
                spread: 'none',
            });
            renditionRef.current = rendition;

            // Wait for rendition to be displayed
            try {
                // Parse navigation first to have chapters ready for locationChanged
                const navigation = await epub.loaded.navigation;
                const toc = navigation.toc || [];
                const spineItems = [];
                epub.spine.each((item) => {
                    const tocEntry = toc.find((t) => t.href?.includes(item.href));
                    spineItems.push({
                        href: item.href,
                        label: tocEntry?.label || `Section ${spineItems.length + 1}`,
                        index: item.index,
                    });
                });
                setChapters(spineItems);

                // Set initial chapter title if available
                const savedProgress = await getProgress(bookId);
                const savedChapter = savedProgress?.chapter
                    ? spineItems.find(s => s.index === savedProgress.chapter)
                    : null;

                if (savedChapter) {
                    setChapterTitle(savedChapter.label);
                } else if (spineItems.length > 0) {
                    setChapterTitle(spineItems[0].label);
                } else {
                    setChapterTitle(bookData.title || 'Unknown Chapter');
                }

                // Apply initial theme
                updateTheme();

                // Track location changes
                rendition.on('relocated', (loc) => {
                    const currentPercent = epub.locations?.percentageFromCfi?.(loc.start.cfi) || 0;
                    setProgress(currentPercent);

                    // Save progress
                    setCurrentCfi(loc.start.cfi);
                    saveProgress({
                        bookId,
                        location: loc.start.cfi,
                        percentage: currentPercent,
                        chapter: loc.start.index,
                    });

                    // Find current chapter name
                    const spine = spineItems.find((s) => loc.start.href?.endsWith(s.href) || s.href?.endsWith(loc.start.href));
                    if (spine) {
                        setChapterTitle(spine.label);
                    }
                });

                // Restore position
                if (savedProgress?.location) {
                    await rendition.display(savedProgress.location);
                } else {
                    await rendition.display();
                }

                // Generate locations for progress tracking
                epub.locations.generate(1024).then(() => {
                    // Locations ready
                });

            } catch (err) {
                console.error('Error during rendering:', err);
                setError('Failed to render book');
            }
        }
    }

    // ==========================================
    // PDF Loading
    // ==========================================
    async function loadPdf(bookData) {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

        const loadingTask = pdfjsLib.getDocument({ data: bookData.fileData });
        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        setPdfTotalPages(pdf.numPages);

        // Restore position
        const savedProgress = await getProgress(bookId);
        const startPage = savedProgress?.pdfPage || 1;
        setPdfPage(startPage);
        setProgress(startPage / pdf.numPages);

        await renderPdfPage(pdf, startPage);
    }

    async function renderPdfPage(pdf, pageNum) {
        if (!canvasRef.current || !pdf) return;

        const page = await pdf.getPage(pageNum);
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        const viewport = page.getViewport({ scale: 1.5 });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport }).promise;

        // Save progress
        saveProgress({
            bookId,
            pdfPage: pageNum,
            percentage: pageNum / (pdf.numPages || 1),
        });
        setProgress(pageNum / (pdf.numPages || 1));
    }

    // ==========================================
    // Navigation
    // ==========================================
    const goNext = useCallback(() => {
        if (book?.format === 'epub' && renditionRef.current) {
            renditionRef.current.next();
        } else if (book?.format === 'pdf' && pdfDoc) {
            const next = Math.min(pdfPage + 1, pdfTotalPages);
            setPdfPage(next);
            renderPdfPage(pdfDoc, next);
        }
    }, [book, pdfDoc, pdfPage, pdfTotalPages]);

    const goPrev = useCallback(() => {
        if (book?.format === 'epub' && renditionRef.current) {
            renditionRef.current.prev();
        } else if (book?.format === 'pdf' && pdfDoc) {
            const prev = Math.max(pdfPage - 1, 1);
            setPdfPage(prev);
            renderPdfPage(pdfDoc, prev);
        }
    }, [book, pdfDoc, pdfPage]);

    // Keyboard navigation
    useEffect(() => {
        function handleKeyDown(e) {
            if (e.key === 'ArrowRight' || e.key === ' ') {
                e.preventDefault();
                goNext();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goPrev();
            } else if (e.key === 'Escape') {
                if (showTypography) setShowTypography(false);
                else if (recap.showRecap) recap.closeRecap();
                else router.push('/');
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [goNext, goPrev, showTypography, recap]);

    // ==========================================
    // Typography controls
    // ==========================================
    const updateFontSize = useCallback((delta) => {
        setFontSize((prev) => {
            const next = Math.max(12, Math.min(32, prev + delta));
            return next;
        });
    }, []);


    const updateTheme = useCallback(() => {
        if (!renditionRef.current) return;

        const style = getComputedStyle(document.body);
        const bg = style.getPropertyValue('--reader-bg').trim();
        const text = style.getPropertyValue('--reader-text').trim();
        const accent = style.getPropertyValue('--accent').trim();

        renditionRef.current.themes.default({
            'body': {
                'font-family': 'Lora, Georgia, serif !important',
                'font-size': `${fontSize}px !important`,
                'line-height': `${lineHeight} !important`,
                'color': `${text} !important`,
                'background': `${bg} !important`,
                'padding': '0 16px !important',
            },
            'p': {
                'font-family': 'inherit !important',
                'line-height': 'inherit !important',
            },
            'a': {
                'color': `${accent} !important`,
            },
        });
    }, [fontSize, lineHeight, theme]); // theme triggers re-render, so styles update in DOM

    useEffect(() => {
        updateTheme();
    }, [updateTheme]);

    const updateLineHeight = useCallback((delta) => {
        setLineHeight((prev) => {
            const next = Math.max(1.2, Math.min(2.5, +(prev + delta).toFixed(1)));
            // updateTheme handles the application
            return next;
        });
    }, []);

    // ==========================================
    // Recap
    // ==========================================


    // ==========================================
    // Toggle controls on center tap
    // ==========================================
    const handleCenterTap = useCallback(() => {
        setShowControls((prev) => !prev);
    }, []);

    // ==========================================
    // Cleanup
    // ==========================================
    useEffect(() => {
        return () => {
            if (epubRef.current) {
                epubRef.current.destroy();
            }
        };
    }, []);

    // ==========================================
    // Render
    // ==========================================
    if (error) {
        return (
            <div className="reader">
                <div className="library-empty">
                    <h2>Error</h2>
                    <p>{error}</p>
                    <button className="btn btn-primary" onClick={() => router.push('/')}>
                        Back to Library
                    </button>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="reader">
                <div className="library-empty">
                    <div className="recap-spinner" />
                    <p style={{ color: 'var(--text-secondary)' }}>Loading book…</p>
                </div>
            </div>
        );
    }

    return (
        <div className="reader">
            {/* Top Bar */}
            <div className={`reader-topbar ${showControls ? '' : 'hidden'}`}>
                <div className="reader-topbar-left">
                    <button className="btn btn-ghost btn-icon" onClick={() => router.push('/')}>
                        ←
                    </button>
                </div>
                <div className="reader-topbar-center">
                    <div className="reader-topbar-title">{book?.title}</div>
                    <div className="reader-topbar-chapter">
                        {book?.format === 'pdf'
                            ? `Page ${pdfPage} of ${pdfTotalPages}`
                            : chapterTitle || 'Reading...'}
                    </div>
                </div>
                <div className="reader-topbar-right">
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => recap.setShowRecap(true)}
                        title="Where Was I? Recap"
                    >
                        🔄
                    </button>
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => setShowTypography(!showTypography)}
                        title="Typography settings"
                    >
                        Aa
                    </button>
                    <button className="btn btn-ghost btn-icon" onClick={toggleTheme}>
                        {theme === 'light' ? '🌙' : '☀️'}
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="reader-content" onClick={handleCenterTap}>
                {book?.format === 'epub' ? (
                    <div
                        ref={viewerRef}
                        className="reader-page"
                        style={{
                            fontSize: `${fontSize}px`,
                            lineHeight: lineHeight,
                            width: '100%',
                            height: 'calc(100dvh - 120px)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    />
                ) : book?.format === 'pdf' ? (
                    <div className="pdf-container" onClick={(e) => e.stopPropagation()}>
                        <canvas ref={canvasRef} className="pdf-page-canvas" />
                    </div>
                ) : null}
            </div>

            {/* Navigation Zones */}
            <div className="reader-nav-zone prev" onClick={goPrev}>
                <div className="reader-nav-arrow">‹</div>
            </div>
            <div className="reader-nav-zone next" onClick={goNext}>
                <div className="reader-nav-arrow">›</div>
            </div>

            {/* Bottom Bar */}
            <div className={`reader-bottombar ${showControls ? '' : 'hidden'}`}>
                <span>{Math.round(progress * 100)}%</span>
                <div className="reader-progress-bar">
                    <div
                        className="reader-progress-fill"
                        style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                </div>
                <span>{book?.format === 'pdf' ? `${pdfPage}/${pdfTotalPages}` : chapterTitle}</span>
            </div>

            {/* Typography Panel */}
            <div className={`typography-panel ${showTypography ? 'open' : ''}`}>
                <div className="typography-panel-header">
                    <div className="typography-panel-title">Typography</div>
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => setShowTypography(false)}
                    >
                        ✕
                    </button>
                </div>
                <div className="typography-control">
                    <span className="typography-control-label">Font Size</span>
                    <div className="typography-control-actions">
                        <button className="typography-btn" onClick={() => updateFontSize(-1)}>A−</button>
                        <span className="typography-value">{fontSize}px</span>
                        <button className="typography-btn" onClick={() => updateFontSize(1)}>A+</button>
                    </div>
                </div>
                <div className="typography-control">
                    <span className="typography-control-label">Line Height</span>
                    <div className="typography-control-actions">
                        <button className="typography-btn" onClick={() => updateLineHeight(-0.1)}>−</button>
                        <span className="typography-value">{lineHeight}</span>
                        <button className="typography-btn" onClick={() => updateLineHeight(0.1)}>+</button>
                    </div>
                </div>
            </div>

            {/* Recap Overlay */}
            <RecapOverlay
                visible={recap.showRecap}
                onClose={recap.closeRecap}
                onGenerate={(depth) => recap.generate(epubRef.current, currentCfi, depth)}
                recapText={recap.recapText}
                isGenerating={recap.isGenerating}
                error={recap.error}
            />
        </div>
    );
}

export default function ReaderPage() {
    return (
        <Suspense fallback={
            <div className="reader">
                <div className="library-empty">
                    <div className="recap-spinner" />
                    <p style={{ color: 'var(--text-secondary)' }}>Loading…</p>
                </div>
            </div>
        }>
            <ReaderContent />
        </Suspense>
    );
}
