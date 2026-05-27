/**
 * 繁簡中文切換及持久化模組
 * 預設：簡體中文 (cn)
 * 持久化：localStorage.getItem('lang')
 */

(function () {
    // 語言配置
    const LANG_CN = 'cn'; // 簡體
    const LANG_TW = 'tw'; // 繁體
    
    // 預設語言為簡體
    let currentLang = localStorage.getItem('lang') || LANG_CN;
    if (!localStorage.getItem('lang')) {
        localStorage.setItem('lang', LANG_CN);
    }

    // 載入 OpenCC 庫
    const openccScript = document.createElement('script');
    openccScript.src = 'https://cdn.jsdelivr.net/npm/opencc-js@1.0.5/dist/umd/full.js';
    openccScript.onload = initTranslation;
    document.head.appendChild(openccScript);

    let t2sConverter = null;
    let observer = null;
    let isTranslating = false; // 防止遞迴觸發 MutationObserver

    // 初始化翻譯
    function initTranslation() {
        if (typeof OpenCC === 'undefined') {
            console.error('OpenCC 庫載入失敗');
            return;
        }

        // 初始化轉換器：從港澳繁體 (hk) 到大陸簡體 (cn)
        t2sConverter = OpenCC.Converter({ from: 'hk', to: 'cn' });

        // 綁定按鈕點擊事件（需等待 DOM 載入）
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', setupLanguageToggle);
        } else {
            setupLanguageToggle();
        }

        // 如果當前是簡體，立即翻譯整頁並開啟觀察者
        if (currentLang === LANG_CN) {
            applyTranslationToDOM(document.body);
            startDomObserver();
        }

        // 曝露全域轉換器，供其他模組（如 DOCX 導出）動態翻譯文本
        window.translateToSimplified = function (text) {
            if (t2sConverter && text) {
                return t2sConverter(text);
            }
            return text;
        };
    }

    // 設置切換按鈕
    function setupLanguageToggle() {
        const langToggleBtn = document.getElementById('langToggle');
        if (langToggleBtn) {
            updateButtonUI(langToggleBtn);
            
            // 綁定點擊事件
            langToggleBtn.addEventListener('click', () => {
                if (currentLang === LANG_CN) {
                    // 切換到繁體：儲存狀態並重新整理頁面（以呈現原汁原味的繁體）
                    localStorage.setItem('lang', LANG_TW);
                    window.location.reload();
                } else {
                    // 切換到簡體：儲存狀態，翻譯頁面並啟動觀察者
                    localStorage.setItem('lang', LANG_CN);
                    currentLang = LANG_CN;
                    updateButtonUI(langToggleBtn);
                    applyTranslationToDOM(document.body);
                    startDomObserver();
                }
            });
        }
    }

    // 更新按鈕文字
    function updateButtonUI(btn) {
        const iconSpan = btn.querySelector('.lang-icon') || btn;
        if (currentLang === LANG_CN) {
            iconSpan.textContent = '繁'; // 顯示「繁」，表示點擊可切換至繁體
            btn.title = '切換至繁體中文';
        } else {
            iconSpan.textContent = '简'; // 顯示「简」，表示點擊可切換至簡體
            btn.title = '切換至簡體中文';
        }
    }

    // 翻譯特定節點及其子節點
    function applyTranslationToDOM(rootNode) {
        if (!t2sConverter || !rootNode) return;
        isTranslating = true;

        const walker = document.createTreeWalker(
            rootNode,
            NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
            {
                acceptNode: function (node) {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // 忽略 script, style, textarea 標籤
                        const name = node.nodeName;
                        if (name === 'SCRIPT' || name === 'STYLE' || name === 'TEXTAREA') {
                            return NodeFilter.FILTER_REJECT;
                        }
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        let currentNode;
        while (walker.nextNode()) {
            currentNode = walker.currentNode;
            if (currentNode.nodeType === Node.TEXT_NODE) {
                const originalVal = currentNode.nodeValue;
                const converted = t2sConverter(originalVal);
                if (originalVal !== converted) {
                    currentNode.nodeValue = converted;
                }
            } else if (currentNode.nodeType === Node.ELEMENT_NODE) {
                // 翻譯屬性：placeholder, title, value (僅限按鈕)
                if (currentNode.placeholder) {
                    currentNode.placeholder = t2sConverter(currentNode.placeholder);
                }
                if (currentNode.title) {
                    currentNode.title = t2sConverter(currentNode.title);
                }
                if (currentNode.value && (currentNode.type === 'button' || currentNode.type === 'submit')) {
                    currentNode.value = t2sConverter(currentNode.value);
                }
            }
        }

        isTranslating = false;
    }

    // 啟動動態節點監聽
    function startDomObserver() {
        if (observer) return;

        observer = new MutationObserver((mutations) => {
            if (isTranslating) return;

            mutations.forEach(mutation => {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach(node => {
                        applyTranslationToDOM(node);
                    });
                } else if (mutation.type === 'characterData') {
                    // 監聽文本數據變更（有些框架會動態更新文本節點的值）
                    const originalVal = mutation.target.nodeValue;
                    const converted = t2sConverter(originalVal);
                    if (originalVal !== converted) {
                        isTranslating = true;
                        mutation.target.nodeValue = converted;
                        isTranslating = false;
                    }
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });
    }
})();
