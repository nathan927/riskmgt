/**
 * 行業數據 DOCX 導出模組
 * 將 Markdown 內容轉換為格式化的 Word 文檔
 */

const IndustryExportModule = (() => {
    const {
        Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        AlignmentType, BorderStyle, WidthType, ShadingType, VerticalAlign,
        HeadingLevel, LevelFormat, ExternalHyperlink
    } = window.docx || {};

    const FONT = 'Microsoft YaHei';
    const FONT_FALLBACK = 'PingFang SC';

    function init() {
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.export-industry-docx');
            if (btn) handleExport(btn.dataset.id);
        });

        // Check query parameters on page load to automatically trigger export
        checkAutoExport();
    }

    async function checkAutoExport() {
        const params = new URLSearchParams(window.location.search);
        const autoExportId = params.get('autoExport');
        const tab = params.get('tab');

        if (autoExportId) {
            // Remove the query parameters from the URL silently so they don't persist on page refreshes
            const cleanUrl = window.location.origin + window.location.pathname;
            window.history.replaceState({}, document.title, cleanUrl);

            // Wait a moment for IndustryDataModule to initialize and load industry list/tabs
            setTimeout(async () => {
                // If the industry list is loaded, select the industry and the tab first
                if (window.IndustryDataModule) {
                    const industry = window.IndustryDataModule.getIndustryById(autoExportId);
                    if (industry) {
                        // Select the industry in the UI
                        window.IndustryDataModule.selectIndustry(autoExportId, industry.file);
                        
                        // Switch to the correct tab if needed
                        if (tab) {
                            setTimeout(() => {
                                const tabBtn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
                                if (tabBtn) {
                                    tabBtn.click();
                                }
                            }, 500);
                        }
                    }
                }
                
                // Trigger the export
                setTimeout(async () => {
                    await handleExport(autoExportId);
                }, 1000);
            }, 800);
        }
    }

    async function handleExport(industryId) {
        const isWeChat = /MicroMessenger/i.test(navigator.userAgent);
        const currentLang = localStorage.getItem('lang') || 'cn';
        const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab || 'overview';

        if (isWeChat) {
            // Append query parameters to trigger auto-export after redirecting to browser
            const url = window.location.origin + window.location.pathname + `?autoExport=${industryId}&tab=${activeTab}`;
            window.location.href = url;

            showWeChatOverlay(currentLang);
            return;
        }

        const industry = IndustryDataModule.getIndustryById(industryId);
        if (!industry) return;

        let markdown, title;

        if (activeTab === 'overview' && industry.overviewFile) {
            const data = await IndustryDataModule.loadOverviewData(industry.overviewFile);
            if (data) {
                markdown = data.rawMarkdown;
                title = `${industry.nameZh}_行業最新狀況`;
            }
        }

        if (!markdown) {
            const data = await IndustryDataModule.loadIndustryData(industry.file);
            markdown = data.rawMarkdown;
            title = `${industry.nameZh}_貸後重點`;
        }

        if (!markdown) return;

        // 如果當前 UI 是簡體中文，動態將導出的 Markdown 及標題轉換為簡體，確保一致性
        if (currentLang === 'cn' && window.translateToSimplified) {
            markdown = window.translateToSimplified(markdown);
            title = window.translateToSimplified(title);
        }

        try {
            const blob = await markdownToDocx(markdown, title);
            const dateStr = new Date().toISOString().slice(0, 10);
            downloadBlob(blob, `${title}_${dateStr}.docx`);
        } catch (err) {
            console.error('DOCX 導出失敗:', err);
        }
    }

    function parseInlineRuns(text) {
        if (!text) return [new TextRun({ text: '', font: FONT, size: 24 })];

        const runs = [];
        // Split on bold, italic, code, and citation patterns
        const parts = text.split(/(\*\*[^*]+?\*\*|\*[^*]+?\*|`[^`]+?`|\[\d+\])/g);

        parts.forEach(part => {
            if (!part) return;

            // Bold
            const boldMatch = part.match(/^\*\*(.+?)\*\*$/);
            if (boldMatch) {
                runs.push(new TextRun({ text: boldMatch[1], bold: true, font: FONT, size: 24 }));
                return;
            }

            // Italic
            const italicMatch = part.match(/^\*(.+?)\*$/);
            if (italicMatch) {
                runs.push(new TextRun({ text: italicMatch[1], italics: true, font: FONT, size: 24 }));
                return;
            }

            // Code
            const codeMatch = part.match(/^`(.+?)`$/);
            if (codeMatch) {
                runs.push(new TextRun({ text: codeMatch[1], font: 'Consolas', size: 22 }));
                return;
            }

            // Citation [N]
            const citeMatch = part.match(/^\[(\d+)\]$/);
            if (citeMatch) {
                runs.push(new TextRun({
                    text: `[${citeMatch[1]}]`,
                    superScript: true,
                    color: '2563EB',
                    size: 18,
                    font: FONT
                }));
                return;
            }

            // Normal text
            if (part) {
                runs.push(new TextRun({ text: part, font: FONT, size: 24 }));
            }
        });

        return runs.length > 0 ? runs : [new TextRun({ text: text, font: FONT, size: 24 })];
    }

    function parseMarkdownToBlocks(markdown) {
        const blocks = [];
        const lines = markdown.split('\n');
        let i = 0;

        while (i < lines.length) {
            const line = lines[i];

            // Empty line
            if (!line.trim()) { i++; continue; }

            // Horizontal rule
            if (/^[-*_]{3,}$/.test(line.trim())) {
                blocks.push({ type: 'hr' });
                i++; continue;
            }

            // Headings
            const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
            if (headingMatch) {
                blocks.push({
                    type: 'heading',
                    level: headingMatch[1].length,
                    text: headingMatch[2]
                });
                i++; continue;
            }

            // Table (starts with |)
            if (line.trim().startsWith('|')) {
                const tableLines = [];
                while (i < lines.length && lines[i].trim().startsWith('|')) {
                    tableLines.push(lines[i]);
                    i++;
                }
                blocks.push(parseTableBlock(tableLines));
                continue;
            }

            // Bullet list
            if (/^[-*]\s+/.test(line.trim())) {
                const items = [];
                while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
                    items.push(lines[i].replace(/^[-*]\s+/, ''));
                    i++;
                }
                blocks.push({ type: 'bullet-list', items });
                continue;
            }

            // Ordered list
            if (/^\d+\.\s+/.test(line.trim())) {
                const items = [];
                while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
                    items.push(lines[i].replace(/^\d+\.\s+/, ''));
                    i++;
                }
                blocks.push({ type: 'ordered-list', items });
                continue;
            }

            // Reference line [N] description - URL
            const refMatch = line.match(/^\[(\d+)\]\s+(.+)/);
            if (refMatch && blocks.length > 0 && blocks[blocks.length - 1].type === 'reference-list') {
                blocks[blocks.length - 1].items.push({
                    num: refMatch[1],
                    content: refMatch[2]
                });
                i++; continue;
            }

            // Paragraph (collect consecutive non-empty, non-special lines)
            let paraText = line;
            i++;
            while (i < lines.length && lines[i].trim() &&
                !lines[i].trim().startsWith('#') &&
                !lines[i].trim().startsWith('|') &&
                !/^[-*]\s+/.test(lines[i].trim()) &&
                !/^\d+\.\s+/.test(lines[i].trim()) &&
                !/^[-*_]{3,}$/.test(lines[i].trim())) {
                paraText += ' ' + lines[i];
                i++;
            }

            // Check if it's a reference section header
            if (/^##\s*參考資料/.test(paraText.trim())) {
                blocks.push({ type: 'reference-header', text: '參考資料' });
                continue;
            }

            blocks.push({ type: 'paragraph', text: paraText });
        }

        return blocks;
    }

    function parseTableBlock(tableLines) {
        const rows = tableLines
            .filter(line => !line.match(/^[|\s:-]+$/)) // skip separator
            .map(line => line.split('|').filter(c => c.trim()).map(c => c.trim()));

        if (rows.length === 0) return { type: 'paragraph', text: '' };

        return {
            type: 'table',
            headers: rows[0],
            rows: rows.slice(1)
        };
    }

    function blocksToDocx(blocks) {
        const children = [];

        blocks.forEach(block => {
            switch (block.type) {
                case 'heading':
                    children.push(createHeading(block.text, block.level));
                    break;

                case 'paragraph':
                    children.push(new Paragraph({
                        spacing: { after: 120 },
                        children: parseInlineRuns(block.text)
                    }));
                    break;

                case 'table':
                    children.push(createDocxTable(block));
                    break;

                case 'bullet-list':
                    block.items.forEach(item => {
                        children.push(new Paragraph({
                            bullet: { level: 0 },
                            spacing: { after: 60 },
                            children: parseInlineRuns(item)
                        }));
                    });
                    break;

                case 'ordered-list':
                    block.items.forEach((item, idx) => {
                        children.push(new Paragraph({
                            numbering: { reference: 'ordered-list', level: 0 },
                            spacing: { after: 60 },
                            children: parseInlineRuns(item)
                        }));
                    });
                    break;

                case 'reference-header':
                    children.push(new Paragraph({ spacing: { before: 300 }, children: [] }));
                    children.push(createHeading('參考資料', 2));
                    break;

                case 'reference-list':
                    block.items.forEach(ref => {
                        const urlMatch = ref.content.match(/(.+?)\s*-\s*(https?:\/\/.+)/);
                        const paraChildren = [
                            new TextRun({ text: `[${ref.num}] `, bold: true, color: '2563EB', font: FONT, size: 22 })
                        ];
                        if (urlMatch) {
                            paraChildren.push(new TextRun({ text: urlMatch[1] + ' ', font: FONT, size: 22 }));
                            paraChildren.push(new ExternalHyperlink({
                                children: [new TextRun({ text: urlMatch[2], style: 'Hyperlink', font: FONT, size: 22 })],
                                link: urlMatch[2]
                            }));
                        } else {
                            paraChildren.push(new TextRun({ text: ref.content, font: FONT, size: 22 }));
                        }
                        children.push(new Paragraph({
                            spacing: { after: 60 },
                            children: paraChildren
                        }));
                    });
                    break;

                case 'hr':
                    children.push(new Paragraph({
                        border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' } },
                        spacing: { before: 120, after: 120 },
                        children: []
                    }));
                    break;
            }
        });

        return children;
    }

    function createHeading(text, level) {
        const cleanText = text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1');
        const sizes = { 1: 36, 2: 32, 3: 28, 4: 26 };
        const spacing = { 1: { before: 240, after: 120 }, 2: { before: 200, after: 100 }, 3: { before: 160, after: 80 }, 4: { before: 120, after: 60 } };
        const headings = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3, 4: HeadingLevel.HEADING_4 };

        return new Paragraph({
            heading: headings[level] || HeadingLevel.HEADING_4,
            spacing: spacing[level] || spacing[4],
            children: [new TextRun({
                text: cleanText,
                bold: true,
                font: FONT,
                size: sizes[level] || 26
            })]
        });
    }

    function createDocxTable(block) {
        const { headers, rows } = block;

        const headerCells = headers.map(h => new TableCell({
            children: [new Paragraph({
                children: [new TextRun({ text: h, bold: true, font: FONT, size: 22 })]
            })],
            shading: { fill: 'F5F5F5', type: ShadingType.CLEAR },
            verticalAlign: VerticalAlign.CENTER
        }));

        const dataRows = rows.map(row => {
            const cells = row.map(cell => new TableCell({
                children: [new Paragraph({
                    children: parseInlineRuns(cell)
                })],
                verticalAlign: VerticalAlign.TOP
            }));
            // Pad if row has fewer cells than headers
            while (cells.length < headers.length) {
                cells.push(new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: '', font: FONT, size: 22 })] })],
                    verticalAlign: VerticalAlign.TOP
                }));
            }
            return new TableRow({ children: cells });
        });

        return new Table({
            rows: [
                new TableRow({ children: headerCells }),
                ...dataRows
            ],
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
                top: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                left: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                right: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' }
            }
        });
    }

    async function markdownToDocx(markdown, title) {
        const blocks = parseMarkdownToBlocks(markdown);
        const children = blocksToDocx(blocks);

        // Add title at the top
        const allChildren = [
            new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 300 },
                children: [new TextRun({
                    text: title,
                    bold: true,
                    font: FONT,
                    size: 36
                })]
            }),
            new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 200 },
                children: [new TextRun({
                    text: `導出日期：${new Date().toLocaleDateString('zh-HK')}`,
                    font: FONT,
                    size: 20,
                    color: '888888'
                })]
            }),
            ...children
        ];

        const doc = new Document({
            styles: {
                default: {
                    document: {
                        run: { font: FONT, size: 24 }
                    }
                }
            },
            numbering: {
                config: [{
                    reference: 'ordered-list',
                    levels: [{
                        level: 0,
                        format: LevelFormat.DECIMAL,
                        text: '%1.',
                        alignment: AlignmentType.LEFT,
                        style: { paragraph: { indent: { left: 720, hanging: 360 } } }
                    }]
                }]
            },
            sections: [{
                properties: {
                    page: {
                        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
                    }
                },
                children: allChildren
            }]
        });

        return Packer.toBlob(doc);
    }

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function showWeChatOverlay(currentLang) {
        const overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.85)';
        overlay.style.zIndex = '999999';
        overlay.style.color = '#fff';
        overlay.style.display = 'flex';
        overlay.style.flexDirection = 'column';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.padding = '20px';
        overlay.style.boxSizing = 'border-box';
        overlay.style.cursor = 'pointer';

        const arrow = document.createElement('div');
        arrow.style.position = 'absolute';
        arrow.style.top = '10px';
        arrow.style.right = '20px';
        arrow.style.fontSize = '40px';
        arrow.style.transform = 'rotate(-45deg)';
        arrow.style.animation = 'bounce-export 1s infinite alternate';
        arrow.innerHTML = '↗';
        overlay.appendChild(arrow);

        const msgBox = document.createElement('div');
        msgBox.style.textAlign = 'center';
        msgBox.style.fontSize = '20px';
        msgBox.style.lineHeight = '1.6';
        msgBox.style.maxWidth = '320px';

        const isCn = currentLang === 'cn';
        msgBox.innerHTML = isCn ? `
            <div style="font-size: 24px; margin-bottom: 15px; font-weight: bold; color: #ffeb3b;">⚠️ 微信内无法直接下载</div>
            <p style="margin: 0 0 10px 0;">由于微信安全限制，不支持直接下载文档。</p>
            <p style="margin: 0; color: #ffeb3b; font-weight: bold;">请点击右上方「...」菜单<br>选择「在浏览器中打开」下载！</p>
        ` : `
            <div style="font-size: 24px; margin-bottom: 15px; font-weight: bold; color: #ffeb3b;">⚠️ 微信內無法直接下載</div>
            <p style="margin: 0 0 10px 0;">由於微信安全限制，不支援直接下載文檔。</p>
            <p style="margin: 0; color: #ffeb3b; font-weight: bold;">請點擊右上方「...」選單<br>選擇「在瀏覽器中開啟」下載！</p>
        `;

        overlay.appendChild(msgBox);

        const style = document.createElement('style');
        style.type = 'text/css';
        style.innerHTML = `
            @keyframes bounce-export {
                from { transform: translate(0, 0) rotate(-45deg); }
                to { transform: translate(10px, -10px) rotate(-45deg); }
            }
        `;
        document.head.appendChild(style);

        overlay.addEventListener('click', () => {
            document.body.removeChild(overlay);
            document.head.removeChild(style);
        });

        document.body.appendChild(overlay);
    }

    // Auto-init
    document.addEventListener('DOMContentLoaded', init);

    return { init, markdownToDocx };
})();
