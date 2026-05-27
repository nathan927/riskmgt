/**
 * API 配置管理模組
 * 支援多供應商 API 和 Google OAuth
 */

const ApiConfig = (function () {
    'use strict';

    // 供應商配置
    const PROVIDERS = {
        antigravity: {
            name: 'Antigravity (Google OAuth 登入)',
            baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
            requiresOAuth: true,
            requiresApiKey: false, // 不需要 API Key，只需 OAuth
            description: '通過 Google 帳號登入獲取 Antigravity 用量額度',
            models: [
                { id: 'claude-opus-4.5-thinking', name: 'Claude OPUS 4.5 Thinking', description: '深度推理，最適合報告生成' },
                { id: 'gemini-3-pro', name: 'Gemini 3 PRO', description: '最強大的 Gemini 模型' },
                { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', description: '快速高效' }
            ]
        },
        openrouter: {
            name: 'OpenRouter',
            baseUrl: 'https://openrouter.ai/api/v1',
            requiresApiKey: true,
            description: '統一 API 接口，支援多種模型',
            models: [
                { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
                { id: 'anthropic/claude-3-opus', name: 'Claude 3 Opus' },
                { id: 'google/gemini-pro-1.5', name: 'Gemini 1.5 Pro' },
                { id: 'openai/gpt-4o', name: 'GPT-4o' },
                { id: 'openai/gpt-4-turbo', name: 'GPT-4 Turbo' },
                { id: 'deepseek/deepseek-r1', name: 'DeepSeek R1' },
                { id: 'meta-llama/llama-3.1-405b-instruct', name: 'Llama 3.1 405B' }
            ]
        },
        gemini: {
            name: 'Google Gemini (API Key)',
            baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
            requiresApiKey: true,
            models: [
                { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
                { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
                { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' }
            ]
        },
        openai: {
            name: 'OpenAI',
            baseUrl: 'https://api.openai.com/v1',
            requiresApiKey: true,
            models: [
                { id: 'gpt-4o', name: 'GPT-4o' },
                { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
                { id: 'gpt-4', name: 'GPT-4' },
                { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' }
            ]
        },
        claude: {
            name: 'Anthropic Claude',
            baseUrl: 'https://api.anthropic.com/v1',
            requiresApiKey: true,
            models: [
                { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
                { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
                { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' }
            ]
        },
        deepseek: {
            name: 'DeepSeek',
            baseUrl: 'https://api.deepseek.com/v1',
            requiresApiKey: true,
            models: [
                { id: 'deepseek-chat', name: 'DeepSeek Chat' },
                { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner' }
            ]
        },
        nvidia: {
            name: 'NVIDIA NIM',
            baseUrl: 'https://integrate.api.nvidia.com/v1',
            requiresApiKey: true,
            description: 'NVIDIA AI 模型服務',
            models: []  // 用戶自由輸入
        },
        kimi: {
            name: 'KIMI (月之暗面)',
            baseUrl: 'https://api.moonshot.cn/v1',
            requiresApiKey: true,
            description: '月之暗面 KIMI 大模型',
            models: []
        },
        custom: {
            name: '自定義 API',
            baseUrl: '',  // 用戶輸入
            requiresApiKey: true,
            description: '自定義 OpenAI 兼容 API',
            models: []
        },
    };


    // ====== Google OAuth 透過 Antigravity Manager ======
    const ANTIGRAVITY_OAUTH_URL = 'http://127.0.0.1:42781/oauth/google';
    const ANTIGRAVITY_TOKEN_URL = 'http://127.0.0.1:42781/oauth/token';

    // 啟動 Google OAuth 登入流程
    async function startGoogleOAuth() {
        try {
            // 檢查 Antigravity Manager 是否運行
            const healthCheck = await fetch('http://127.0.0.1:42781/health', {
                method: 'GET',
                mode: 'cors'
            }).catch(() => null);

            if (!healthCheck || !healthCheck.ok) {
                // Antigravity Manager 未運行，顯示提示
                alert('請先啟動 Antigravity Manager 應用程式！\n\n' +
                    '如果尚未安裝，請從 https://antigravity.app 下載。\n\n' +
                    '啟動後請重新點擊「以 Google 帳戶登入」按鈕。');
                return false;
            }

            // 打開 Antigravity Manager 的 OAuth 視窗
            const oauthWindow = window.open(
                ANTIGRAVITY_OAUTH_URL + '?callback=' + encodeURIComponent(window.location.origin),
                'GoogleOAuth',
                'width=500,height=600'
            );

            // 監聽 OAuth 完成消息
            return new Promise((resolve) => {
                const messageHandler = async (event) => {
                    if (event.origin === 'http://127.0.0.1:42781' && event.data.type === 'oauth_complete') {
                        window.removeEventListener('message', messageHandler);

                        if (event.data.success) {
                            // 儲存 token
                            saveConfig({
                                oauthToken: event.data.access_token,
                                oauthRefreshToken: event.data.refresh_token,
                                oauthEmail: event.data.email || 'Google 用戶'
                            });
                            updateOAuthUI(true, event.data.email);
                            resolve(true);
                        } else {
                            alert('Google 登入失敗：' + (event.data.error || '未知錯誤'));
                            resolve(false);
                        }
                    }
                };

                window.addEventListener('message', messageHandler);

                // 5 分鐘超時
                setTimeout(() => {
                    window.removeEventListener('message', messageHandler);
                    if (oauthWindow && !oauthWindow.closed) {
                        oauthWindow.close();
                    }
                    resolve(false);
                }, 300000);
            });

        } catch (error) {
            console.error('OAuth 錯誤:', error);
            alert('OAuth 登入失敗，請確保 Antigravity Manager 正在運行。');
            return false;
        }
    }

    // 更新 OAuth UI 狀態
    function updateOAuthUI(connected, email = '') {
        const statusEl = document.getElementById('oauthStatus');
        const btnEl = document.getElementById('googleOAuthBtn');
        const disconnectBtn = document.getElementById('disconnectOAuth');

        if (statusEl) {
            if (connected) {
                statusEl.textContent = email || '已連接';
                statusEl.classList.add('connected');
                statusEl.classList.remove('disconnected');
            } else {
                statusEl.textContent = '未連接';
                statusEl.classList.remove('connected');
                statusEl.classList.add('disconnected');
            }
        }

        if (disconnectBtn) {
            disconnectBtn.style.display = connected ? 'inline-block' : 'none';
        }
    }

    // 代理配置 - 繞過香港區禁用
    const PROXY_CONFIG = {
        // 預設代理：本地 Antigravity Manager 服務
        defaultLocal: 'http://127.0.0.1:42781',
        // 備用代理列表
        backupProxies: [
            'http://127.0.0.1:8080',  // 通用本地代理
            'http://localhost:42781'   // Antigravity 備用端口
        ],
        // API 路由映射
        routes: {
            gemini: '/v1/chat/completions',      // OpenAI 兼容格式
            claude: '/v1/messages',               // Anthropic 格式
            native: '/v1beta/models'              // 直接 Gemini 格式
        }
    };

    // LocalStorage 鍵名
    const STORAGE_KEYS = {
        provider: 'riskMgr_apiProvider',
        model: 'riskMgr_apiModel',
        apiKey: 'riskMgr_apiKey',
        oauthToken: 'riskMgr_oauthToken',
        oauthRefreshToken: 'riskMgr_oauthRefreshToken',
        oauthEmail: 'riskMgr_oauthEmail',
        proxyUrl: 'riskMgr_proxyUrl',       // 自定義代理 URL
        useProxy: 'riskMgr_useProxy'         // 是否使用代理繞過
    };

    // 獲取已保存的配置
    function getConfig() {
        return {
            provider: localStorage.getItem(STORAGE_KEYS.provider) || '',
            model: localStorage.getItem(STORAGE_KEYS.model) || '',
            apiKey: localStorage.getItem(STORAGE_KEYS.apiKey) || '',
            oauthToken: localStorage.getItem(STORAGE_KEYS.oauthToken) || '',
            oauthRefreshToken: localStorage.getItem(STORAGE_KEYS.oauthRefreshToken) || '',
            oauthEmail: localStorage.getItem(STORAGE_KEYS.oauthEmail) || '',
            proxyUrl: localStorage.getItem(STORAGE_KEYS.proxyUrl) || PROXY_CONFIG.defaultLocal,
            useProxy: localStorage.getItem(STORAGE_KEYS.useProxy) !== 'false', // 預設啟用代理繞過
            customBaseUrl: localStorage.getItem('riskMgr_customBaseUrl') || ''
        };
    }

    // 保存配置
    function saveConfig(config) {
        if (config.provider !== undefined) localStorage.setItem(STORAGE_KEYS.provider, config.provider);
        if (config.model !== undefined) localStorage.setItem(STORAGE_KEYS.model, config.model);
        if (config.apiKey !== undefined) localStorage.setItem(STORAGE_KEYS.apiKey, config.apiKey);
        if (config.oauthToken !== undefined) localStorage.setItem(STORAGE_KEYS.oauthToken, config.oauthToken);
        if (config.oauthRefreshToken !== undefined) localStorage.setItem(STORAGE_KEYS.oauthRefreshToken, config.oauthRefreshToken);
        if (config.oauthEmail !== undefined) localStorage.setItem(STORAGE_KEYS.oauthEmail, config.oauthEmail);
        if (config.proxyUrl !== undefined) localStorage.setItem(STORAGE_KEYS.proxyUrl, config.proxyUrl);
        if (config.useProxy !== undefined) localStorage.setItem(STORAGE_KEYS.useProxy, config.useProxy.toString());
    }

    // 清除 OAuth 配置
    function clearOAuth() {
        localStorage.removeItem(STORAGE_KEYS.oauthToken);
        localStorage.removeItem(STORAGE_KEYS.oauthRefreshToken);
        localStorage.removeItem(STORAGE_KEYS.oauthEmail);
    }

    // 檢查是否已配置
    function isConfigured() {
        const config = getConfig();
        return config.provider && (config.apiKey || config.oauthRefreshToken);
    }

    // 檢查 OAuth 是否已連接
    function isOAuthConnected() {
        const config = getConfig();
        return !!config.oauthRefreshToken;
    }

    // 獲取供應商列表
    function getProviders() {
        return PROVIDERS;
    }

    // 獲取指定供應商的模型列表
    function getModels(providerId) {
        const provider = PROVIDERS[providerId];
        return provider ? provider.models : [];
    }

    // 測試 API 連接 - 真正測試所有供應商
    async function testConnection() {
        const config = getConfig();

        if (!config.provider) {
            return { success: false, message: '請先選擇 API 供應商' };
        }

        if (!config.apiKey && !config.oauthRefreshToken) {
            return { success: false, message: '請輸入 API Key 或連接 Google OAuth' };
        }

        try {
            const provider = PROVIDERS[config.provider];
            if (!provider) {
                return { success: false, message: '未知的供應商' };
            }

            // 根據供應商測試連接
            if (config.provider === 'gemini') {
                const response = await fetch(
                    `${provider.baseUrl}/models?key=${config.apiKey}`,
                    { method: 'GET' }
                );
                if (response.ok) {
                    return { success: true, message: 'Gemini API 連接成功' };
                } else {
                    const error = await response.json();
                    return { success: false, message: error.error?.message || '連接失敗' };
                }
            } else if (config.provider === 'openai') {
                const response = await fetch(
                    `${provider.baseUrl}/models`,
                    {
                        method: 'GET',
                        headers: { 'Authorization': `Bearer ${config.apiKey}` }
                    }
                );
                if (response.ok) {
                    return { success: true, message: 'OpenAI API 連接成功' };
                } else {
                    const error = await response.json();
                    return { success: false, message: error.error?.message || '連接失敗' };
                }
            } else if (config.provider === 'claude') {
                // Claude API 需要實際請求測試
                const response = await fetch(
                    'https://api.anthropic.com/v1/messages',
                    {
                        method: 'POST',
                        headers: {
                            'x-api-key': config.apiKey,
                            'anthropic-version': '2023-06-01',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            model: 'claude-3-haiku-20240307',
                            max_tokens: 10,
                            messages: [{ role: 'user', content: 'test' }]
                        })
                    }
                );
                if (response.ok) {
                    return { success: true, message: 'Claude API 連接成功' };
                } else {
                    const error = await response.json().catch(() => ({}));
                    return { success: false, message: error.error?.message || '連接失敗，請檢查 API Key' };
                }
            } else if (config.provider === 'deepseek') {
                const response = await fetch(
                    `${provider.baseUrl}/models`,
                    {
                        method: 'GET',
                        headers: { 'Authorization': `Bearer ${config.apiKey}` }
                    }
                );
                if (response.ok) {
                    return { success: true, message: 'DeepSeek API 連接成功' };
                } else {
                    return { success: false, message: '連接失敗，請檢查 API Key' };
                }
            } else if (config.provider === 'openrouter') {
                // OpenRouter 使用 /auth/key 端點驗證
                const response = await fetch(
                    'https://openrouter.ai/api/v1/auth/key',
                    {
                        method: 'GET',
                        headers: { 'Authorization': `Bearer ${config.apiKey}` }
                    }
                );
                if (response.ok) {
                    const data = await response.json();
                    return { success: true, message: `OpenRouter 連接成功！剩餘額度: $${data.data?.limit_remaining?.toFixed(2) || '未知'}` };
                } else {
                    return { success: false, message: 'OpenRouter API Key 無效' };
                }
            } else if (config.provider === 'nvidia') {
                // NVIDIA NIM 測試
                const response = await fetch(
                    'https://integrate.api.nvidia.com/v1/models',
                    {
                        method: 'GET',
                        headers: { 'Authorization': `Bearer ${config.apiKey}` }
                    }
                );
                if (response.ok) {
                    return { success: true, message: 'NVIDIA NIM API 連接成功' };
                } else {
                    return { success: false, message: 'NVIDIA API Key 無效' };
                }
            } else if (config.provider === 'kimi') {
                // KIMI/Moonshot 測試
                const response = await fetch(
                    'https://api.moonshot.cn/v1/models',
                    {
                        method: 'GET',
                        headers: { 'Authorization': `Bearer ${config.apiKey}` }
                    }
                );
                if (response.ok) {
                    return { success: true, message: 'KIMI API 連接成功' };
                } else {
                    return { success: false, message: 'KIMI API Key 無效' };
                }
            } else if (config.provider === 'custom') {
                // 自定義 API 測試
                if (!config.customApiUrl) {
                    return { success: false, message: '請輸入自定義 API 端點 URL' };
                }
                let testUrl = config.customApiUrl.trim();
                if (!testUrl.endsWith('/models')) {
                    testUrl = testUrl.replace(/\/$/, '') + '/models';
                }
                const response = await fetch(testUrl, {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${config.apiKey}` }
                });
                if (response.ok) {
                    return { success: true, message: '自定義 API 連接成功' };
                } else {
                    return { success: false, message: '自定義 API 連接失敗，請檢查 URL 和 Key' };
                }
            } else if (config.provider === 'antigravity') {
                // Antigravity 使用本地代理測試
                if (!config.oauthRefreshToken) {
                    return { success: false, message: '請先連接 Google OAuth' };
                }
                const proxyUrl = config.proxyUrl || 'http://127.0.0.1:42781';
                try {
                    const response = await fetch(`${proxyUrl}/health`, { method: 'GET' });
                    if (response.ok) {
                        return { success: true, message: 'Antigravity 代理連接成功' };
                    } else {
                        return { success: false, message: 'Antigravity Manager 未運行，請啟動應用程式' };
                    }
                } catch (e) {
                    return { success: false, message: 'Antigravity Manager 未運行，請啟動應用程式' };
                }
            }

            return { success: true, message: 'API 配置已保存' };
        } catch (error) {
            return { success: false, message: `連接錯誤: ${error.message}` };
        }
    }

    // 使用 refresh token 獲取 access token
    async function getAccessToken(refreshToken) {
        // Google OAuth token refresh endpoint
        const response = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type: 'refresh_token',
                refresh_token: refreshToken,
                client_id: '764086051850-6qr4p6gpi6hn506pt8ejuq83di341hur.apps.googleusercontent.com'
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error('OAuth token 刷新失敗: ' + (error.error_description || error.error));
        }

        const data = await response.json();
        return data.access_token;
    }

    // 調用 AI API 生成內容
    async function generateContent(prompt, systemPrompt = '') {
        const config = getConfig();

        if (!isConfigured()) {
            if (window.LogSheet) LogSheet.error('API', '未配置 API');
            throw new Error('請先配置 API');
        }

        const provider = PROVIDERS[config.provider];
        const model = config.model || provider.models[0].id;

        if (window.LogSheet) {
            LogSheet.logApiRequest(config.provider, `generateContent`, {
                model: model,
                promptLength: prompt?.length || 0,
                hasSystemPrompt: !!systemPrompt
            });
        }

        try {
            // Antigravity 使用 OAuth 認證
            if (config.provider === 'antigravity') {
                if (!config.oauthRefreshToken) {
                    throw new Error('請先連接 Google OAuth');
                }
                return await callAntigravityAPI(prompt, systemPrompt, model, config.oauthRefreshToken);
            } else if (config.provider === 'gemini') {
                return await callGeminiAPI(prompt, systemPrompt, model, config.apiKey);
            } else if (config.provider === 'openai') {
                return await callOpenAIAPI(prompt, systemPrompt, model, config.apiKey);
            } else if (config.provider === 'claude') {
                return await callClaudeAPI(prompt, systemPrompt, model, config.apiKey);
            } else if (config.provider === 'deepseek') {
                return await callDeepSeekAPI(prompt, systemPrompt, model, config.apiKey);
            } else if (config.provider === 'openrouter') {
                return await callOpenRouterAPI(prompt, systemPrompt, model, config.apiKey);
            } else if (config.provider === 'nvidia') {
                return await callNvidiaAPI(prompt, systemPrompt, model, config.apiKey);
            } else if (config.provider === 'kimi') {
                return await callKimiAPI(prompt, systemPrompt, model, config.apiKey);
            } else if (config.provider === 'custom') {
                return await callCustomAPI(prompt, systemPrompt, model, config.apiKey, config.customApiUrl);
            }
            throw new Error('不支援的供應商');
        } catch (error) {
            console.error('API 調用失敗:', error);
            throw error;
        }
    }

    // Antigravity API 調用（通過 OAuth，支援代理繞過區域限制）
    async function callAntigravityAPI(prompt, systemPrompt, model, refreshToken) {
        const config = getConfig();

        // 優先嘗試使用本地 Antigravity 代理繞過區域限制
        if (config.useProxy || shouldUseProxy()) {
            try {
                const result = await callViaAntigravityProxy(prompt, systemPrompt, model, refreshToken, config.proxyUrl);
                console.log('透過 Antigravity 代理成功調用 API');
                return result;
            } catch (proxyError) {
                console.warn('代理調用失敗，嘗試直接調用:', proxyError.message);
                // 回退到直接調用
            }
        }

        // 直接調用（可能受區域限制）
        const accessToken = await getAccessToken(refreshToken);
        return await callGeminiDirectly(prompt, systemPrompt, model, accessToken);
    }

    // 檢測是否應該使用代理（自動檢測香港 IP）
    function shouldUseProxy() {
        // 簡單的區域檢測 - 可擴展為更複雜的邏輯
        return true; // 默認啟用代理以確保香港用戶可用
    }

    // 通過 Antigravity 本地代理調用
    async function callViaAntigravityProxy(prompt, systemPrompt, model, refreshToken, proxyUrl) {
        // Antigravity 使用 OpenAI 兼容格式
        const url = `${proxyUrl}/v1/chat/completions`;

        // 構建 OpenAI 兼容格式的請求
        const messages = [];
        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        // 模型映射：將用戶選擇的模型映射到 Antigravity 支援的模型 ID
        const modelMapping = {
            'gemini-3-pro': 'gemini-3-pro-high',          // 高性能模式
            'claude-opus-4.5-thinking': 'claude-3-opus', // OPUS 模型
            'gemini-2.0-flash': 'gemini-2.0-flash'       // Flash 模型
        };
        const mappedModel = modelMapping[model] || model;

        const body = {
            model: mappedModel,
            messages: messages,
            max_tokens: 8192,
            stream: false
        };

        // 使用 refresh token 作為 Bearer token（Antigravity 格式）
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${refreshToken}`
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Antigravity 代理請求失敗: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
    }

    // 直接調用 Gemini API（無代理）
    async function callGeminiDirectly(prompt, systemPrompt, model, accessToken) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

        const body = {
            contents: [{ parts: [{ text: prompt }] }]
        };

        if (systemPrompt) {
            body.systemInstruction = { parts: [{ text: systemPrompt }] };
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const error = await response.json();
            // 檢查是否為區域限制錯誤
            if (error.error?.message?.includes('not available') ||
                error.error?.message?.includes('region') ||
                error.error?.code === 403) {
                throw new Error('區域受限，請使用 Antigravity 代理繞過');
            }
            throw new Error(error.error?.message || 'Gemini API 請求失敗');
        }

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    // Gemini API 調用
    async function callGeminiAPI(prompt, systemPrompt, model, apiKey) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        const body = {
            contents: [{ parts: [{ text: prompt }] }]
        };

        if (systemPrompt) {
            body.systemInstruction = { parts: [{ text: systemPrompt }] };
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Gemini API 請求失敗');
        }

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    // OpenAI API 調用
    async function callOpenAIAPI(prompt, systemPrompt, model, apiKey) {
        const url = 'https://api.openai.com/v1/chat/completions';

        const messages = [];
        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({ model, messages })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'OpenAI API 請求失敗');
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
    }

    // Claude API 調用
    async function callClaudeAPI(prompt, systemPrompt, model, apiKey) {
        const url = 'https://api.anthropic.com/v1/messages';

        const body = {
            model,
            max_tokens: 4096,
            messages: [{ role: 'user', content: prompt }]
        };

        if (systemPrompt) {
            body.system = systemPrompt;
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Claude API 請求失敗');
        }

        const data = await response.json();
        return data.content?.[0]?.text || '';
    }

    // DeepSeek API 調用
    async function callDeepSeekAPI(prompt, systemPrompt, model, apiKey) {
        const url = 'https://api.deepseek.com/v1/chat/completions';

        const messages = [];
        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({ model, messages })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'DeepSeek API 請求失敗');
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
    }

    // OpenRouter API 調用 (統一接口，支援多種模型)
    async function callOpenRouterAPI(prompt, systemPrompt, model, apiKey) {
        const url = 'https://openrouter.ai/api/v1/chat/completions';

        const messages = [];
        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'HTTP-Referer': window.location.origin, // OpenRouter 需要 Referer
                'X-Title': 'Risk Assessment Generator'
            },
            body: JSON.stringify({
                model,
                messages,
                max_tokens: 4096
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'OpenRouter API 請求失敗');
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
    }

    // NVIDIA NIM API 調用（OpenAI 兼容格式）
    async function callNvidiaAPI(prompt, systemPrompt, model, apiKey) {
        const config = getConfig();
        // 使用自定義 Base URL（如果有設定），否則使用默認
        const baseUrl = config.customBaseUrl || 'https://integrate.api.nvidia.com/v1';
        const url = baseUrl.replace(/\/$/, '') + '/chat/completions';

        const messages = [];
        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        if (window.LogSheet) {
            LogSheet.logApiRequest('nvidia', url, { model, messagesCount: messages.length });
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || 'meta/llama-3.1-405b-instruct',
                messages: messages,
                max_tokens: 8192,
                temperature: 0.7
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            if (window.LogSheet) {
                LogSheet.logApiError('nvidia', { status: response.status, error: errorData });
            }
            throw new Error(`NVIDIA API 錯誤: ${response.status} - ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        if (window.LogSheet) {
            LogSheet.logApiResponse('nvidia', response.status, 'Success');
        }
        return data.choices[0].message.content;
    }

    // KIMI (月之暗面) API 調用（OpenAI 兼容格式）
    async function callKimiAPI(prompt, systemPrompt, model, apiKey) {
        const url = 'https://api.moonshot.cn/v1/chat/completions';

        const messages = [];
        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || 'moonshot-v1-8k',
                messages: messages,
                max_tokens: 8192,
                temperature: 0.7
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`KIMI API 錯誤: ${response.status} - ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    // 自定義 API 調用（OpenAI 兼容格式）
    async function callCustomAPI(prompt, systemPrompt, model, apiKey, customUrl) {
        if (!customUrl) {
            throw new Error('請設定自定義 API 端點 URL');
        }

        // 確保 URL 以 /chat/completions 結尾
        let url = customUrl.trim();
        if (!url.endsWith('/chat/completions')) {
            url = url.replace(/\/$/, '') + '/chat/completions';
        }

        const messages = [];
        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || 'default',
                messages: messages,
                max_tokens: 8192,
                temperature: 0.7
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`自定義 API 錯誤: ${response.status} - ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    // 初始化 UI 綁定
    function initUI() {
        // API 設定面板切換
        const toggleBtn = document.getElementById('toggleApiSettings');
        const panel = document.getElementById('apiSettingsPanel');

        if (toggleBtn && panel) {
            toggleBtn.addEventListener('click', () => {
                panel.classList.toggle('hidden');
                toggleBtn.querySelector('span').textContent =
                    panel.classList.contains('hidden') ? '⚙️ API 設定' : '⚙️ 收起設定';
            });
        }

        // 供應商選擇
        const providerSelect = document.getElementById('apiProvider');
        const modelSelect = document.getElementById('apiModel');

        if (providerSelect && modelSelect) {
            providerSelect.addEventListener('change', () => {
                const providerId = providerSelect.value;
                const models = getModels(providerId);

                modelSelect.innerHTML = models.length
                    ? models.map(m => `<option value="${m.id}">${m.name}</option>`).join('')
                    : '<option value="">請先選擇供應商</option>';
            });
        }

        // API Key 顯示切換
        const apiKeyInput = document.getElementById('apiKey');
        const toggleVisibility = document.getElementById('toggleApiKeyVisibility');

        if (apiKeyInput && toggleVisibility) {
            toggleVisibility.addEventListener('click', () => {
                apiKeyInput.type = apiKeyInput.type === 'password' ? 'text' : 'password';
                toggleVisibility.textContent = apiKeyInput.type === 'password' ? '👁️' : '🙈';
            });
        }

        // 保存設定
        const saveBtn = document.getElementById('saveApiSettings');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                const config = {
                    provider: document.getElementById('apiProvider')?.value || '',
                    model: document.getElementById('apiModel')?.value || '',
                    apiKey: document.getElementById('apiKey')?.value || '',
                    useProxy: document.getElementById('useProxyToggle')?.checked || false,
                    proxyUrl: document.getElementById('proxyUrl')?.value || PROXY_CONFIG.defaultLocal
                };
                saveConfig(config);
                updateStatus();
                alert('設定已保存');
            });
        }

        // 代理繞過設定
        const proxyToggle = document.getElementById('useProxyToggle');
        const proxyUrlRow = document.getElementById('proxyUrlRow');
        const proxyUrlInput = document.getElementById('proxyUrl');

        if (proxyToggle && proxyUrlRow) {
            // 初始化代理設定顯示
            const config = getConfig();
            proxyToggle.checked = config.useProxy;
            if (proxyUrlInput) {
                proxyUrlInput.value = config.proxyUrl;
            }
            proxyUrlRow.style.display = config.useProxy ? 'block' : 'none';

            proxyToggle.addEventListener('change', () => {
                proxyUrlRow.style.display = proxyToggle.checked ? 'block' : 'none';
                updateProxyStatus();
            });
        }

        // 測試連接
        const testBtn = document.getElementById('testApiConnection');
        if (testBtn) {
            testBtn.addEventListener('click', async () => {
                testBtn.disabled = true;
                testBtn.textContent = '測試中...';

                const result = await testConnection();
                alert(result.message);

                testBtn.disabled = false;
                testBtn.textContent = '測試連接';
            });
        }

        // Google OAuth 按鈕
        const googleBtn = document.getElementById('googleOAuthBtn');
        if (googleBtn) {
            googleBtn.addEventListener('click', () => {
                // 顯示 OAuth token 輸入對話框
                const token = prompt('請輸入 Google OAuth Refresh Token:');
                const email = prompt('請輸入關聯的 Email 地址:');

                if (token && email) {
                    saveConfig({
                        oauthRefreshToken: token,
                        oauthEmail: email
                    });
                    updateStatus();
                    alert('Google OAuth 已連接');
                }
            });
        }

        // 解除 OAuth 連接
        const disconnectBtn = document.getElementById('disconnectOAuth');
        if (disconnectBtn) {
            disconnectBtn.addEventListener('click', () => {
                if (confirm('確定要解除 Google OAuth 連接嗎？')) {
                    clearOAuth();
                    updateStatus();
                    alert('已解除連接');
                }
            });
        }

        // 載入已保存的配置
        loadSavedConfig();
        updateStatus();
    }

    // 載入已保存的配置到 UI
    function loadSavedConfig() {
        const config = getConfig();

        const providerSelect = document.getElementById('apiProvider');
        const modelSelect = document.getElementById('apiModel');
        const apiKeyInput = document.getElementById('apiKey');

        if (providerSelect && config.provider) {
            providerSelect.value = config.provider;

            // 觸發模型列表更新
            const models = getModels(config.provider);
            if (modelSelect && models.length) {
                modelSelect.innerHTML = models.map(m =>
                    `<option value="${m.id}"${m.id === config.model ? ' selected' : ''}>${m.name}</option>`
                ).join('');
            }
        }

        if (apiKeyInput && config.apiKey) {
            apiKeyInput.value = config.apiKey;
        }
    }

    // 更新狀態顯示
    function updateStatus() {
        const apiStatus = document.getElementById('apiStatus');
        const oauthStatus = document.getElementById('oauthStatus');

        if (apiStatus) {
            if (isConfigured()) {
                apiStatus.textContent = '已配置';
                apiStatus.classList.add('connected');
            } else {
                apiStatus.textContent = '未配置';
                apiStatus.classList.remove('connected');
            }
        }

        if (oauthStatus) {
            const config = getConfig();
            if (isOAuthConnected()) {
                oauthStatus.textContent = config.oauthEmail || '已連接';
                oauthStatus.classList.add('connected');
            } else {
                oauthStatus.textContent = '未連接';
                oauthStatus.classList.remove('connected');
            }
        }

        updateProxyStatus();
    }

    // 更新代理狀態顯示
    function updateProxyStatus() {
        const proxyStatus = document.getElementById('proxyStatus');
        const config = getConfig();

        if (proxyStatus) {
            if (config.useProxy) {
                proxyStatus.textContent = '已啟用';
                proxyStatus.classList.add('connected');
            } else {
                proxyStatus.textContent = '未啟用';
                proxyStatus.classList.remove('connected');
            }
        }
    }

    // 公開 API
    return {
        getConfig,
        saveConfig,
        clearOAuth,
        isConfigured,
        isOAuthConnected,
        getProviders,
        getModels,
        testConnection,
        generateContent,
        initUI,
        updateStatus
    };
})();

// 頁面載入時初始化
document.addEventListener('DOMContentLoaded', () => {
    ApiConfig.initUI();
});
