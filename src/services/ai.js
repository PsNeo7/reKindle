/**
 * ReKindle — BYOK AI Service
 * Makes GenAI calls using the user's own API keys.
 * Supports OpenAI, Google Gemini, and Anthropic.
 */

import { getSetting } from './storage';

const PROVIDERS = {
    openai: {
        name: 'OpenAI',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        defaultModel: 'gpt-4o-mini',
        buildHeaders: (key) => ({
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${key}`,
        }),
        buildBody: (model, messages) => ({
            model,
            messages,
            temperature: 0.7,
            max_tokens: 1024,
        }),
        parseResponse: (data) => data.choices?.[0]?.message?.content || '',
    },
    gemini: {
        name: 'Google Gemini',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
        defaultModel: 'gemini-2.0-flash',
        buildHeaders: () => ({
            'Content-Type': 'application/json',
        }),
        buildBody: (model, messages) => ({
            contents: messages.map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
            })),
        }),
        buildEndpoint: (endpoint, model, key) =>
            endpoint.replace('{model}', model) + `?key=${key}`,
        parseResponse: (data) =>
            data.candidates?.[0]?.content?.parts?.[0]?.text || '',
    },
    anthropic: {
        name: 'Anthropic',
        endpoint: 'https://api.anthropic.com/v1/messages',
        defaultModel: 'claude-sonnet-4-20250514',
        buildHeaders: (key) => ({
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
        }),
        buildBody: (model, messages) => ({
            model,
            max_tokens: 1024,
            messages: messages.filter((m) => m.role !== 'system'),
            system: messages.find((m) => m.role === 'system')?.content || '',
        }),
        parseResponse: (data) => data.content?.[0]?.text || '',
    },
};

/**
 * Get the configured AI provider and API key
 */
export async function getAIConfig() {
    const provider = (await getSetting('ai_provider')) || 'openai';
    const apiKey = await getSetting('ai_api_key');
    const model = await getSetting('ai_model');
    return { provider, apiKey, model };
}

/**
 * Test if an API key is valid by making a minimal request
 */
export async function testApiKey(provider, apiKey) {
    try {
        const result = await callAI(
            [
                { role: 'system', content: 'Reply with exactly: OK' },
                { role: 'user', content: 'Test' },
            ],
            { provider, apiKey }
        );
        return { success: true, message: 'API key is valid' };
    } catch (error) {
        return { success: false, message: error.message };
    }
}

/**
 * Call the AI provider with messages
 */
export async function callAI(messages, overrides = {}) {
    const config = await getAIConfig();
    const provider = overrides.provider || config.provider;
    const apiKey = overrides.apiKey || config.apiKey;
    const providerConfig = PROVIDERS[provider];

    if (!providerConfig) {
        throw new Error(`Unknown AI provider: ${provider}`);
    }

    if (!apiKey) {
        throw new Error('No API key configured. Please add your API key in Settings.');
    }

    const model = overrides.model || config.model || providerConfig.defaultModel;
    let endpoint = providerConfig.endpoint;

    if (providerConfig.buildEndpoint) {
        endpoint = providerConfig.buildEndpoint(endpoint, model, apiKey);
    }

    const headers = providerConfig.buildHeaders(apiKey);
    const body = providerConfig.buildBody(model, messages);

    const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(
            error.error?.message || `API error: ${response.status} ${response.statusText}`
        );
    }

    const data = await response.json();
    return providerConfig.parseResponse(data);
}

/**
 * Generate a recap of the story so far
 */
export async function generateRecap(textContent, depth = 'quick') {
    const depthInstructions = {
        quick: 'Provide a 2-3 sentence recap of the key events so far. Be concise.',
        moderate:
            'Provide a paragraph-length recap covering main plot points, key characters, and the current situation.',
        detailed:
            'Provide a detailed chapter-by-chapter summary of the story so far, covering all major events, character developments, and the current narrative direction.',
    };

    const messages = [
        {
            role: 'system',
            content: `You are a helpful reading assistant for an e-reader app called ReKindle. Your job is to help readers who have taken a break from reading to quickly recall where they left off.

Rules:
- Only summarize what is in the provided text — never spoil future events
- Focus on plot progression, character relationships, and the current situation
- Write in present tense ("The story follows...")
- Be engaging but concise
- Do not add any meta-commentary or suggestions`,
        },
        {
            role: 'user',
            content: `Here is the text I've read so far from a book. ${depthInstructions[depth]}

---
${textContent.slice(-15000)}
---

Please provide the recap:`,
        },
    ];

    return callAI(messages);
}

export { PROVIDERS };
