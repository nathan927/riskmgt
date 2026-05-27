// Version: 2026-02-05 16:53:59
/**
 * ?��??��?模�? - 風險?�控?��?估報?��??�器
 * ?�援?��??�覽??Word ?��?導出
 * ?�格?�照 SKILL.MD 規�??��?專業?��?
 */

const ReportGeneratorModule = (() => {
    // docx 庫�?�?
    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        AlignmentType, BorderStyle, WidthType, ShadingType, VerticalAlign,
        HeadingLevel, LevelFormat } = window.docx || {};

    // ========== SKILL.MD ?�格規�? ==========
    // 此系統�?示�?確�??��??��???Antigravity OPUS 4.5 Thinking 完全一??
    const SKILL_SYSTEM_PROMPT = `你是一位中资银行贷?�管?�部资深风险评估专家，�??�为?��?贷�?管�?岗�??��?专�?风险?�控?��?估�?见�?

**输出规�?（�?须严?�遵守�?�?*
1. 输出语�?：�?体中??
2. ?�档类�?：�??�可?�性�?估�??�贷?�报?��?
3. ?��?禁止：�?止使?�emoji，�?止添?�AI?��??�迹

**?��?规�?SOP�?*

1. ?�语保�??��? - ?��?述�?实�?不�?�?��评价
禁止?��??�换表�?
| 禁止?��? | ?�换�?|
| 财务弹性�?�?| （�??��??��??�据�?|
| 大�??��? | ?��??��? |
| ?��??��? | ?��??��??��? |
| 强劲 | 较好 |
| 稳健 | （�??��??��??�据�?|
| ?��?| （�??��??��??�据�?|

2. 评级?��?规�?
- 禁止引用：国?��?级机?��??��?资信?�中诚信?�大?�国?��?�?
- ?��??��?穆迪(Moody's)?��???S&P)?��?�?Fitch)三大?��??��?评级

3. 五级?�类规�?
- 禁止?��?建议五级?�类
- 结尾?��?使用：「�?认为?�?�更为�?警户?��??��?级�?类�?请�??��?风险管�??��??�。�?

4. 表格与数?�格式�?中�??��??��?�?
| 禁止?��? | �?��?��? |
| 2025E | 2025年�?�?|
| 2024A | 2024�?|
| +1.27ppt | +1.27个百?�点 |
| YoY | ?��? |
| QoQ | ?��? |
| CAGR | 年�?复�?增长??|

5. 母公??vs ?��?人�???
- 默认为�??�司
- 仅在?�户?�确?��??��??�团贷款信息（含?�团编号）�??�确该户为�?保人?��??�可使用?��?人称�?

**?��?结�?（�?须严?�遵循�?�?*

1. ?��?头部信息�?
\`\`\`
**?�务�?*：[?�司?�]
**贷款?�质**：[?�边/?�团/?�券/贸�?]
**贷款?��?**：[?��??��?种]
**?��?�?*：[如�?]
**?��?**：[如�?]
**母公??*：[如�?]
**行�?**：[行�??�类]
\`\`\`

2. 近�?负面信息（�??��?负面?�闻?�显示�?�?
\`\`\`
近�?负面信息�?
- [YYYY-MM-DD] [事件主旨，�??��?]
\`\`\`

3. 一?��??��?????��?
- 段落式�?�?+ 表格?�据?��?
- ?�注风险?�间维度（短??中�?/?��?�?

4. 二、�??��??��?素�?
- ?��??�据（�??�润XX亿、�??�XX%�?
- 评级?�况（�?引用穆迪/?�普/?��?�?
- 流动?��???

5. 三、�??�注跟�??�点�?
- 详�?说�??�由?��?警�???
- ?��??�执行�??�控建议

6. 综�?评估�?
- 简洁总�?风险结论
- ?��?结尾：「�?认为?�?�更为�?警户?��??��?级�?类�?请�??��?风险管�??��??�。�?

7. 署�?�?
\`\`\`
风险管�???
[当天?��?，格式�?YYYY年MM?�DD?�]
\`\`\`

**?��?要点�?*
- ?�接?��?洁、�??��???
- 风险?�患必须?��??�数?�支??
- 缓�??��?必须引用?��??��?
- 跟�??�点必须?��?确�?预警?�值`;

    const RISK_ANALYSIS_PROMPT_TEMPLATE = `请为以�??�务人�??��?业�?风险?�控?��?估报?��?

**?�本信息�?*
- ?�务人�?称�?{debtorName}
- 贷款?�质：{loanType}
- 贷款?��?：{loanAmount}
- ?��?�?母公?��?{guarantor}
- ?��?：{collateral}
- 行�??�类：{industry}

**贷款类�??��??��??��?（Step 1.5 - 必须?�据贷款?�质应用）�?**
{loanTypeIndicators}

**行�?风险?��??�考�?**
{industryIndicators}

请严?��??�SKILL规�??��?完整?��?，�??��?
1. ?��?头部信息（债务人、贷款性质?��?业�?�?
2. 近�?负面信息?��?结�?（�??��?不显示此?��?
3. 一?��??��?????��?段落�?表格?�据�?
   - 必须应用上述贷款类�??��??��?
   - ?�注风险?�间维度（短??中�?/?��?�?
4. 二、�??��??��?素�??��??�据?��?�?
5. 三、�??�注跟�??�点（详细�?警�??��?
   - ?�据贷款类�??�出?��?跟�?建议
6. 综�?评估?��?�?
7. 风险管�??�署?��??��?

**?�据?��??��?求�?**
- 优�?使用?�?�财?�数?��?�?��/?�年??年报�?
- 如数?��?�?个�?，�?须�?注时?��???
- 禁止?��?年Q2?��?使用两年?�年?�数??

**?�别注�?�?*
- 禁止使用emoji
- 禁止使用乐�??�语（�??�稳?�」「强?�」「韧?�」�?
- 仅�??��?�??�普/?��?评级
- 表格?��?须空一�?
- 使用简体中?�`;


    /**
     * ?��??�模�?
     */
    function init() {
        bindEvents();
    }

    /**
     * 綁�?事件
     */
    function bindEvents() {
        // ?��??��??��? (首�? - ??UI)
        document.getElementById('homeGenerateReport')?.addEventListener('click', () => {
            if (validateForm('home')) {
                startReportGeneration('home');
            }
        });

        // ?�覽?��? (Modal ??- 保�??��???
        document.getElementById('previewReport')?.addEventListener('click', () => {
            if (validateForm('modal')) {
                generatePreview('modal');
            }
        });

        // 導出 Word (Modal ??
        document.getElementById('generateWord')?.addEventListener('click', () => {
            if (validateForm('modal')) {
                generateWordDocument('modal');
            }
        });

        // 返�??��?
        document.getElementById('backToForm')?.addEventListener('click', () => {
            document.getElementById('reportResultPage')?.classList.add('hidden');
        });

        // 複製?��?
        document.getElementById('copyReport')?.addEventListener('click', () => {
            const content = window._generatedReport || '';
            navigator.clipboard.writeText(content).then(() => {
                alert('?��??�容已�?製到?�貼??);
            });
        });

        // 下�? Word (結�???
        document.getElementById('downloadWord')?.addEventListener('click', () => {
            if (window._generatedReport) {
                generateWordFromContent(window._generatedReport);
            }
        });

        // 從�?覽�???
        document.getElementById('downloadFromPreview')?.addEventListener('click', () => {
            generateWordDocument(); // ?�裡?�用之�??�數?�即??
        });

        // ?��??�覽彈�?
        document.getElementById('closePreview')?.addEventListener('click', closePreviewModal);
        document.getElementById('closePreviewBtn')?.addEventListener('click', closePreviewModal);
        document.querySelector('.modal-overlay')?.addEventListener('click', closePreviewModal);
    }

    /**
     * 驗�?表單
     */
    function validateForm(source = 'modal') {
        const prefix = source === 'home' ? 'home' : '';
        const debtorId = prefix ? `${prefix}DebtorName` : 'debtorName'; // 注�?大�?�? homeDebtorName vs debtorName
        /* 
           注�?：�??�ID??homeDebtorName (camelCase)
           Modal ID ??debtorName
        */

        // 對�? ID ?��?
        const idMap = {
            debtor: source === 'home' ? 'homeDebtorName' : 'debtorName'
        };

        const debtorInput = document.getElementById(idMap.debtor);
        const debtorName = debtorInput?.value.trim();

        if (!debtorName) {
            alert('請輸?�債?�人?�稱');
            debtorInput?.focus();
            return false;
        }

        // 行業已改?��?必填，無?�驗�?

        return true;
    }

    /**
     * ?��?表單?��?
     */
    function getFormData(source = 'modal') {
        const loanTypeMap = {
            'bilateral': '?��?貸款',
            'syndicated': '?�?�貸�?,
            'bond': '?�券?��?',
            'trade': '貿�??��?',
            'project': '?�目?��?'
        };

        const prefix = source === 'home' ? 'home' : '';
        // ID ?��? Helper
        const getId = (base) => {
            if (source === 'home') {
                // 首�? ID ?��?: homeBase (e.g., homeDebtorName)
                return `home${base.charAt(0).toUpperCase() + base.slice(1)}`;
            }
            return base; // Modal ID ?��?: base (e.g., debtorName)
        };

        // ?��?行業?��?：�??�使??input ?�由輸入，Modal 使用 select
        let industry = '';
        let industryId = '';

        if (source === 'home') {
            // 首�?：�??�自?�輸?��?行業?�本
            const industryInput = document.getElementById('homeIndustryInput');
            const inputValue = industryInput?.value.trim() || '';

            if (inputValue) {
                // ?�試?��??�設行業（去??emoji�?
                const cleanedInput = inputValue.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim();
                const matched = IndustryDataModule.getAllIndustries().find(
                    ind => ind.nameZh === cleanedInput || ind.name === cleanedInput
                );
                if (matched) {
                    industry = matched.nameZh;
                    industryId = matched.id;
                } else {
                    // ?�戶?��?輸入?��?業�??�接使用
                    industry = inputValue;
                    industryId = 'custom';
                }
            }
            // inputValue ?�空??industry ?�空，由 AI ?��??�斷
        } else {
            // Modal：使??select 下�??��?
            const industrySelect = document.getElementById(getId('industrySelect'));
            industryId = industrySelect?.value;
            const matchedIndustry = (industryId && industryId !== 'auto')
                ? IndustryDataModule.getIndustryById(industryId)
                : null;
            industry = matchedIndustry?.nameZh || '';
        }

        return {
            debtorName: document.getElementById(getId('debtorName'))?.value.trim(),
            loanType: loanTypeMap[document.getElementById(getId('loanType'))?.value] || '',
            loanAmount: document.getElementById(getId('loanAmount'))?.value.trim(),
            industry: industry, // 如�??�空?�由 AI ?�斷
            industryId: industryId,
            guarantor: document.getElementById(getId('guarantor'))?.value.trim(),
            collateral: document.getElementById(getId('collateral'))?.value.trim(),
            date: formatDate(new Date())
        };
    }


    /**
     * ?��??�日?��?簡�?中�??��?�?
     */
    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}�?{month}??{day}?�`;
    }

    /**
     * ??UI：�?始報?��??��?程�??�新?��?顯示?�度�?
     */
    async function startReportGeneration(source = 'home') {
        const data = getFormData(source);

        // 檢查 API ?�置
        if (typeof ApiConfig === 'undefined' || !ApiConfig.isConfigured()) {
            alert('請�??�置 API 設�?（�??�「API 設�??��??��?');
            return;
        }

        // ?��??��???sessionStorage
        sessionStorage.setItem('reportGenerationData', JSON.stringify(data));

        // ?�新?��?顯示?�度
        // 使用 URL 參數傳遞債務人名稱（更可靠）
        const encodedName = encodeURIComponent(data.debtorName || '未知公司');
        const progressWindow = window.open('generating.html?debtor=' + encodedName, '_blank');

        // 等�??��?????�好
        await new Promise(resolve => {
            const handler = (event) => {
                if (event.data.type === 'progressPageReady') {
                    window.removeEventListener('message', handler);
                    resolve();
                }
            };
            window.addEventListener('message', handler);
            setTimeout(resolve, 2000);
        });

        // ?�送進度?�新
        const sendProgress = (step, status, percent, message, thinking = '') => {
            if (progressWindow && !progressWindow.closed) {
                progressWindow.postMessage({
                    type: 'progress',
                    step, status, percent, message, thinking
                }, '*');
            }
        };

        try {
            // Step 1: 負面?��??��?
            sendProgress(1, 'active', 5, '�?��?��?負面?��??��?...',
                '讓�??��?索�?下這�??�司?�近�?沒�?什麼�??�新??..');
            await delay(500);
            sendProgress(1, 'active', 10, '�?��檢索?��?資�?...',
                '?��??��??�去 60 天�??��??��??�監管公?�、�?律訴訟�?資�?...');

            const negativeNews = await scanNegativeNews(data.debtorName, data.guarantor);

            sendProgress(1, 'completed', 25, '負面?��??��?完�?',
                negativeNews.includes('?��?�?) ?
                    '好�?，暫?��??�發?��?大�??�新?��? :
                    '?�現了�?些�?要�?注�?資�?，�??�在?��?中詳細說?��?);
            await delay(800);

            // Step 2: 財�??��??��?
            sendProgress(2, 'active', 30, '�?��?��?財�??��?...',
                '?�在讓�?來收?�這�??�司?�財?��???..');
            await delay(500);
            sendProgress(2, 'active', 40, '�?��?��?評�?資�?...',
                '?��??��?穆迪?��??�、�?誉�?評�?，以?��??��?財�??�表?��?...');

            const financialData = await collectFinancialData(data.debtorName);

            sendProgress(2, 'completed', 50, '財�??��??��?完�?',
                '財�??��?已�??��?好�?，�??��?級、收?�、�??��??�鍵?��???);
            await delay(800);

            // Step 3: ?��??��?
            sendProgress(3, 'active', 55, '�?��?��?風險?��?...',
                '好�?，現?��?來�??��??�這�?資�?，撰寫風?��?估報??..');
            await delay(500);
            sendProgress(3, 'active', 65, '�?��?�寫?��??�容...',
                '?��??��? ' + (data.loanType || '貸款') + ' ?�特?��??�用對�??�風?��?標進�??��?...');

            const reportContent = await generateReportContent(data, negativeNews, financialData);

            sendProgress(3, 'completed', 80, '?��??�容?��?完�?',
                '?��?主�?已�?完�?，現?�進�??�後�?質�?檢查...');
            await delay(800);

            // Step 4: 質�?檢查
            sendProgress(4, 'active', 85, '�?��?��?質�?檢查...',
                '讓�?檢查一下報?�是?�符??SKILL.MD 規�?...');
            await delay(500);
            sendProgress(4, 'active', 92, '�?��確�??��?規�?...',
                '確�?沒�?使用禁止?��?，�?級�?源�??��?大�??��?�?..');

            const finalReport = await qualityCheck(reportContent);

            sendProgress(4, 'completed', 100, '?��??��?完�?�?,
                '???��?已�?準�?好�?！正?�跳轉到結�??�面...');

            // ?��??��?
            sessionStorage.setItem('generatedReport', finalReport);

            // 跳�??��??��?
            await delay(1500);
            if (progressWindow && !progressWindow.closed) {
                progressWindow.location.href = 'report-result.html';
            }

        } catch (error) {
            console.error('?��??��?失�?:', error);
            if (progressWindow && !progressWindow.closed) {
                progressWindow.postMessage({ type: 'error', message: error.message }, '*');
            }
        }
    }

    /**
     * ?�置?�度 UI
     */
    function resetProgress() {
        document.querySelectorAll('.gen-step').forEach(step => {
            step.classList.remove('active', 'completed');
        });
        document.getElementById('genProgressBar').style.width = '0%';
        document.getElementById('genProgressText').textContent = '0%';
    }

    /**
     * ?�新步�??�度
     */
    function updateStepProgress(stepNum, status) {
        const step = document.querySelector(`.gen-step[data-step="${stepNum}"]`);
        if (step) {
            step.classList.remove('active', 'completed');
            step.classList.add(status);
        }
    }

    /**
     * ?�新?�度�?
     */
    function updateProgressBar(percent) {
        document.getElementById('genProgressBar').style.width = `${percent}%`;
        document.getElementById('genProgressText').textContent = `${percent}%`;
    }

    /**
     * ?��??��??�覽（使??AI API�? 保�???Modal ?�能
     */
    async function generatePreview() {
        const data = getFormData();
        const previewBtn = document.getElementById('previewReport');
        const previewContent = document.getElementById('reportPreviewContent');

        // 檢查 API ?�否已�?�?
        if (typeof ApiConfig === 'undefined' || !ApiConfig.isConfigured()) {
            // 如�? API ?��?置�?顯示?��?模板
            previewContent.innerHTML = generateReportHtml(data);
            document.getElementById('reportPreviewModal')?.classList.remove('hidden');
            return;
        }

        // 顯示載入?�??
        previewBtn.disabled = true;
        previewBtn.textContent = '?��?�?..';

        try {
            // 使用 AI API ?��??��?
            const aiReport = await generateAIReport(data);

            // �?Markdown 轉�???HTML（簡?��??��?
            const htmlContent = markdownToHtml(aiReport);

            previewContent.innerHTML = `
                <div class="report-preview-wrapper ai-generated">
                    <div class="ai-badge">AI ?��?（符??SKILL.MD 規�?�?/div>
                    ${htmlContent}
                </div>
            `;

            // ?��??��??�報?�內�?
            window._generatedReport = aiReport;

        } catch (error) {
            console.error('AI ?��??��?失�?:', error);
            // ?�退?��??�模??
            previewContent.innerHTML = `
                <div class="error-notice">AI ?��?失�?�?{error.message}</div>
                ${generateReportHtml(data)}
            `;
        } finally {
            previewBtn.disabled = false;
            previewBtn.textContent = '?�覽?��?';
        }

        // 顯示彈�?
        document.getElementById('reportPreviewModal')?.classList.remove('hidden');
    }

    /**
     * 使用 AI API ?��?符�? SKILL.MD 規�??�報?��?多步驟�?業�?程�?
     * 
     * 流�?�?
     * Step 1: 負面?��??��?（�???0天�?
     * Step 2: 財�??��??��?（�??��?年報/年報�?
     * Step 3: ?��??�容?��?
     * Step 4: 質�?檢查?�修�?
     */
    async function generateAIReport(data) {
        const progressCallback = (step, message) => {
            updateProgressUI(step, message);
        };

        try {
            // Step 1: 負面?��??��?
            progressCallback(1, '�?��?��?近�?負面?��?...');
            const negativeNews = await scanNegativeNews(data.debtorName, data.guarantor);
            await delay(2000); // 緩�? 2 �?

            // Step 2: 財�??��??��?
            progressCallback(2, '�?��?��??�?�財?�數??..');
            const financialData = await collectFinancialData(data.debtorName);
            await delay(2000); // 緩�? 2 �?

            // Step 3: ?��??��?
            progressCallback(3, '�?��?��?風險評估?��?...');
            const report = await generateReportContent(data, negativeNews, financialData);
            await delay(2000); // 緩�? 2 �?

            // Step 4: 質�?檢查
            progressCallback(4, '�?��?��?質�?檢查...');
            const finalReport = await qualityCheck(report);

            progressCallback(5, '?��??��?完�?');
            return finalReport;

        } catch (error) {
            console.error('多步驟報?��??�失??', error);
            // ?�退?�單步�???
            return await generateSingleStepReport(data);
        }
    }

    /**
     * 延遲?�數（避??API 並發?�快�?
     */
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    /**
     * Step 1: 負面?��??��?
     */
    async function scanNegativeNews(debtorName, guarantor) {
        const prompt = `请为以�??�司进�?�?0天�??�新?�扫?��?

主�?�?{debtorName}
${guarantor ? `?��?�?母公?��?${guarantor}` : ''}

**?�索?�点�?*
1. ?�务违约/信用事件
2. 评级下�?/负面展�?
3. ?�大诉讼/?�管处�?
4. 经营?�难/裁�?/?��?
5. 管�?层�????�控?��?
6. 行�??�大负面事件

**输出要�?�?*
- 如�?负面信息，�??��??��??�出（格式�?[YYYY-MM-DD] 事件主旨�?
- 每条一行�?简洁�?�?
- 如�??�大负面信息，直?��?复「�??�大负面信息??
- 禁止使用emoji`;

        try {
            const result = await ApiConfig.generateContent(prompt, SKILL_SYSTEM_PROMPT);
            return result || '?��?大�??�信??;
        } catch (error) {
            console.warn('負面?��??��?失�?:', error);
            return '（�??�新?�扫?��??��??�用�?;
        }
    }

    /**
     * Step 2: 財�??��??��?
     */
    async function collectFinancialData(debtorName) {
        const prompt = `请为以�??�司?��??�?�公开财务?�据�?

?�司?�称�?{debtorName}

**?�要收?��??�据（�??��??��?序�?�?*
1. ?�?�信?��?级�?仅�?穆迪/?�普/?��?�?
2. ?�近财?��??��??�键?��?�?
   - ?�入/?�收
   - ?�?�润（�?比�??��?
   - EBITDA
   - 负债�?/?��???
   - ?��??��??��?
3. ?�务?��??��?（�??��?

**输出要�?�?*
- 使用Markdown表格?�现?�据
- ?�确?�注?�据?�止?��??�来�?
- 如数?��??�用，注?�「�??�公开?�据??
- 禁止使用乐�??�语（�??�稳?�」「强?�」�?
- ?��?述�?实�?不�?评价`;

        try {
            const result = await ApiConfig.generateContent(prompt, SKILL_SYSTEM_PROMPT);
            return result || '?��??��?财务?�据';
        } catch (error) {
            console.warn('財�??��??��?失�?:', error);
            return '（财?�数?�收?��??��??�用�?;
        }
    }

    /**
     * ?��?貸款類�??��??��??��?（SKILL.MD Step 1.5�?
     */
    function getLoanTypeIndicators(loanType) {
        const indicators = {
            '?��?貸款': `
| ?��??��? | 预警?��?| 跟�??�点 |
|:---------|:---------|:---------|
| DSCR (?�债�??��?) | <1.2x | 要�??�务人�?供现?��?预�? |
| ?�息保�??�数 | <2.0x | 评估?�息?��??��? |
| 流动比�? | <1.0x | ?�注?��??�债�???|

**跟�?建议**：�?�?��?��?财务?�表，�??��?款�?度`,

            '?�?�貸�?: `
| ?��??��? | 预警?��?| 跟�??�点 |
|:---------|:---------|:---------|
| Financial Covenants | 任�?breach | 立即?�动信息�??沟�?|
| DSCR | <1.25x | 与牵头�?确认waiver?�能??|
| ?��???(Debt/EBITDA) | >4.0x | ?�注covenant headroom |

**跟�?建议**：关注银?�通函?�covenant测�??��??�agent bank?�知`,

            '?�券?��?': `
| ?��??��? | 预警?��?| 跟�??�点 |
|:---------|:---------|:---------|
| 信用?�差 (Credit Spread) | ?�大>100bps | 市场对�?行人信用?�忧 |
| ?��?评级?�动 | ?�级/展�?负面 | 评估?�否?�?��? |
| ?�券价格 | <?��?0% | ?�注违约风险 |

**跟�?建议**：�??��?级�??�价?�、�?级�??�、�?行人?��?`,

            '貿�??��?': `
| ?��??��? | 预警?��?| 跟�??�点 |
|:---------|:---------|:---------|
| 账�??��? | >90天�???| ?��?贸�??��???|
| 买方信用 | 买方?�级/违约 | 评估?�款风险 |
| ?��??��? | ?��??�疵 | 确认UCP600?��???|

**跟�?建议**：核?��?票、�??��?实性�??�控买方付款记�?`,

            '?�目?��?': `
| ?��??��? | 预警?��?| 跟�??�点 |
|:---------|:---------|:---------|
| LTV (贷款价值�?) | >70% | ?�注?�押?�价?�波??|
| DSCR | <1.3x | 评估项目?��?流�???|
| ?�押?�估??| 较�??��?�?10% | 要�?补�??��??��??��?�?|

**跟�?建议**：�??�抵?��??�估，�??�项?��??�数?�`
        };

        return indicators[loanType] || '（请?�据?��?贷款?�质应用?��??��??��??��?';
    }

    /**
     * Step 3: ?��??��??�容
     */
    async function generateReportContent(data, negativeNews, financialData) {
        // ?��?行業風險?��?
        const industryIndicators = getIndustryIndicators(data.industryId);

        // ?��?貸款類�??��??��?（SKILL.MD Step 1.5�?
        const loanTypeIndicators = getLoanTypeIndicators(data.loanType);

        // ?�斷行業來�?
        const industryInfo = data.industry
            ? `行�??�类�?{data.industry}（用?��?定�?`
            : '行�??�类：请?�据?�司业务?��??�断';

        const prompt = `请根?�以下信?��??��?业�?**风险?�控?��?估报??*�?

## ?�本信息
- ?�务人�?称�?${data.debtorName}
- 贷款?�质�?{data.loanType || '?��?�?}
- 贷款?��?�?{data.loanAmount || '?��?�?}
- ?��?�?母公?��?${data.guarantor || '??}
- ?��?�?{data.collateral || '??}
- ${industryInfo}

## 近�?负面信息?��?结�?
${negativeNews}

## 财务?�据
${financialData}

## 贷款类�??��??��??��?（Step 1.5 - 必须应用�?
${loanTypeIndicators}

## 行�?风险?��??��?
${industryIndicators}

---

**请严?��??�以下�??��??��??�报?��?**

1. **?��?头部**（债务人、贷款性质?��?额、�?保人?�押?�、�?业�?

2. **近�?负面信息**（�??��??�信?��??�示，�??��??�本?��?

3. **一?��??��??????*
   - 段落式�?述�?项�???
   - ?�表?��??�关?�财?�数??
   - ?�注风险?�间维度（短??中�?/?��?�?

4. **二、�??��??��?�?*
   - ?��??�据?��?（�??�润XX亿、�??�XX%�?
   - 评级?�况表格（�?穆迪/?�普/?��?�?
   - 流动?��???

5. **三、�??�注跟�??�点**
   - ?�确?��??��?�?
   - ?��??��?警�???
   - ?�执行�?行动建议

6. **综�?评估**（�?段�??��?�?
   结尾必须?��??��?认为?�?�更为�?警户?��??��?级�?类�?请�??��?风险管�??��??�。�?

7. **署�?**
   风险管�???
   ${formatDateChinese(new Date())}`;

        const result = await ApiConfig.generateContent(prompt, SKILL_SYSTEM_PROMPT);
        return result;
    }

        /**
     * Step 4: 質量檢查（加強版）
     * 驗證報告內容完整性，防止空內容或垃圾輸出
     */
    async function qualityCheck(report) {
        // === 第一階段：基本驗證 ===
        if (!report || typeof report !== 'string') {
            throw new Error('報告內容為空，請重新生成');
        }

        const trimmedReport = report.trim();
        
        // 最低長度驗證（防止垃圾輸出）
        const MIN_REPORT_LENGTH = 500;  // 最少 500 字符
        if (trimmedReport.length < MIN_REPORT_LENGTH) {
            throw new Error(`報告內容過短（${trimmedReport.length}字符），可能生成失敗，請重試`);
        }

        // === 第二階段：必要段落檢查 ===
        const requiredSections = [
            { pattern: /风险可控性评估|風險可控性評估/, name: '標題' },
            { pattern: /基本信息|基本資訊/, name: '基本信息' },
            { pattern: /风险管理部|風險管理部/, name: '署名' }
        ];

        const missingSections = requiredSections.filter(
            section => !section.pattern.test(trimmedReport)
        );

        if (missingSections.length > 0) {
            console.warn('報告缺少必要段落:', missingSections.map(s => s.name));
            // 不阻止輸出，但記錄警告
        }

        // === 第三階段：AI 規範檢查 ===
        const checkPrompt = `请检验以下贷后风险评估报告，并修正任何不符合规范的内容：

${trimmedReport}

---

**检验标准**
1. 是否使用了emoji？→ 删除所有emoji
2. 是否使用了主观用语（稳健、强劲、韧性）？→ 替换为客观表述
3. 是否引用了国际评级机构？→仅允许大公/中诚信/联合
4. 是否给出建议五级分类？→ 删除相关内容
5. 结尾是否有「我们认为」「更为警惕...」？→确保存在
6. 是否有风险管理部署名+日期？→确保存在
7. 表格是否空一行分隔？→确保格式正确

**输出要求**
- 直接输出修正后的完整报告
- 不要输出检验说明
- 保持简体中文`;

        try {
            const result = await ApiConfig.generateContent(checkPrompt, SKILL_SYSTEM_PROMPT);
            
            // 驗證 AI 返回的結果
            if (!result || result.trim().length < MIN_REPORT_LENGTH) {
                console.warn('質量檢查返回內容過短，使用原報告');
                return trimmedReport;
            }
            
            return result.trim();
        } catch (error) {
            console.warn('質量檢查失敗，使用原報告:', error);
            return trimmedReport;  // 備援：返回原報告
        }
    }

    /**
     * ?�步?��??��?（�??�?��?�?
     */
    async function generateSingleStepReport(data) {
        const industryIndicators = getIndustryIndicators(data.industryId);

        const userPrompt = RISK_ANALYSIS_PROMPT_TEMPLATE
            .replace('{debtorName}', data.debtorName || '?��?�?)
            .replace('{loanType}', data.loanType || '?��?�?)
            .replace('{loanAmount}', data.loanAmount || '?��?�?)
            .replace('{guarantor}', data.guarantor || '??)
            .replace('{collateral}', data.collateral || '??)
            .replace('{industry}', data.industry || '?�AI?�动?�断')
            .replace('{industryIndicators}', industryIndicators);

        const report = await ApiConfig.generateContent(userPrompt, SKILL_SYSTEM_PROMPT);
        return report;
    }

    /**
     * ?��??�中?�日??
     */
    function formatDateChinese(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}�?{month}??{day}?�`;
    }

    /**
     * ?�新?�度 UI
     */
    function updateProgressUI(step, message) {
        const progressEl = document.getElementById('reportProgress');
        if (progressEl) {
            progressEl.innerHTML = `
                <div class="progress-step step-${step}">
                    <span class="progress-indicator"></span>
                    <span class="progress-text">${message}</span>
                </div>
            `;
        }
        console.log(`[Step ${step}] ${message}`);
    }

    /**
     * ?��?行業風險?��?
     */
    function getIndustryIndicators(industryId) {
        if (!industryId || typeof IndustryDataModule === 'undefined') {
            return '?�無行業?��??��?';
        }

        const industry = IndustryDataModule.getIndustryById(industryId);
        if (!industry) {
            return '?�無行業?��??��?';
        }

        // 構建?��?字符�?
        let indicators = `行業�?{industry.nameZh}\n`;
        indicators += `?�鍵?��?�?{industry.keyIndicators?.join('??) || '??}\n`;

        if (industry.riskFactors) {
            indicators += `\n主�?風險?��?：\n`;
            industry.riskFactors.forEach((factor, i) => {
                indicators += `${i + 1}. ${factor}\n`;
            });
        }

        return indicators;
    }

    /**
     * 簡單??Markdown �?HTML
     */
    function markdownToHtml(markdown) {
        if (!markdown) return '';

        let html = markdown
            // 標�?
            .replace(/^### (.+)$/gm, '<h4>$1</h4>')
            .replace(/^## (.+)$/gm, '<h3>$1</h3>')
            .replace(/^# (.+)$/gm, '<h2>$1</h2>')
            // 粗�?
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            // ?��?
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            // ?�表
            .replace(/^- (.+)$/gm, '<li>$1</li>')
            // 表格（簡?��??��?
            .replace(/\|(.+)\|/g, (match, content) => {
                const cells = content.split('|').map(c => c.trim());
                return '<tr>' + cells.map(c => `<td>${c}</td>`).join('') + '</tr>';
            })
            // ?��?
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>');

        // ?�裹?�表
        html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');

        // ?�裹段落
        html = '<p>' + html + '</p>';

        return html;
    }

    /**
     * ?��??�覽彈�?
     */
    function closePreviewModal() {
        document.getElementById('reportPreviewModal')?.classList.add('hidden');
    }

    /**
     * ?��??��? HTML ?�容
     */
    function generateReportHtml(data) {
        return `
            <div class="report-preview-wrapper">
                <h2 class="report-title">${data.debtorName} 風險?�控?��?�?/h2>
                
                <div class="report-header-info">
                    <table class="info-table">
                        <tr><td><strong>?��?�?/strong></td><td>${data.debtorName}</td></tr>
                        ${data.loanType ? `<tr><td><strong>貸款?�質</strong></td><td>${data.loanType}</td></tr>` : ''}
                        ${data.loanAmount ? `<tr><td><strong>貸款?��?</strong></td><td>${data.loanAmount}</td></tr>` : ''}
                        ${data.guarantor ? `<tr><td><strong>?��?�?母公??/strong></td><td>${data.guarantor}</td></tr>` : ''}
                        ${data.collateral ? `<tr><td><strong>?��?</strong></td><td>${data.collateral}</td></tr>` : ''}
                        <tr><td><strong>行業</strong></td><td>${data.industry}</td></tr>
                    </table>
                </div>

                <div class="report-section">
                    <h3>一?�主要風?�隱??/h3>
                    <p class="placeholder-text">[請�??�具體風?��??�內容]</p>
                    <p>?��?${data.industry}行業?��?，�??��??�注以�?風險�?/p>
                    <ul>
                        <li>行業?��??�風??/li>
                        <li>經�??��?流�???/li>
                        <li>市場競爭?��?</li>
                    </ul>
                </div>

                <div class="report-section">
                    <h3>二、主要緩?��?�?/h3>
                    <p class="placeholder-text">[請�??�具體緩?��?素]</p>
                    <ul>
                        ${data.guarantor ? `<li>?��?人�?${data.guarantor}</li>` : ''}
                        ${data.collateral ? `<li>?��?�?{data.collateral}</li>` : ''}
                        <li>企業財�??��?/li>
                    </ul>
                </div>

                <div class="report-section">
                    <h3>三、�??��?�?/h3>
                    <p class="placeholder-text">[請�??�具體�??��?求]</p>
                    <ul>
                        <li>定�??��?財�??�表</li>
                        <li>??��行業?��?</li>
                        <li>?�注負面?��?</li>
                    </ul>
                </div>

                <div class="report-conclusion">
                    <p>綜�??�述�?風險審�?結�???strong>風險?�控</strong>?��?認為?�變更?��?警戶?�調?��?級�?類�?請�??��?風險管�??��??��?/p>
                </div>

                <div class="report-signature">
                    <p>風險管�???/p>
                    <p>${data.date}</p>
                </div>
            </div>
        `;
    }

    /**
     * ?��? Word ?��?
     */
    async function generateWordDocument() {
        const data = getFormData();

        if (!Document || !Packer) {
            alert('Word ?��??��?庫�??�失?��?請刷?��??��?�?);
            return;
        }

        try {
            const doc = createWordDocument(data);
            const blob = await Packer.toBlob(doc);

            // ?��??�件??
            const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const fileName = `${data.debtorName}_風險?�控?��?估_${dateStr}.docx`;

            // 下�??�件
            saveAs(blob, fileName);

            // ?��??�覽彈�?
            closePreviewModal();

            // 顯示?��??�示
            showToast('Word ?��?已�??��??�並下�?');
        } catch (error) {
            console.error('?��? Word ?��?失�?:', error);
            alert('?��? Word ?��?失�?，�?稍�??�試');
        }
    }

    /**
     * ?�建 Word ?��?
     */
    function createWordDocument(data) {
        const tableBorder = { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' };
        const cellBorders = { top: tableBorder, bottom: tableBorder, left: tableBorder, right: tableBorder };

        // 構建信息表格�?
        const infoRows = [];

        infoRows.push(createTableRow('?��?�?, data.debtorName, cellBorders));
        if (data.loanType) infoRows.push(createTableRow('貸款?�質', data.loanType, cellBorders));
        if (data.loanAmount) infoRows.push(createTableRow('貸款?��?', data.loanAmount, cellBorders));
        if (data.guarantor) infoRows.push(createTableRow('?��?�?母公??, data.guarantor, cellBorders));
        if (data.collateral) infoRows.push(createTableRow('?��?', data.collateral, cellBorders));
        infoRows.push(createTableRow('行業', data.industry, cellBorders));

        const doc = new Document({
            styles: {
                default: {
                    document: {
                        run: {
                            font: 'Microsoft YaHei',
                            size: 24 // 12pt
                        }
                    }
                },
                paragraphStyles: [
                    {
                        id: 'Heading1',
                        name: 'Heading 1',
                        basedOn: 'Normal',
                        next: 'Normal',
                        quickFormat: true,
                        run: { size: 32, bold: true, font: 'Microsoft YaHei' },
                        paragraph: { spacing: { before: 240, after: 120 } }
                    },
                    {
                        id: 'Heading2',
                        name: 'Heading 2',
                        basedOn: 'Normal',
                        next: 'Normal',
                        quickFormat: true,
                        run: { size: 28, bold: true, font: 'Microsoft YaHei' },
                        paragraph: { spacing: { before: 200, after: 100 } }
                    }
                ]
            },
            numbering: {
                config: [
                    {
                        reference: 'bullet-list',
                        levels: [{
                            level: 0,
                            format: LevelFormat.BULLET,
                            text: '??,
                            alignment: AlignmentType.LEFT,
                            style: { paragraph: { indent: { left: 720, hanging: 360 } } }
                        }]
                    }
                ]
            },
            sections: [{
                properties: {
                    page: {
                        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
                    }
                },
                children: [
                    // 標�?
                    new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 },
                        children: [
                            new TextRun({
                                text: `${data.debtorName} 風險?�控?��?估`,
                                bold: true,
                                size: 36,
                                font: 'Microsoft YaHei'
                            })
                        ]
                    }),

                    // 信息表格
                    new Table({
                        columnWidths: [2500, 6860],
                        rows: infoRows
                    }),

                    // 空�?
                    new Paragraph({ spacing: { before: 200, after: 200 }, children: [] }),

                    // 一?�主要風?�隱??
                    new Paragraph({
                        heading: HeadingLevel.HEADING_2,
                        children: [new TextRun({ text: '一?�主要風?�隱??, bold: true })]
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: '[請�??�具體風?��??�內容]', italics: true, color: '888888' })]
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: `?��?${data.industry}行業?��?，�??��??�注以�?風險：` })]
                    }),
                    new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: '行業?��??�風?? })]
                    }),
                    new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: '經�??��?流�??? })]
                    }),
                    new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: '市場競爭?��?' })]
                    }),

                    // 空�?
                    new Paragraph({ spacing: { before: 100 }, children: [] }),

                    // 二、主要緩?��?�?
                    new Paragraph({
                        heading: HeadingLevel.HEADING_2,
                        children: [new TextRun({ text: '二、主要緩?��?�?, bold: true })]
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: '[請�??�具體緩?��?素]', italics: true, color: '888888' })]
                    }),
                    ...(data.guarantor ? [new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: `?��?人�?${data.guarantor}` })]
                    })] : []),
                    ...(data.collateral ? [new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: `?��?�?{data.collateral}` })]
                    })] : []),
                    new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: '企業財�??��? })]
                    }),

                    // 空�?
                    new Paragraph({ spacing: { before: 100 }, children: [] }),

                    // 三、�??��?�?
                    new Paragraph({
                        heading: HeadingLevel.HEADING_2,
                        children: [new TextRun({ text: '三、�??��?�?, bold: true })]
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: '[請�??�具體�??��?求]', italics: true, color: '888888' })]
                    }),
                    new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: '定�??��?財�??�表' })]
                    }),
                    new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: '??��行業?��?' })]
                    }),
                    new Paragraph({
                        numbering: { reference: 'bullet-list', level: 0 },
                        children: [new TextRun({ text: '?�注負面?��?' })]
                    }),

                    // 空�?
                    new Paragraph({ spacing: { before: 200 }, children: [] }),

                    // 結�?
                    new Paragraph({
                        children: [
                            new TextRun({ text: '綜�??�述�?風險審�?結�??? }),
                            new TextRun({ text: '風險?�控', bold: true }),
                            new TextRun({ text: '?��?認為?�變更?��?警戶?�調?��?級�?類�?請�??��?風險管�??��??��? })
                        ]
                    }),

                    // 空�?
                    new Paragraph({ spacing: { before: 400 }, children: [] }),

                    // 署�?
                    new Paragraph({
                        children: [new TextRun({ text: '風險管�??? })]
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: data.date })]
                    })
                ]
            }]
        });

        return doc;
    }

    /**
     * ?�建表格�?
     */
    function createTableRow(label, value, borders) {
        return new TableRow({
            children: [
                new TableCell({
                    borders: borders,
                    width: { size: 2500, type: WidthType.DXA },
                    shading: { fill: 'F5F5F5', type: ShadingType.CLEAR },
                    verticalAlign: VerticalAlign.CENTER,
                    children: [new Paragraph({
                        children: [new TextRun({ text: label, bold: true, font: 'Microsoft YaHei' })]
                    })]
                }),
                new TableCell({
                    borders: borders,
                    width: { size: 6860, type: WidthType.DXA },
                    verticalAlign: VerticalAlign.CENTER,
                    children: [new Paragraph({
                        children: [new TextRun({ text: value, font: 'Microsoft YaHei' })]
                    })]
                })
            ]
        });
    }

    /**
     * 顯示?�示信息
     */
    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast-message';
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('show');
        }, 100);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ?��? API
    return {
        init,
        generateWordDocument
    };
})();

// DOM 載入完�?後�?始�?
document.addEventListener('DOMContentLoaded', () => {
    ReportGeneratorModule.init();
});

