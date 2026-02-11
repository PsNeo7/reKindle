'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/components/common/ThemeProvider';
import { saveSetting, getSetting } from '@/services/storage';
import { testApiKey, PROVIDERS } from '@/services/ai';

export default function SettingsPage() {
    const router = useRouter();
    const { theme, toggleTheme } = useTheme();

    const [provider, setProvider] = useState('openai');
    const [apiKey, setApiKey] = useState('');
    const [model, setModel] = useState('');
    const [testStatus, setTestStatus] = useState({ state: 'idle', message: '' });
    const [saving, setSaving] = useState(false);
    const [recapThreshold, setRecapThreshold] = useState(3);

    useEffect(() => {
        loadSettings();
    }, []);

    async function loadSettings() {
        const savedProvider = await getSetting('ai_provider');
        const savedKey = await getSetting('ai_api_key');
        const savedModel = await getSetting('ai_model');
        const savedThreshold = await getSetting('recap_threshold_days');

        if (savedProvider) setProvider(savedProvider);
        if (savedKey) setApiKey(savedKey);
        if (savedModel) setModel(savedModel);
        if (savedThreshold) setRecapThreshold(savedThreshold);
    }

    const handleSave = useCallback(async () => {
        setSaving(true);
        try {
            await saveSetting('ai_provider', provider);
            await saveSetting('ai_api_key', apiKey);
            await saveSetting('ai_model', model || PROVIDERS[provider]?.defaultModel || '');
            await saveSetting('recap_threshold_days', recapThreshold);
            setTestStatus({ state: 'success', message: 'Settings saved!' });
        } catch (err) {
            setTestStatus({ state: 'error', message: `Failed to save: ${err.message}` });
        } finally {
            setSaving(false);
        }
    }, [provider, apiKey, model, recapThreshold]);

    const handleTest = useCallback(async () => {
        if (!apiKey) {
            setTestStatus({ state: 'error', message: 'Please enter an API key first' });
            return;
        }
        setTestStatus({ state: 'idle', message: 'Testing...' });
        const result = await testApiKey(provider, apiKey);
        setTestStatus({
            state: result.success ? 'success' : 'error',
            message: result.message,
        });
    }, [provider, apiKey]);

    const providerModels = {
        openai: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'],
        gemini: ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'],
        anthropic: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229'],
    };

    return (
        <div className="settings">
            <header className="settings-header">
                <button className="btn btn-ghost btn-icon" onClick={() => router.push('/')}>
                    ←
                </button>
                <h1 className="settings-title">Settings</h1>
                <div style={{ flex: 1 }} />
                <button className="btn btn-ghost btn-icon" onClick={toggleTheme}>
                    {theme === 'light' ? '🌙' : '☀️'}
                </button>
            </header>

            {/* AI Configuration */}
            <section className="settings-section">
                <h2 className="settings-section-title">AI Configuration</h2>
                <p className="settings-section-desc">
                    ReKindle uses your own AI API key for recap generation and other smart features.
                    Your key is stored locally and never sent to our servers.
                </p>

                <div className="settings-input-group">
                    <label className="settings-label">AI Provider</label>
                    <select
                        className="settings-select"
                        value={provider}
                        onChange={(e) => {
                            setProvider(e.target.value);
                            setModel('');
                        }}
                    >
                        {Object.entries(PROVIDERS).map(([key, p]) => (
                            <option key={key} value={key}>{p.name}</option>
                        ))}
                    </select>
                </div>

                <div className="settings-input-group">
                    <label className="settings-label">API Key</label>
                    <input
                        className="settings-input"
                        type="password"
                        placeholder={`Enter your ${PROVIDERS[provider]?.name} API key`}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                    />
                </div>

                <div className="settings-input-group">
                    <label className="settings-label">Model</label>
                    <select
                        className="settings-select"
                        value={model || PROVIDERS[provider]?.defaultModel || ''}
                        onChange={(e) => setModel(e.target.value)}
                    >
                        {(providerModels[provider] || []).map((m) => (
                            <option key={m} value={m}>{m}</option>
                        ))}
                    </select>
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-sm)', marginTop: 'var(--space-md)' }}>
                    <button className="btn btn-secondary" onClick={handleTest}>
                        Test Connection
                    </button>
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : 'Save Settings'}
                    </button>
                </div>

                {testStatus.message && (
                    <div className={`settings-key-status ${testStatus.state}`}>
                        <span>
                            {testStatus.state === 'success' ? '✓' : testStatus.state === 'error' ? '✗' : '○'}
                        </span>
                        <span>{testStatus.message}</span>
                    </div>
                )}
            </section>

            {/* Recap Settings */}
            <section className="settings-section">
                <h2 className="settings-section-title">Recap Settings</h2>
                <p className="settings-section-desc">
                    Configure when the "Where Were You?" recap should automatically appear.
                </p>

                <div className="settings-input-group">
                    <label className="settings-label">
                        Show recap after being away for (days)
                    </label>
                    <select
                        className="settings-select"
                        value={recapThreshold}
                        onChange={(e) => setRecapThreshold(Number(e.target.value))}
                    >
                        <option value={1}>1 day</option>
                        <option value={2}>2 days</option>
                        <option value={3}>3 days</option>
                        <option value={5}>5 days</option>
                        <option value={7}>1 week</option>
                        <option value={14}>2 weeks</option>
                    </select>
                </div>
            </section>

            {/* Theme */}
            <section className="settings-section">
                <h2 className="settings-section-title">Appearance</h2>
                <div className="settings-input-group">
                    <label className="settings-label">Theme</label>
                    <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                        <button
                            className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => { if (theme !== 'light') toggleTheme(); }}
                        >
                            ☀️ Light
                        </button>
                        <button
                            className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => { if (theme !== 'dark') toggleTheme(); }}
                        >
                            🌙 Dark
                        </button>
                    </div>
                </div>
            </section>

            {/* About */}
            <section className="settings-section" style={{ borderTop: '1px solid var(--border)', paddingTop: 'var(--space-xl)' }}>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>
                    <strong>ReKindle</strong> — An AI-powered e-reader for interrupted readers.
                    <br />
                    Your books and data are stored locally in your browser.
                </p>
            </section>
        </div>
    );
}
