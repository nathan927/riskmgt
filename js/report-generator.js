/**
 * Report Generator Module - Risk Assessment Report Generator
 * Supports browser preview and Word export
 */

const ReportGeneratorModule = (() => {
    // docx library reference
    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        AlignmentType, BorderStyle, WidthType, ShadingType, VerticalAlign,
        HeadingLevel, LevelFormat } = window.docx || {};

    /**
     * Initialize module
     */
    function init() {
        bindEvents();
        if (window.LogSheet) {
            LogSheet.info('REPORT', 'ReportGeneratorModule initialized');
        }
    }

    /**
     * Bind events
     */
    function bindEvents() {
        const homeGenerateBtn = document.getElementById('homeGenerateReport');
        if (homeGenerateBtn) {
            homeGenerateBtn.addEventListener('click', handleHomeGenerate);
        }

        const reportGenerateBtn = document.getElementById('generateReport');
        if (reportGenerateBtn) {
            reportGenerateBtn.addEventListener('click', handleReportGenerate);
        }

        const copyBtn = document.getElementById('copyReport');
        if (copyBtn) {
            copyBtn.addEventListener('click', handleCopyReport);
        }

        const downloadBtn = document.getElementById('downloadWord');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', handleDownloadWord);
        }
    }

    /**
     * Handle home page generate
     */
    async function handleHomeGenerate() {
        const debtorInput = document.getElementById('homeDebtorName');
        const debtorName = debtorInput?.value?.trim();

        if (!debtorName) {
            alert('Please enter debtor name');
            return;
        }

        if (window.LogSheet) {
            LogSheet.action('REPORT', 'Home generate clicked', { debtorName });
        }

        localStorage.setItem('reportGenerationData', JSON.stringify({
            debtorName: debtorName,
            timestamp: new Date().toISOString()
        }));

        const progressWindow = window.open(
            'generating.html?debtor=' + encodeURIComponent(debtorName),
            '_blank'
        );

        if (!progressWindow) {
            alert('Cannot open new window, please allow popups');
            return;
        }

        await new Promise(resolve => {
            const checkReady = (event) => {
                if (event.data?.type === 'progressPageReady') {
                    window.removeEventListener('message', checkReady);
                    resolve();
                }
            };
            window.addEventListener('message', checkReady);
            setTimeout(resolve, 2000);
        });

        try {
            const report = await generateReport(debtorName, progressWindow);

            // 直接保存到 localStorage 確保數據不會丟失
            localStorage.setItem('generatedReport', report);

            progressWindow.postMessage({
                type: 'complete',
                report: report
            }, '*');

        } catch (error) {
            console.error('Report generation error:', error);
            if (window.LogSheet) {
                LogSheet.error('REPORT', 'Generation failed', { error: error.message });
            }
            progressWindow.postMessage({
                type: 'error',
                message: error.message
            }, '*');
        }
    }

    /**
     * Handle report page generate
     */
    async function handleReportGenerate() {
        const debtorInput = document.getElementById('debtorName');
        const debtorName = debtorInput?.value?.trim();

        if (!debtorName) {
            alert('Please enter debtor name');
            return;
        }

        if (window.LogSheet) {
            LogSheet.action('REPORT', 'Report page generate clicked', { debtorName });
        }

        const generateBtn = document.getElementById('generateReport');
        const originalText = generateBtn?.textContent;

        try {
            if (generateBtn) {
                generateBtn.textContent = 'Generating...';
                generateBtn.disabled = true;
            }

            const report = await generateReport(debtorName);
            displayReport(report);

        } catch (error) {
            console.error('Report generation error:', error);
            if (window.LogSheet) {
                LogSheet.error('REPORT', 'Generation failed', { error: error.message });
            }
            alert('Report generation failed: ' + error.message);
        } finally {
            if (generateBtn) {
                generateBtn.textContent = originalText || 'Generate Report';
                generateBtn.disabled = false;
            }
        }
    }

    /**
     * Main report generation function
     */
    async function generateReport(debtorName, progressWindow = null) {
        const updateProgress = (step, percent, message, thinking) => {
            if (progressWindow) {
                progressWindow.postMessage({
                    type: 'progress',
                    step,
                    status: step <= 3 ? 'active' : 'completed',
                    percent,
                    message,
                    thinking: thinking || ''
                }, '*');
            }
            if (window.LogSheet) {
                LogSheet.info('REPORT', 'Progress: ' + percent + '% - ' + message);
            }
        };

        updateProgress(1, 10, 'Checking API configuration...');

        if (!ApiConfig || !ApiConfig.isConfigured()) {
            throw new Error('Please configure API first (click settings in top right)');
        }

        updateProgress(1, 20, 'Collecting company information...', 'Analyzing debtor data...');

        const systemPrompt = 'You are a senior bank post-loan risk management expert with over 20 years of experience. Please generate a professional risk controllability assessment report based on the provided information. Requirements: 1. Use Simplified Chinese 2. Markdown format 3. No emoji 4. Objective and cautious expression 5. Must include: basic info table, industry analysis, financial analysis, risk assessment, post-loan suggestions 6. End with a summary paragraph starting with We believe 7. Sign with: Risk Management Department + Date';

        const userPrompt = 'Please generate a risk controllability assessment report for: Company Name: ' + debtorName + '. Please search for the latest public information about this company, including: basic info (registered capital, establishment date, main business), financial data (if disclosed), industry position, recent major events, negative news (if any). Then generate a complete risk assessment report.';

        updateProgress(2, 40, 'Calling AI for analysis...', 'Connecting to AI service...');

        let report;
        try {
            report = await ApiConfig.generateContent(userPrompt, systemPrompt);
            if (window.LogSheet) {
                LogSheet.info('REPORT', 'AI response received', { length: report?.length });
            }
        } catch (apiError) {
            if (window.LogSheet) {
                LogSheet.error('REPORT', 'API call failed', { error: apiError.message });
            }
            throw new Error('API call failed: ' + apiError.message);
        }

        updateProgress(3, 70, 'Formatting report...', 'Processing report format...');

        if (!report || report.trim().length < 200) {
            throw new Error('Generated report is too short, please retry');
        }

        updateProgress(4, 90, 'Finalizing report...', 'Final check...');

        if (!report.includes('Risk Management') && !report.includes('risk management')) {
            const today = new Date().toISOString().slice(0, 10);
            report += '\n\n---\n\nRisk Management Department\n' + today;
        }

        updateProgress(4, 100, 'Report generation complete!');

        return report;
    }

    /**
     * Display report
     */
    function displayReport(report) {
        const container = document.getElementById('reportOutput');
        if (container) {
            container.innerHTML = markdownToHtml(report);
            container.style.display = 'block';
        }

        localStorage.setItem('generatedReport', report);
    }

    /**
     * Markdown to HTML
     */
    function markdownToHtml(md) {
        if (!md) return '';
        
        // Clean up UI-unfriendly risk tags (e.g., 15-datacenter-construct-risk-1)
        md = md.replace(/\b(?:\d+-)?[\w\-]+-risk-\d+\s*/gi, '');

        return md
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/^\- (.*$)/gim, '<li>$1</li>')
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>');
    }

    /**
     * Handle copy report
     */
    function handleCopyReport() {
        const report = localStorage.getItem('generatedReport');
        if (report) {
            navigator.clipboard.writeText(report).then(() => {
                alert('Report content copied to clipboard');
                if (window.LogSheet) {
                    LogSheet.action('REPORT', 'Report copied to clipboard');
                }
            }).catch(err => {
                console.error('Copy failed:', err);
                alert('Copy failed, please select and copy manually');
            });
        } else {
            alert('No report to copy');
        }
    }

    /**
     * Handle download Word
     */
    async function handleDownloadWord() {
        const isWeChat = /MicroMessenger/i.test(navigator.userAgent);
        const currentLang = localStorage.getItem('lang') || 'cn';

        if (isWeChat) {
            showWeChatOverlay(currentLang);
            return;
        }

        const report = localStorage.getItem('generatedReport');
        const reportData = JSON.parse(localStorage.getItem('reportGenerationData') || '{}');

        if (!report) {
            alert('No report to download');
            return;
        }

        if (window.LogSheet) {
            LogSheet.action('REPORT', 'Download Word clicked');
        }

        try {
            const { Document, Packer, Paragraph, TextRun } = window.docx;

            const paragraphs = report.split('\n\n').map(text => {
                return new Paragraph({
                    children: [new TextRun({ text: text.replace(/[#*]/g, ''), size: 24 })]
                });
            });

            const doc = new Document({
                sections: [{
                    properties: {},
                    children: paragraphs
                }]
            });

            const blob = await Packer.toBlob(doc);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = (reportData.debtorName || 'Report') + '_RiskAssessment_' + new Date().toISOString().slice(0, 10) + '.docx';
            a.click();
            URL.revokeObjectURL(url);

            if (window.LogSheet) {
                LogSheet.info('REPORT', 'Word document downloaded');
            }

        } catch (error) {
            console.error('Word generation failed:', error);
            if (window.LogSheet) {
                LogSheet.error('REPORT', 'Word generation failed', { error: error.message });
            }
            alert('Word generation failed: ' + error.message);
        }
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
        arrow.style.animation = 'bounce-report 1s infinite alternate';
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
            @keyframes bounce-report {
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

    return {
        init,
        generateReport,
        handleHomeGenerate,
        handleReportGenerate,
        handleCopyReport,
        handleDownloadWord
    };
})();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        ReportGeneratorModule.init();
    });
} else {
    ReportGeneratorModule.init();
}
