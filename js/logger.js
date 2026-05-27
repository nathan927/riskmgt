/**
 * LogSheet Pro - 專業級日誌系統
 * 完整記錄所有 API 調用、JSON 交換、報告生成流程
 * @version 2.0.0
 */

(function () {
    'use strict';

    // 配置
    const CONFIG = {
        MAX_LOGS: 5000,
        MAX_BODY_SIZE: 50000,
        REDACT_KEYS: ['authorization', 'api-key', 'apikey', 'password', 'token', 'secret'],
        STORAGE_KEY: 'logsheet_logs',
        AUTO_SAVE_INTERVAL: 5000
    };

    // 日誌存儲
    let logs = [];
    let correlationCounter = 0;
    let isViewerOpen = false;

    /**
     * 生成唯一 ID
     */
    function generateId() {
        return 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 生成關聯 ID
     */
    function generateCorrelationId() {
        return 'req_' + Date.now() + '_' + (++correlationCounter);
    }

    /**
     * 格式化時間戳
     */
    function formatTimestamp(date) {
        const d = date || new Date();
        const pad = n => n.toString().padStart(2, '0');
        const ms = d.getMilliseconds().toString().padStart(3, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
            `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${ms}`;
    }

    /**
     * 脫敏處理
     */
    function redactSensitive(obj, depth = 0) {
        if (depth > 10) return '[MAX_DEPTH]';
        if (obj === null || obj === undefined) return obj;
        if (typeof obj === 'string') {
            // 脫敏 API keys
            if (obj.match(/^(sk-|Bearer |key-)/i)) {
                return obj.substring(0, 10) + '***REDACTED***';
            }
            return obj;
        }
        if (typeof obj !== 'object') return obj;
        if (Array.isArray(obj)) {
            return obj.map(item => redactSensitive(item, depth + 1));
        }

        const result = {};
        for (const key of Object.keys(obj)) {
            const lowerKey = key.toLowerCase();
            if (CONFIG.REDACT_KEYS.some(k => lowerKey.includes(k))) {
                result[key] = '***REDACTED***';
            } else {
                result[key] = redactSensitive(obj[key], depth + 1);
            }
        }
        return result;
    }

    /**
     * 安全解析 JSON
     */
    function safeParseJSON(str) {
        if (!str) return null;
        if (typeof str !== 'string') return str;
        try {
            return JSON.parse(str);
        } catch {
            return str.length > 500 ? str.substring(0, 500) + '...[TRUNCATED]' : str;
        }
    }

    /**
     * 截斷大型內容
     */
    function truncateContent(content, maxSize = CONFIG.MAX_BODY_SIZE) {
        if (!content) return content;
        const str = typeof content === 'string' ? content : JSON.stringify(content);
        if (str.length <= maxSize) return content;
        return {
            _truncated: true,
            _originalSize: str.length,
            _preview: str.substring(0, maxSize) + '...'
        };
    }

    /**
     * 核心日誌記錄函數
     */
    function log(level, category, action, data, correlationId = null) {
        const entry = {
            id: generateId(),
            timestamp: formatTimestamp(),
            level: level,
            category: category,
            action: action,
            data: redactSensitive(truncateContent(data)),
            correlationId: correlationId,
            url: window.location.href,
            page: document.title
        };

        logs.push(entry);

        // 限制日誌數量
        if (logs.length > CONFIG.MAX_LOGS) {
            logs = logs.slice(-CONFIG.MAX_LOGS);
        }

        // 更新查看器
        if (isViewerOpen && window.LogSheetViewer) {
            window.LogSheetViewer.appendLog(entry);
        }

        // Console 輸出
        const consoleMethod = level === 'ERROR' ? 'error' : level === 'WARN' ? 'warn' : 'log';
        console[consoleMethod](`[${entry.timestamp}] [${level}] [${category}] ${action}`, data);

        return entry;
    }

    /**
     * 攔截 fetch API
     */
    const originalFetch = window.fetch;
    window.fetch = async function (url, options = {}) {
        const correlationId = generateCorrelationId();
        const startTime = performance.now();
        const urlStr = typeof url === 'string' ? url : url.url || url.toString();

        // 記錄請求
        let requestBody = null;
        if (options.body) {
            requestBody = safeParseJSON(options.body);
        }

        log('API', 'FETCH', 'REQUEST', {
            url: urlStr,
            method: options.method || 'GET',
            headers: options.headers ? Object.fromEntries(
                options.headers instanceof Headers
                    ? options.headers.entries()
                    : Object.entries(options.headers)
            ) : {},
            body: requestBody,
            mode: options.mode,
            credentials: options.credentials
        }, correlationId);

        try {
            const response = await originalFetch.apply(this, arguments);
            const duration = Math.round(performance.now() - startTime);

            // 克隆響應以讀取 body
            const clonedResponse = response.clone();
            let responseBody = null;

            try {
                const contentType = response.headers.get('content-type') || '';
                if (contentType.includes('application/json')) {
                    responseBody = await clonedResponse.json();
                } else if (contentType.includes('text')) {
                    responseBody = await clonedResponse.text();
                } else {
                    responseBody = '[BINARY_DATA]';
                }
            } catch (e) {
                responseBody = '[PARSE_ERROR: ' + e.message + ']';
            }

            // 記錄響應
            log('API', 'FETCH', 'RESPONSE', {
                url: urlStr,
                status: response.status,
                statusText: response.statusText,
                headers: Object.fromEntries(response.headers.entries()),
                body: responseBody,
                duration: duration + 'ms',
                ok: response.ok
            }, correlationId);

            return response;

        } catch (error) {
            const duration = Math.round(performance.now() - startTime);

            log('ERROR', 'FETCH', 'FAILED', {
                url: urlStr,
                error: error.message,
                stack: error.stack,
                duration: duration + 'ms'
            }, correlationId);

            throw error;
        }
    };

    /**
     * 攔截 XMLHttpRequest
     */
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;
    const originalXHRSetHeader = XMLHttpRequest.prototype.setRequestHeader;

    XMLHttpRequest.prototype.open = function (method, url, async, user, password) {
        this._logData = {
            method: method,
            url: url,
            correlationId: generateCorrelationId(),
            headers: {},
            startTime: null
        };
        return originalXHROpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
        if (this._logData) {
            this._logData.headers[name] = value;
        }
        return originalXHRSetHeader.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function (body) {
        if (this._logData) {
            this._logData.startTime = performance.now();
            this._logData.body = safeParseJSON(body);

            log('API', 'XHR', 'REQUEST', {
                url: this._logData.url,
                method: this._logData.method,
                headers: this._logData.headers,
                body: this._logData.body
            }, this._logData.correlationId);

            const xhr = this;
            const correlationId = this._logData.correlationId;
            const startTime = this._logData.startTime;

            this.addEventListener('load', function () {
                const duration = Math.round(performance.now() - startTime);
                log('API', 'XHR', 'RESPONSE', {
                    url: xhr._logData.url,
                    status: xhr.status,
                    statusText: xhr.statusText,
                    responseType: xhr.responseType,
                    response: safeParseJSON(xhr.responseText || xhr.response),
                    duration: duration + 'ms'
                }, correlationId);
            });

            this.addEventListener('error', function () {
                const duration = Math.round(performance.now() - startTime);
                log('ERROR', 'XHR', 'FAILED', {
                    url: xhr._logData.url,
                    status: xhr.status,
                    duration: duration + 'ms'
                }, correlationId);
            });
        }

        return originalXHRSend.apply(this, arguments);
    };

    /**
     * 攔截 localStorage
     */
    const originalSetItem = Storage.prototype.setItem;
    const originalGetItem = Storage.prototype.getItem;
    const originalRemoveItem = Storage.prototype.removeItem;

    Storage.prototype.setItem = function (key, value) {
        // 避免記錄自己的日誌
        if (key !== CONFIG.STORAGE_KEY) {
            log('STORAGE', 'LOCAL', 'SET', {
                key: key,
                value: safeParseJSON(value),
                size: value ? value.length : 0
            });
        }
        return originalSetItem.apply(this, arguments);
    };

    Storage.prototype.getItem = function (key) {
        const result = originalGetItem.apply(this, arguments);
        if (key !== CONFIG.STORAGE_KEY) {
            log('STORAGE', 'LOCAL', 'GET', {
                key: key,
                found: result !== null,
                size: result ? result.length : 0
            });
        }
        return result;
    };

    Storage.prototype.removeItem = function (key) {
        if (key !== CONFIG.STORAGE_KEY) {
            log('STORAGE', 'LOCAL', 'REMOVE', { key: key });
        }
        return originalRemoveItem.apply(this, arguments);
    };

    /**
     * 攔截 postMessage
     */
    const originalPostMessage = window.postMessage;
    window.postMessage = function (message, targetOrigin, transfer) {
        log('MESSAGE', 'POST', 'SEND', {
            message: message,
            targetOrigin: targetOrigin
        });
        return originalPostMessage.apply(this, arguments);
    };

    window.addEventListener('message', function (event) {
        log('MESSAGE', 'POST', 'RECEIVE', {
            origin: event.origin,
            data: event.data,
            source: event.source ? 'Window' : 'Unknown'
        });
    });

    /**
     * 攔截 console.error
     */
    const originalConsoleError = console.error;
    console.error = function (...args) {
        log('ERROR', 'CONSOLE', 'ERROR', {
            arguments: args.map(arg => {
                if (arg instanceof Error) {
                    return { message: arg.message, stack: arg.stack };
                }
                return arg;
            })
        });
        return originalConsoleError.apply(this, args);
    };

    /**
     * 全局錯誤捕獲
     */
    window.addEventListener('error', function (event) {
        log('ERROR', 'GLOBAL', 'UNCAUGHT', {
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            error: event.error ? { message: event.error.message, stack: event.error.stack } : null
        });
    });

    window.addEventListener('unhandledrejection', function (event) {
        log('ERROR', 'GLOBAL', 'UNHANDLED_REJECTION', {
            reason: event.reason ? (event.reason.message || event.reason) : 'Unknown'
        });
    });

    /**
     * 公開 API
     */
    window.LogSheet = {
        // 基本日誌方法
        info: (category, action, data) => log('INFO', category, action, data),
        warn: (category, action, data) => log('WARN', category, action, data),
        error: (category, action, data) => log('ERROR', category, action, data),
        action: (category, action, data) => log('ACTION', category, action, data),
        api: (category, action, data, correlationId) => log('API', category, action, data, correlationId),

        // 步驟追蹤
        step: (stepName, status, details) => log('STEP', 'WORKFLOW', stepName, { status, ...details }),

        // 獲取所有日誌
        getLogs: () => [...logs],

        // 獲取過濾後的日誌
        getFilteredLogs: (filter = {}) => {
            return logs.filter(entry => {
                if (filter.level && entry.level !== filter.level) return false;
                if (filter.category && entry.category !== filter.category) return false;
                if (filter.correlationId && entry.correlationId !== filter.correlationId) return false;
                if (filter.search) {
                    const searchStr = JSON.stringify(entry).toLowerCase();
                    if (!searchStr.includes(filter.search.toLowerCase())) return false;
                }
                return true;
            });
        },

        // 清除日誌
        clear: () => {
            logs = [];
            log('SYSTEM', 'LOGSHEET', 'CLEARED', { timestamp: new Date().toISOString() });
        },

        // 導出日誌
        export: (filename) => {
            const exportData = {
                exportTime: formatTimestamp(),
                browser: navigator.userAgent,
                page: window.location.href,
                totalLogs: logs.length,
                logs: logs
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename || `logsheet_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
            a.click();
            URL.revokeObjectURL(url);

            log('SYSTEM', 'LOGSHEET', 'EXPORTED', { filename: a.download, count: logs.length });
        },

        // 導出為文本格式
        exportText: (filename) => {
            const lines = [
                '='.repeat(60),
                '貸後智庫 LogSheet Pro - 完整操作日誌',
                '='.repeat(60),
                `導出時間: ${formatTimestamp()}`,
                `瀏覽器: ${navigator.userAgent}`,
                `頁面: ${window.location.href}`,
                `總記錄數: ${logs.length}`,
                '='.repeat(60),
                ''
            ];

            logs.forEach(entry => {
                lines.push(`[${entry.timestamp}] [${entry.level}] [${entry.category}] ${entry.action}`);
                if (entry.correlationId) {
                    lines.push(`    CorrelationId: ${entry.correlationId}`);
                }
                if (entry.data) {
                    lines.push(`    Data: ${JSON.stringify(entry.data, null, 6).split('\n').join('\n    ')}`);
                }
                lines.push('');
            });

            const blob = new Blob([lines.join('\n')], { type: 'text/plain; charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename || `logsheet_${new Date().toISOString().replace(/[:.]/g, '-')}.txt`;
            a.click();
            URL.revokeObjectURL(url);
        },

        // 設置查看器狀態
        setViewerOpen: (open) => { isViewerOpen = open; },

        // 獲取統計信息
        getStats: () => {
            const stats = {
                total: logs.length,
                byLevel: {},
                byCategory: {},
                apiCalls: 0,
                errors: 0
            };

            logs.forEach(entry => {
                stats.byLevel[entry.level] = (stats.byLevel[entry.level] || 0) + 1;
                stats.byCategory[entry.category] = (stats.byCategory[entry.category] || 0) + 1;
                if (entry.category === 'FETCH' || entry.category === 'XHR') stats.apiCalls++;
                if (entry.level === 'ERROR') stats.errors++;
            });

            return stats;
        }
    };

    // 初始化日誌
    log('SYSTEM', 'LOGSHEET', 'INITIALIZED', {
        version: '2.0.0',
        userAgent: navigator.userAgent,
        url: window.location.href,
        timestamp: new Date().toISOString(),
        features: ['fetch_intercept', 'xhr_intercept', 'storage_track', 'postmessage_track', 'error_capture']
    });

})();
