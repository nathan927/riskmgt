/**
 * LogSheet Viewer - 半畫面日誌查看器
 * 實時顯示所有日誌，支持過濾、搜索、導出
 * @version 2.0.0
 */

(function () {
    'use strict';

    let viewerElement = null;
    let logContainer = null;
    let isMinimized = false;
    let autoScroll = true;
    let currentFilter = { level: '', category: '', search: '' };

    /**
     * 創建查看器 HTML
     */
    function createViewer() {
        const viewer = document.createElement('div');
        viewer.id = 'logsheet-viewer';
        viewer.innerHTML = `
            <div class="lsv-header">
                <div class="lsv-title">
                    <span class="lsv-icon">📋</span>
                    <span>LogSheet Pro</span>
                    <span class="lsv-badge" id="lsv-count">0</span>
                </div>
                <div class="lsv-controls">
                    <button class="lsv-btn" id="lsv-clear" title="清除日誌">🗑️</button>
                    <button class="lsv-btn" id="lsv-export-json" title="導出 JSON">📤</button>
                    <button class="lsv-btn" id="lsv-export-txt" title="導出 TXT">📄</button>
                    <button class="lsv-btn" id="lsv-autoscroll" title="自動滾動">⬇️</button>
                    <button class="lsv-btn" id="lsv-minimize" title="最小化">➖</button>
                    <button class="lsv-btn" id="lsv-close" title="關閉">✖️</button>
                </div>
            </div>
            <div class="lsv-toolbar">
                <select id="lsv-filter-level" class="lsv-select">
                    <option value="">所有級別</option>
                    <option value="INFO">INFO</option>
                    <option value="WARN">WARN</option>
                    <option value="ERROR">ERROR</option>
                    <option value="API">API</option>
                    <option value="ACTION">ACTION</option>
                    <option value="STORAGE">STORAGE</option>
                    <option value="MESSAGE">MESSAGE</option>
                    <option value="STEP">STEP</option>
                    <option value="SYSTEM">SYSTEM</option>
                </select>
                <select id="lsv-filter-category" class="lsv-select">
                    <option value="">所有類別</option>
                    <option value="FETCH">FETCH</option>
                    <option value="XHR">XHR</option>
                    <option value="LOCAL">STORAGE</option>
                    <option value="POST">MESSAGE</option>
                    <option value="CONSOLE">CONSOLE</option>
                    <option value="GLOBAL">ERROR</option>
                    <option value="WORKFLOW">WORKFLOW</option>
                </select>
                <input type="text" id="lsv-search" class="lsv-input" placeholder="搜索關鍵字...">
                <div class="lsv-stats" id="lsv-stats"></div>
            </div>
            <div class="lsv-body" id="lsv-logs"></div>
            <div class="lsv-resize-handle"></div>
        `;

        // 添加樣式
        const style = document.createElement('style');
        style.textContent = `
            #logsheet-viewer {
                position: fixed;
                bottom: 0;
                left: 0;
                right: 0;
                height: 50vh;
                background: #0d1117;
                border-top: 2px solid #f0d875;
                font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
                font-size: 12px;
                color: #c9d1d9;
                z-index: 999999;
                display: flex;
                flex-direction: column;
                box-shadow: 0 -4px 20px rgba(0,0,0,0.5);
                transition: height 0.3s ease;
            }
            #logsheet-viewer.minimized {
                height: 40px;
            }
            #logsheet-viewer.minimized .lsv-toolbar,
            #logsheet-viewer.minimized .lsv-body {
                display: none;
            }
            .lsv-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 8px 12px;
                background: linear-gradient(180deg, #161b22, #0d1117);
                border-bottom: 1px solid #30363d;
                cursor: move;
            }
            .lsv-title {
                display: flex;
                align-items: center;
                gap: 8px;
                font-weight: 600;
                color: #f0d875;
            }
            .lsv-icon { font-size: 16px; }
            .lsv-badge {
                background: #238636;
                color: #fff;
                padding: 2px 8px;
                border-radius: 12px;
                font-size: 11px;
            }
            .lsv-controls { display: flex; gap: 4px; }
            .lsv-btn {
                background: #21262d;
                border: 1px solid #30363d;
                color: #c9d1d9;
                padding: 4px 8px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
                transition: all 0.2s;
            }
            .lsv-btn:hover { background: #30363d; border-color: #8b949e; }
            .lsv-btn.active { background: #238636; border-color: #238636; }
            .lsv-toolbar {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 12px;
                background: #161b22;
                border-bottom: 1px solid #30363d;
            }
            .lsv-select, .lsv-input {
                background: #0d1117;
                border: 1px solid #30363d;
                color: #c9d1d9;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 11px;
            }
            .lsv-input { flex: 1; max-width: 200px; }
            .lsv-stats {
                margin-left: auto;
                color: #8b949e;
                font-size: 11px;
            }
            .lsv-body {
                flex: 1;
                overflow-y: auto;
                padding: 0;
            }
            .lsv-entry {
                display: flex;
                border-bottom: 1px solid #21262d;
                padding: 6px 12px;
                align-items: flex-start;
                transition: background 0.2s;
            }
            .lsv-entry:hover { background: #161b22; }
            .lsv-entry.level-ERROR { background: rgba(248, 81, 73, 0.1); }
            .lsv-entry.level-WARN { background: rgba(210, 153, 34, 0.1); }
            .lsv-entry.level-API { background: rgba(56, 139, 253, 0.05); }
            .lsv-time {
                color: #8b949e;
                min-width: 100px;
                font-size: 10px;
            }
            .lsv-level {
                min-width: 60px;
                font-weight: 600;
                padding: 1px 6px;
                border-radius: 3px;
                font-size: 10px;
                text-align: center;
            }
            .lsv-level.INFO { background: #238636; color: #fff; }
            .lsv-level.WARN { background: #d29922; color: #000; }
            .lsv-level.ERROR { background: #f85149; color: #fff; }
            .lsv-level.API { background: #388bfd; color: #fff; }
            .lsv-level.ACTION { background: #a371f7; color: #fff; }
            .lsv-level.STORAGE { background: #f78166; color: #000; }
            .lsv-level.MESSAGE { background: #3fb950; color: #000; }
            .lsv-level.STEP { background: #f0d875; color: #000; }
            .lsv-level.SYSTEM { background: #6e7681; color: #fff; }
            .lsv-category {
                color: #58a6ff;
                min-width: 70px;
                font-size: 11px;
            }
            .lsv-action {
                color: #f0d875;
                min-width: 100px;
                font-size: 11px;
            }
            .lsv-data {
                flex: 1;
                color: #8b949e;
                font-size: 11px;
                white-space: pre-wrap;
                word-break: break-all;
                max-height: 200px;
                overflow-y: auto;
                cursor: pointer;
            }
            .lsv-data.expanded { max-height: none; }
            .lsv-data pre {
                margin: 0;
                padding: 4px 8px;
                background: #0d1117;
                border-radius: 4px;
                border: 1px solid #30363d;
            }
            .lsv-correlation {
                color: #6e7681;
                font-size: 9px;
                min-width: 120px;
            }
            .lsv-resize-handle {
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                height: 4px;
                cursor: ns-resize;
                background: transparent;
            }
            .lsv-resize-handle:hover { background: #f0d875; }
            .lsv-highlight { background: #f0d875 !important; color: #000 !important; }
        `;

        document.head.appendChild(style);
        document.body.appendChild(viewer);

        return viewer;
    }

    /**
     * 格式化日誌數據顯示
     */
    function formatData(data) {
        if (!data) return '';
        try {
            const str = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
            // 語法高亮
            return str
                .replace(/"([^"]+)":/g, '<span style="color:#7ee787">"$1"</span>:')
                .replace(/: "([^"]+)"/g, ': <span style="color:#a5d6ff">"$1"</span>')
                .replace(/: (\d+)/g, ': <span style="color:#f0d875">$1</span>')
                .replace(/: (true|false|null)/g, ': <span style="color:#ff7b72">$1</span>');
        } catch {
            return String(data);
        }
    }

    /**
     * 添加日誌條目到查看器
     */
    function appendLog(entry) {
        if (!logContainer) return;

        // 應用過濾器
        if (currentFilter.level && entry.level !== currentFilter.level) return;
        if (currentFilter.category && entry.category !== currentFilter.category) return;
        if (currentFilter.search) {
            const searchStr = JSON.stringify(entry).toLowerCase();
            if (!searchStr.includes(currentFilter.search.toLowerCase())) return;
        }

        const row = document.createElement('div');
        row.className = `lsv-entry level-${entry.level}`;
        row.innerHTML = `
            <div class="lsv-time">${entry.timestamp.split(' ')[1]}</div>
            <div class="lsv-level ${entry.level}">${entry.level}</div>
            <div class="lsv-category">${entry.category}</div>
            <div class="lsv-action">${entry.action}</div>
            <div class="lsv-correlation">${entry.correlationId || '-'}</div>
            <div class="lsv-data"><pre>${formatData(entry.data)}</pre></div>
        `;

        // 點擊展開/收起
        const dataEl = row.querySelector('.lsv-data');
        dataEl.addEventListener('click', () => {
            dataEl.classList.toggle('expanded');
        });

        logContainer.appendChild(row);

        // 更新計數
        const countBadge = document.getElementById('lsv-count');
        if (countBadge) {
            countBadge.textContent = logContainer.children.length;
        }

        // 自動滾動
        if (autoScroll) {
            logContainer.scrollTop = logContainer.scrollHeight;
        }

        // 更新統計
        updateStats();
    }

    /**
     * 刷新所有日誌顯示
     */
    function refreshLogs() {
        if (!logContainer || !window.LogSheet) return;

        logContainer.innerHTML = '';
        const logs = window.LogSheet.getFilteredLogs(currentFilter);
        logs.forEach(entry => appendLog(entry));
    }

    /**
     * 更新統計信息
     */
    function updateStats() {
        const statsEl = document.getElementById('lsv-stats');
        if (!statsEl || !window.LogSheet) return;

        const stats = window.LogSheet.getStats();
        statsEl.textContent = `API: ${stats.apiCalls} | Errors: ${stats.errors} | Total: ${stats.total}`;
    }

    /**
     * 初始化查看器
     */
    function init() {
        if (viewerElement) return;

        viewerElement = createViewer();
        logContainer = document.getElementById('lsv-logs');

        // 綁定事件
        document.getElementById('lsv-close').addEventListener('click', close);
        document.getElementById('lsv-minimize').addEventListener('click', toggleMinimize);
        document.getElementById('lsv-clear').addEventListener('click', () => {
            if (window.LogSheet) window.LogSheet.clear();
            logContainer.innerHTML = '';
        });
        document.getElementById('lsv-export-json').addEventListener('click', () => {
            if (window.LogSheet) window.LogSheet.export();
        });
        document.getElementById('lsv-export-txt').addEventListener('click', () => {
            if (window.LogSheet) window.LogSheet.exportText();
        });
        document.getElementById('lsv-autoscroll').addEventListener('click', (e) => {
            autoScroll = !autoScroll;
            e.target.classList.toggle('active', autoScroll);
        });

        // 過濾器事件
        document.getElementById('lsv-filter-level').addEventListener('change', (e) => {
            currentFilter.level = e.target.value;
            refreshLogs();
        });
        document.getElementById('lsv-filter-category').addEventListener('change', (e) => {
            currentFilter.category = e.target.value;
            refreshLogs();
        });
        document.getElementById('lsv-search').addEventListener('input', (e) => {
            currentFilter.search = e.target.value;
            refreshLogs();
        });

        // 拖曳調整大小
        const resizeHandle = viewerElement.querySelector('.lsv-resize-handle');
        let isResizing = false;
        let startY, startHeight;

        resizeHandle.addEventListener('mousedown', (e) => {
            isResizing = true;
            startY = e.clientY;
            startHeight = viewerElement.offsetHeight;
            document.body.style.cursor = 'ns-resize';
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            const delta = startY - e.clientY;
            const newHeight = Math.max(100, Math.min(window.innerHeight - 50, startHeight + delta));
            viewerElement.style.height = newHeight + 'px';
        });

        document.addEventListener('mouseup', () => {
            isResizing = false;
            document.body.style.cursor = '';
        });

        // 設置查看器狀態
        if (window.LogSheet) {
            window.LogSheet.setViewerOpen(true);
        }

        // 載入現有日誌
        refreshLogs();

        // 初始自動滾動按鈕狀態
        document.getElementById('lsv-autoscroll').classList.add('active');
    }

    /**
     * 關閉查看器
     */
    function close() {
        if (viewerElement) {
            viewerElement.remove();
            viewerElement = null;
            logContainer = null;
            if (window.LogSheet) {
                window.LogSheet.setViewerOpen(false);
            }
        }
    }

    /**
     * 切換最小化
     */
    function toggleMinimize() {
        if (viewerElement) {
            isMinimized = !isMinimized;
            viewerElement.classList.toggle('minimized', isMinimized);
            document.getElementById('lsv-minimize').textContent = isMinimized ? '➕' : '➖';
        }
    }

    /**
     * 切換顯示/隱藏
     */
    function toggle() {
        if (viewerElement) {
            close();
        } else {
            init();
        }
    }

    // 公開 API
    window.LogSheetViewer = {
        init,
        close,
        toggle,
        appendLog,
        refreshLogs,
        isOpen: () => !!viewerElement
    };

})();
