'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/components/common/ThemeProvider';
import { getAllBooks, saveBook, deleteBook, getAllProgress } from '@/services/storage';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function getFileExtension(filename) {
  return filename.split('.').pop().toLowerCase();
}

function formatDate(timestamp) {
  if (!timestamp) return '';
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export default function LibraryPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [books, setBooks] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadLibrary();
  }, []);

  async function loadLibrary() {
    try {
      const [allBooks, allProgress] = await Promise.all([
        getAllBooks(),
        getAllProgress(),
      ]);
      const pMap = {};
      allProgress.forEach((p) => { pMap[p.bookId] = p; });
      // Sort by last read, then by added date
      allBooks.sort((a, b) => {
        const aTime = pMap[a.id]?.lastReadAt || a.addedAt;
        const bTime = pMap[b.id]?.lastReadAt || b.addedAt;
        return bTime - aTime;
      });
      setBooks(allBooks);
      setProgressMap(pMap);
    } catch (err) {
      console.error('Failed to load library:', err);
    } finally {
      setLoading(false);
    }
  }

  const handleFiles = useCallback(async (files) => {
    const supportedFormats = ['epub', 'pdf'];

    for (const file of files) {
      const ext = getFileExtension(file.name);
      if (!supportedFormats.includes(ext)) {
        alert(`Unsupported format: .${ext}. Supported: ${supportedFormats.join(', ')}`);
        continue;
      }

      const arrayBuffer = await file.arrayBuffer();
      const bookData = {
        id: generateId(),
        title: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
        author: 'Unknown',
        format: ext,
        fileData: arrayBuffer,
        fileSize: file.size,
        addedAt: Date.now(),
        coverUrl: null,
      };

      // Try to extract metadata for EPUB
      if (ext === 'epub') {
        try {
          const ePub = (await import('epubjs')).default;
          const book = ePub(arrayBuffer);
          await book.ready;
          const meta = book.packaging?.metadata;
          if (meta?.title) bookData.title = meta.title;
          if (meta?.creator) bookData.author = meta.creator;

          // Extract cover
          const coverUrl = await book.coverUrl();
          if (coverUrl) {
            const coverResponse = await fetch(coverUrl);
            const coverBlob = await coverResponse.blob();
            bookData.coverData = await coverBlob.arrayBuffer();
          }
          book.destroy();
        } catch (e) {
          console.warn('Could not parse EPUB metadata:', e);
        }
      }

      await saveBook(bookData);
    }

    await loadLibrary();
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) handleFiles(files);
  }, [handleFiles]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
  }, []);

  const handleFileInput = useCallback((e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) handleFiles(files);
  }, [handleFiles]);

  const openBook = useCallback((book) => {
    router.push(`/reader?id=${book.id}`);
  }, [router]);

  const handleDeleteBook = useCallback(async (e, bookId) => {
    e.stopPropagation();
    if (confirm('Remove this book from your library?')) {
      await deleteBook(bookId);
      await loadLibrary();
    }
  }, []);

  if (loading) {
    return (
      <div className="library">
        <div className="library-empty">
          <div className="recap-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="library"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      {/* Header */}
      <header className="library-header">
        <div className="library-logo">
          Re<span>Kindle</span>
        </div>
        <div className="library-actions">
          <button
            className="btn btn-ghost btn-icon"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => router.push('/settings')}
            title="Settings"
          >
            ⚙️
          </button>
          <button
            className="btn btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="btn-icon">+</span>
            Add Book
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".epub,.pdf"
            multiple
            onChange={handleFileInput}
            style={{ display: 'none' }}
          />
        </div>
      </header>

      {/* Book Grid or Empty State */}
      {books.length === 0 ? (
        <div className="library-empty">
          <div className="library-empty-icon">📚</div>
          <h2>Your library is empty</h2>
          <p>
            Drop an EPUB or PDF file here, or click "Add Book" to start reading.
          </p>
          <div
            className={`drop-zone ${dragging ? 'dragging' : ''}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="drop-zone-icon">📖</div>
            <div className="drop-zone-text">
              <strong>Drop files here</strong> or click to browse
            </div>
            <div className="drop-zone-formats">
              Supports EPUB and PDF
            </div>
          </div>
        </div>
      ) : (
        <>
          {dragging && (
            <div className={`drop-zone dragging`} style={{ marginBottom: 'var(--space-lg)' }}>
              <div className="drop-zone-icon">📖</div>
              <div className="drop-zone-text">
                <strong>Drop to add</strong>
              </div>
            </div>
          )}
          <div className="book-grid">
            {books.map((book) => {
              const progress = progressMap[book.id];
              const progressPercent = progress?.percentage || 0;
              const coverSrc = book.coverData
                ? URL.createObjectURL(new Blob([book.coverData]))
                : null;

              return (
                <div
                  key={book.id}
                  className="book-card"
                  onClick={() => openBook(book)}
                  title={`${book.title} by ${book.author}`}
                >
                  <div className="book-cover">
                    {coverSrc ? (
                      <img src={coverSrc} alt={book.title} />
                    ) : (
                      <div className="book-cover-placeholder">
                        <span className="format-badge">{book.format}</span>
                        <span className="book-title-placeholder">{book.title}</span>
                      </div>
                    )}
                  </div>
                  <div className="book-info">
                    <div className="book-title">{book.title}</div>
                    <div className="book-author">{book.author}</div>
                    {progress?.lastReadAt && (
                      <div className="last-read">
                        {formatDate(progress.lastReadAt)}
                      </div>
                    )}
                    {progressPercent > 0 && (
                      <div className="book-progress">
                        <div
                          className="book-progress-bar"
                          style={{ width: `${Math.round(progressPercent * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
