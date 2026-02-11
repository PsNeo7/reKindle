import React, { useState, useEffect } from 'react';
import { getAIConfig } from '../../services/ai';
import { saveSetting } from '../../services/storage';

export default function RecapOverlay({
    visible,
    onClose,
    onGenerate,
    recapText,
    isGenerating,
    error,
}) {
    const [hasKey, setHasKey] = useState(false);
    const [checkingKey, setCheckingKey] = useState(true);
    const [keyInput, setKeyInput] = useState('');
    const [depth, setDepth] = useState('quick');

    // Check for API key on mount/visibility change
    useEffect(() => {
        if (visible) {
            checkKey();
        }
    }, [visible]);

    const checkKey = async () => {
        setCheckingKey(true);
        try {
            const config = await getAIConfig();
            if (config && config.apiKey) {
                setHasKey(true);
                // If we have a key and no text yet (and not generating), auto-generate
                if (!recapText && !isGenerating && !error) {
                    onGenerate('quick'); // Default depth
                }
            } else {
                setHasKey(false);
            }
        } catch (e) {
            console.error('Failed to check API key:', e);
            setHasKey(false);
        } finally {
            setCheckingKey(false);
        }
    };

    const handleSaveKey = async () => {
        if (!keyInput.trim()) return;
        try {
            await saveSetting('ai_api_key', keyInput.trim());
            // Default provider to openai for MVP
            await saveSetting('ai_provider', 'openai');
            setHasKey(true);
            // Trigger generation immediately
            onGenerate(depth);
        } catch (e) {
            console.error('Failed to save key:', e);
        }
    };

    const handleDepthChange = (newDepth) => {
        setDepth(newDepth);
        if (hasKey && !isGenerating) {
            onGenerate(newDepth);
        }
    };

    if (!visible) return null;

    return (
        <div className="recap-overlay">
            <div className="recap-card">
                <div className="recap-header">
                    <h2 className="recap-title">
                        {hasKey ? 'Where Were You?' : 'Recap'}
                    </h2>
                    <button onClick={onClose} aria-label="Close" className="typography-btn">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>

                {/* Loading State for Key Check */}
                {checkingKey ? (
                    <div className="recap-loading">
                        <div className="recap-spinner"></div>
                    </div>
                ) : !hasKey ? (
                    /* No API Key State */
                    <div className="recap-body">
                        <p>Looks like you have not provided an API key, please provide one to use this feature.</p>
                        <div className="settings-input-group" style={{ marginTop: '20px' }}>
                            <input
                                type="password"
                                className="settings-input"
                                placeholder="Api Key (OpenAI)"
                                value={keyInput}
                                onChange={(e) => setKeyInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveKey()}
                            />
                        </div>
                        <div className="recap-footer" style={{ marginTop: '20px' }}>
                            <button
                                className="typography-btn"
                                style={{ width: 'auto', padding: '0 20px', borderColor: 'var(--accent)', color: 'var(--accent)' }}
                                onClick={handleSaveKey}
                            >
                                Input
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Content State */
                    <>
                        <div className="recap-depth-tabs">
                            {['quick', 'moderate', 'detailed'].map((d) => (
                                <button
                                    key={d}
                                    className={`recap-depth-tab ${depth === d ? 'active' : ''}`}
                                    onClick={() => handleDepthChange(d)}
                                    disabled={isGenerating}
                                >
                                    {d.charAt(0).toUpperCase() + d.slice(1)}
                                </button>
                            ))}
                        </div>

                        {isGenerating ? (
                            <div className="recap-loading">
                                <div className="recap-spinner"></div>
                                <p>Recalling the story...</p>
                            </div>
                        ) : error ? (
                            <div className="recap-body">
                                <p style={{ color: 'var(--error)' }}>{error}</p>
                                <button
                                    className="typography-btn"
                                    style={{ marginTop: '10px', width: 'auto', padding: '0 15px' }}
                                    onClick={() => onGenerate(depth)}
                                >
                                    Retry
                                </button>
                            </div>
                        ) : (
                            <div className="recap-body">
                                <p>{recapText}</p>
                            </div>
                        )}

                        <div className="recap-footer">
                            <button
                                className="typography-btn"
                                style={{ width: 'auto', padding: '0 20px', background: 'var(--accent)', color: '#fff', border: 'none' }}
                                onClick={onClose}
                            >
                                Resume Reading
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
