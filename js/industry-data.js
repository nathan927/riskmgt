/**
 * 行業數據模組 - 各行業貸後重點
 * 處理29個行業的風險指標展示及搜索功能
 */

const IndustryDataModule = (() => {
    // 行業數據配置（從 risk-manager skill 提取）
    const industries = [
        { id: '01', name: '证券公司', nameZh: '證券公司', icon: '📈', file: '01-securities.md', overviewFile: '01-securities-overview.md', keywords: ['佣金率', '两融余额', '自营收益率', '净资本'] },
        { id: '02', name: '船舶租赁', nameZh: '船舶租賃', icon: '🚢', file: '02-ship-leasing.md', overviewFile: '02-ship-leasing-overview.md', keywords: ['BDI', 'SCFI', '船舶利用率', 'LTV'] },
        { id: '03', name: '飞机租赁', nameZh: '飛機租賃', icon: '✈️', file: '03-aircraft-leasing.md', overviewFile: '03-aircraft-leasing-overview.md', keywords: ['租金收益率', '机龄', 'DSCR'] },
        { id: '04', name: '香港房地产', nameZh: '香港房地產', icon: '🏢', file: '04-hk-real-estate.md', overviewFile: '04-hk-realestate-overview.md', keywords: ['空置率', '住宅均价', '租金回报'] },
        { id: '05', name: '内地房地产', nameZh: '內地房地產', icon: '🏗️', file: '05-mainland-real-estate.md', overviewFile: '05-cn-realestate-overview.md', keywords: ['去化周期', '预售资金监管', '三道红线'] },
        { id: '06', name: '数据中心', nameZh: '數據中心', icon: '🖥️', file: '06-data-center.md', overviewFile: '06-datacenter-overview.md', keywords: ['PUE', '上架率', '电费成本'] },
        { id: '07', name: '绿色能源-上游', nameZh: '綠色能源-上游', icon: '☀️', file: '07-green-energy-manufacturing.md', overviewFile: '07-green-upstream-overview.md', keywords: ['硅料价格', '组件毛利率'] },
        { id: '08', name: '绿色能源-电站', nameZh: '綠色能源-電站', icon: '🔋', file: '08-green-energy-power-plants.md', overviewFile: '08-green-powerstation-overview.md', keywords: ['消纳率', '弃光率', '电站IRR'] },
        { id: '09', name: '储能系统', nameZh: '儲能系統', icon: '⚡', file: '09-energy-storage.md', overviewFile: '09-energy-storage-overview.md', keywords: ['循环次数', '容量衰减', '储能成本'] },
        { id: '11', name: '贵金属', nameZh: '貴金屬', icon: '🥇', file: '11-precious-metals.md', overviewFile: '11-precious-metals-overview.md', keywords: ['金价波动', '套保比例', 'VaR'] },
        { id: '12', name: '社交平台', nameZh: '社交平台', icon: '📱', file: '12-social-media.md', overviewFile: '12-social-platform-overview.md', keywords: ['DAU/MAU', 'ARPU', '内容安全'] },
        { id: '13', name: '电商平台', nameZh: '電商平台', icon: '🛒', file: '13-ecommerce.md', overviewFile: '13-ecommerce-overview.md', keywords: ['GMV', 'Take Rate', '物流成本'] },
        { id: '14', name: '大宗商品', nameZh: '大宗商品', icon: '🛢️', file: '14-commodity-trading.md', overviewFile: '14-commodities-overview.md', keywords: ['VaR', '套保比例', '存货周转'] },
        { id: '15', name: '酒店业', nameZh: '酒店業', icon: '🏨', file: '15-hotel.md', overviewFile: '15-hotel-overview.md', keywords: ['RevPAR', '入住率', 'ADR'] },
        { id: '16', name: '零售业', nameZh: '零售業', icon: '🏬', file: '16-retail.md', overviewFile: '16-retail-overview.md', keywords: ['同店销售', '存货周转', '坪效'] },
        { id: '17', name: '汽车制造', nameZh: '汽車製造', icon: '🚗', file: '17-automotive.md', overviewFile: '17-auto-manufacturing-overview.md', keywords: ['产销率', '库存深度', '新能源渗透率'] },
        { id: '18', name: '中国建筑', nameZh: '中國建築', icon: '🏗️', file: '18-construction-cn.md', overviewFile: '18-cn-construction-overview.md', keywords: ['工程进度', '回款率', '应收账款'] },
        { id: '19', name: '香港建筑', nameZh: '香港建築', icon: '🏛️', file: '19-construction-hk.md', overviewFile: '19-hk-construction-overview.md', keywords: ['工程进度', '回款率', '分判商风险'] },
        { id: '20', name: '集装箱航运', nameZh: '集裝箱航運', icon: '🚛', file: '20-container-shipping.md', overviewFile: '20-container-shipping-overview.md', keywords: ['SCFI', '闲置率', '运力供给'] },
        { id: '21', name: '餐饮行业', nameZh: '餐飲行業', icon: '🍽️', file: '21-catering.md', overviewFile: '21-restaurant-overview.md', keywords: ['翻台率', '坪效', '人效'] },
        { id: '22', name: '航空运输', nameZh: '航空運輸', icon: '🛫', file: '22-aviation.md', overviewFile: '22-air-transport-overview.md', keywords: ['客座率', '票价', '燃油成本'] },
        { id: '23', name: '香港住宅展望', nameZh: '香港住宅展望', icon: '🏠', file: '23-hk-residential-outlook.md', overviewFile: '23-hk-residential-overview.md', keywords: ['空置率', '价格趋势', '按揭利率'] },
        { id: '24', name: '化工/纺织', nameZh: '化工/紡織', icon: '🧪', file: '24-chemical-textile.md', overviewFile: '24-chemical-textile-overview.md', keywords: ['产能利用率', '毛利率', '原材料价格'] },
        { id: '25', name: '半导体', nameZh: '半導體', icon: '💻', file: '25-semiconductor.md', overviewFile: '25-semiconductor-overview.md', keywords: ['销售额增速', 'HBM', '设备投资'] },
        { id: '26', name: '数据中心建设', nameZh: '數據中心建設', icon: '🔧', file: '26-datacenter-construction.md', overviewFile: '26-datacenter-construction-overview.md', keywords: ['工程进度', 'LTV', '上架率'] },
        { id: '27', name: 'AI应用', nameZh: 'AI應用', icon: '🤖', file: '27-ai-applications.md', overviewFile: '27-ai-application-overview.md', keywords: ['现金消耗率', '融资进度', '合规'] },
        { id: '28', name: '中东银团', nameZh: '中東銀團', icon: '🕌', file: '28-middle-east-syndication.md', overviewFile: '28-middle-east-syndication-overview.md', keywords: ['主权风险', '石油依赖度'] },
        { id: '29', name: '贸易融资', nameZh: '貿易融資', icon: '📦', file: '29-trade-finance.md', overviewFile: '29-trade-finance-overview.md', keywords: ['不良率', '不符点率', '贸易真实性'] }
    ];

    // 行業數據緩存
    const industryDataCache = {};
    const overviewDataCache = {};

    // 當前選中的行業
    let selectedIndustry = null;

    /**
     * 初始化模組
     */
    function init() {
        renderIndustryList();
        bindEvents();
        bindTabEvents();
        bindCitationEvents();
        populateIndustrySelect();
    }

    /**
     * 渲染行業列表
     */
    function renderIndustryList(filter = '') {
        const container = document.getElementById('industryList');
        if (!container) return;

        const filteredIndustries = industries.filter(ind => {
            const searchTerm = filter.toLowerCase();
            return ind.name.toLowerCase().includes(searchTerm) ||
                ind.nameZh.includes(filter) ||
                ind.keywords.some(k => k.toLowerCase().includes(searchTerm));
        });

        container.innerHTML = filteredIndustries.map(ind => `
            <div class="industry-item ${selectedIndustry?.id === ind.id ? 'active' : ''}" 
                 data-id="${ind.id}" data-file="${ind.file}">
                <span class="industry-icon">${ind.icon}</span>
                <div class="industry-info">
                    <span class="industry-name">${ind.nameZh}</span>
                    <span class="industry-keywords">${ind.keywords.slice(0, 2).join('、')}</span>
                </div>
            </div>
        `).join('');
    }

    /**
 * 填充行業選擇器（報告生成表單用）
 * 支援 select 下拉菜單和 datalist 自由輸入兩種模式
 */
    function populateIndustrySelect() {
        // Select 模式（Modal 內）
        const selectIds = ['industrySelect'];
        selectIds.forEach(selectId => {
            const select = document.getElementById(selectId);
            if (!select) return;

            // 清除現有選項（保留第一個選項）
            while (select.options.length > 1) {
                select.remove(1);
            }

            // 添加「由 AI 自動判斷」選項
            const autoOption = document.createElement('option');
            autoOption.value = 'auto';
            autoOption.textContent = '🤖 由 AI 自動判斷';
            select.appendChild(autoOption);

            // 添加分隔線
            const divider = document.createElement('option');
            divider.disabled = true;
            divider.textContent = '──────────────';
            select.appendChild(divider);

            // 添加所有行業選項
            industries.forEach(ind => {
                const option = document.createElement('option');
                option.value = ind.id;
                option.textContent = `${ind.icon} ${ind.nameZh}`;
                select.appendChild(option);
            });
        });

        // Datalist 模式（首頁，支援自由輸入）
        const datalistId = 'industryDatalist';
        const datalist = document.getElementById(datalistId);
        if (datalist) {
            datalist.innerHTML = ''; // 清空

            // 添加所有行業選項作為建議
            industries.forEach(ind => {
                const option = document.createElement('option');
                option.value = `${ind.icon} ${ind.nameZh}`;
                option.dataset.id = ind.id;
                datalist.appendChild(option);
            });
        }
    }

    /**
     * 綁定事件
     */
    function bindEvents() {
        // 行業列表點擊
        document.getElementById('industryList')?.addEventListener('click', (e) => {
            const item = e.target.closest('.industry-item');
            if (item) {
                const id = item.dataset.id;
                const file = item.dataset.file;
                selectIndustry(id, file);
            }
        });

        // 搜索功能
        document.getElementById('industrySearch')?.addEventListener('input', (e) => {
            renderIndustryList(e.target.value);
        });

        // 報告生成表單展開/收起
        document.getElementById('toggleReportForm')?.addEventListener('click', () => {
            const container = document.getElementById('reportFormContainer');
            const btn = document.getElementById('toggleReportForm');
            container.classList.toggle('hidden');
            btn.querySelector('span:first-child').textContent =
                container.classList.contains('hidden') ? '展開' : '收起';
            btn.querySelector('.toggle-icon').textContent =
                container.classList.contains('hidden') ? '▼' : '▲';
        });
    }

    /**
     * 選擇行業並顯示詳情
     */
    async function selectIndustry(id, file) {
        selectedIndustry = industries.find(ind => ind.id === id);

        // 更新列表高亮
        document.querySelectorAll('.industry-item').forEach(item => {
            item.classList.toggle('active', item.dataset.id === id);
        });

        // 顯示加載狀態
        const contentEl = document.getElementById('industryContent');
        contentEl.innerHTML = `
            <div class="loading-state">
                <div class="loading-spinner"></div>
                <p>載入行業數據中...</p>
            </div>
        `;

        // 載入行業數據（overview + postloan 並行）
        try {
            const [postData, overviewData] = await Promise.all([
                loadIndustryData(file),
                selectedIndustry.overviewFile
                    ? loadOverviewData(selectedIndustry.overviewFile)
                    : Promise.resolve(null)
            ]);

            if (overviewData) {
                renderIndustryWithTabs(postData, overviewData);
            } else {
                renderIndustryContent(postData);
            }

            // 用戶選了一個行業後, 畫面要auto向下到開始介紹的位置
            setTimeout(() => {
                contentEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        } catch (error) {
            console.error('載入行業數據失敗:', error);
            contentEl.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <h3>載入失敗</h3>
                    <p>無法載入行業數據，請稍後再試</p>
                </div>
            `;
        }
    }

    /**
     * 載入行業數據文件
     */
    async function loadIndustryData(file) {
        if (industryDataCache[file]) {
            return industryDataCache[file];
        }

        const response = await fetch(`risk-manager/industry-data/${file}`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const markdown = await response.text();
        const parsed = parseIndustryMarkdown(markdown);
        parsed.rawMarkdown = markdown;
        industryDataCache[file] = parsed;
        return parsed;
    }

    /**
     * 載入行業最新狀況數據文件
     */
    async function loadOverviewData(file) {
        if (overviewDataCache[file]) {
            return overviewDataCache[file];
        }

        try {
            const response = await fetch(`risk-manager/industry-data/${file}`);
            if (!response.ok) return null;

            const markdown = await response.text();
            const parsed = { rawMarkdown: markdown, html: formatOverviewContent(markdown) };
            overviewDataCache[file] = parsed;
            return parsed;
        } catch {
            return null;
        }
    }

    /**
     * 解析行業 Markdown 數據
     * 支援兩種格式：標準行業格式和專題報告格式
     */
    function parseIndustryMarkdown(markdown) {
        const sections = {
            title: '',
            businessRisk: '',
            profitability: [],
            assetQuality: [],
            liquidity: [],
            leverage: [],
            industrySpecific: [],
            monitoring: '',
            // 專題報告格式
            rawContent: '',
            isSpecialReport: false
        };

        // 提取標題（支援多種格式）
        let titleMatch = markdown.match(/^##\s*\d+\.\s*(.+)/m);
        if (!titleMatch) {
            titleMatch = markdown.match(/^##\s*专题报告[：:]\s*(.+)/m);
            if (titleMatch) {
                sections.isSpecialReport = true;
            }
        }
        if (titleMatch) {
            sections.title = titleMatch[1];
        }

        // 提取核心業務風險特征（標準格式）
        const businessMatch = markdown.match(/### 核心业务风险特征([\s\S]*?)(?=###|$)/);
        if (businessMatch) {
            sections.businessRisk = businessMatch[1].trim();
        }

        // 提取各類指標表格（標準格式）
        const indicatorTypes = [
            { key: 'profitability', pattern: /### 🔵 盈利能力指标([\s\S]*?)(?=###|$)/ },
            { key: 'assetQuality', pattern: /### 🟢 资产质量指标([\s\S]*?)(?=###|$)/ },
            { key: 'liquidity', pattern: /### 🟡 流动性指标([\s\S]*?)(?=###|$)/ },
            { key: 'leverage', pattern: /### 🟠 杠杆与偿债指标([\s\S]*?)(?=###|$)/ },
            { key: 'industrySpecific', pattern: /### 🔴 行业特定风险指标([\s\S]*?)(?=###|$)/ }
        ];

        indicatorTypes.forEach(({ key, pattern }) => {
            const match = markdown.match(pattern);
            if (match) {
                sections[key] = parseIndicatorTable(match[1]);
            }
        });

        // 提取貸後監測重點（標準格式）
        const monitoringMatch = markdown.match(/### 🔍 贷后监测重点([\s\S]*?)$/);
        if (monitoringMatch) {
            sections.monitoring = monitoringMatch[1].trim();
        }

        // 如果是專題報告格式（沒有標準指標），直接渲染完整內容
        const hasStandardIndicators = sections.profitability.length > 0 ||
            sections.assetQuality.length > 0 ||
            sections.liquidity.length > 0 ||
            sections.leverage.length > 0 ||
            sections.industrySpecific.length > 0;

        if (!hasStandardIndicators) {
            sections.isSpecialReport = true;
            // 移除標題行，保留其餘內容
            sections.rawContent = markdown.replace(/^##\s*.+\n\n?/m, '').trim();
        }

        return sections;
    }

    /**
     * 解析指標表格
     */
    function parseIndicatorTable(tableMarkdown) {
        const indicators = [];
        const lines = tableMarkdown.split('\n').filter(line => line.trim().startsWith('|'));

        // 跳過表頭行
        const dataLines = lines.slice(2);

        dataLines.forEach(line => {
            const cells = line.split('|').map(c => c.trim()).filter(c => c);
            if (cells.length >= 5) {
                indicators.push({
                    name: cells[0].replace(/\*\*/g, ''),
                    formula: cells[1],
                    healthy: cells[2],
                    warning: cells[3],
                    risk: cells[4],
                    description: cells[5] || ''
                });
            }
        });

        return indicators;
    }

    /**
     * 渲染行業詳情內容
     */
    function renderIndustryContent(data) {
        const contentEl = document.getElementById('industryContent');

        // 專題報告格式：直接渲染完整 Markdown 內容
        if (data.isSpecialReport && data.rawContent) {
            contentEl.innerHTML = `
                <div class="industry-detail special-report">
                    <div class="detail-header">
                        <span class="detail-icon">${selectedIndustry.icon}</span>
                        <h2 class="detail-title">${selectedIndustry.nameZh}</h2>
                    </div>
                    <div class="detail-section">
                        <div class="business-risk-content special-report-content">
                            ${formatSpecialReportContent(data.rawContent)}
                        </div>
                    </div>
                </div>
            `;
            return;
        }

        // 標準行業格式
        contentEl.innerHTML = `
            <div class="industry-detail">
                <div class="detail-header">
                    <span class="detail-icon">${selectedIndustry.icon}</span>
                    <h2 class="detail-title">${selectedIndustry.nameZh}</h2>
                </div>

                ${data.businessRisk ? `
                <div class="detail-section">
                    <h3 class="section-title">📋 核心業務風險特徵</h3>
                    <div class="business-risk-content">
                        ${formatMarkdownContent(data.businessRisk)}
                    </div>
                </div>
                ` : ''}

                ${renderIndicatorSection('🔵 盈利能力指標', data.profitability, 'profitability')}
                ${renderIndicatorSection('🟢 資產質量指標', data.assetQuality, 'asset-quality')}
                ${renderIndicatorSection('🟡 流動性指標', data.liquidity, 'liquidity')}
                ${renderIndicatorSection('🟠 槓桿與償債指標', data.leverage, 'leverage')}
                ${renderIndicatorSection('🔴 行業特定風險指標', data.industrySpecific, 'industry-specific')}

                ${data.monitoring ? `
                <div class="detail-section">
                    <h3 class="section-title">🔍 貸後監測重點</h3>
                    <div class="monitoring-content">
                        ${formatMarkdownContent(data.monitoring)}
                    </div>
                </div>
                ` : ''}
            </div>
        `;
    }

    /**
     * 渲染指標區塊
     */
    function renderIndicatorSection(title, indicators, className) {
        if (!indicators || indicators.length === 0) return '';

        return `
            <div class="detail-section ${className}">
                <h3 class="section-title">${title}</h3>
                <div class="indicators-table-wrapper">
                    <table class="indicators-table">
                        <thead>
                            <tr>
                                <th>指標</th>
                                <th>計算公式</th>
                                <th class="status-healthy">健康值</th>
                                <th class="status-warning">預警值</th>
                                <th class="status-risk">風險值</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${indicators.map(ind => `
                                <tr>
                                    <td class="indicator-name">${ind.name}</td>
                                    <td class="indicator-formula">${ind.formula}</td>
                                    <td class="status-healthy">${ind.healthy}</td>
                                    <td class="status-warning">${ind.warning}</td>
                                    <td class="status-risk">${ind.risk}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                ${indicators.some(i => i.description) ? `
                <div class="indicators-details">
                    ${indicators.filter(i => i.description).map(ind => `
                        <div class="indicator-detail-item">
                            <strong>${ind.name}</strong>
                            <p>${formatMarkdownContent(ind.description)}</p>
                        </div>
                    `).join('')}
                </div>
                ` : ''}
            </div>
        `;
    }

    /**
     * 格式化 Markdown 內容為 HTML
     */
    function formatMarkdownContent(content) {
        if (!content) return '';

        // Clean up UI-unfriendly risk tags (e.g., 15-datacenter-construct-risk-1)
        content = content.replace(/\b(?:\d+-)?[\w\-]+-risk-\d+\s*/gi, '');

        return content
            // 粗體
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            // 斜體
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            // 代碼
            .replace(/`(.+?)`/g, '<code>$1</code>')
            // 換行
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>')
            // 列表項
            .replace(/^- (.+)/gm, '<li>$1</li>')
            .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
            // 清理多餘的 ul 標籤
            .replace(/<\/ul>\s*<ul>/g, '');
    }

    /**
     * 格式化專題報告內容為 HTML（支援完整 Markdown 語法）
     */
    function formatSpecialReportContent(content) {
        if (!content) return '';

        // Clean up UI-unfriendly risk tags (e.g., 15-datacenter-construct-risk-1)
        content = content.replace(/\b(?:\d+-)?[\w\-]+-risk-\d+\s*/gi, '');

        let html = content
            // 處理分隔線
            .replace(/^\*{3,}$/gm, '<hr>')
            .replace(/^-{3,}$/gm, '<hr>')
            // 處理四級標題
            .replace(/^####\s+(.+?)$/gm, '<h4>$1</h4>')
            // 處理三級標題
            .replace(/^###\s+(.+?)$/gm, '<h3 class="section-title">$1</h3>')
            // 處理二級標題
            .replace(/^##\s+(.+?)$/gm, '<h2>$1</h2>')
            // 粗體
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            // 斜體（單個星號，但不在列表項中）
            .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>')
            // 代碼
            .replace(/`(.+?)`/g, '<code>$1</code>');

        // 處理表格
        html = html.replace(/(\|.+\|\n)+/g, (match) => {
            const rows = match.trim().split('\n');
            if (rows.length < 2) return match;

            let tableHtml = '<div class="indicators-table-wrapper"><table class="indicators-table">';

            rows.forEach((row, index) => {
                // 跳過分隔行
                if (row.match(/^[|\s:-]+$/)) return;

                const cells = row.split('|').filter(c => c.trim());
                const tag = index === 0 ? 'th' : 'td';
                const rowClass = index === 0 ? '' : '';

                tableHtml += `<tr${rowClass}>`;
                cells.forEach(cell => {
                    tableHtml += `<${tag}>${cell.trim()}</${tag}>`;
                });
                tableHtml += '</tr>';
            });

            tableHtml += '</table></div>';
            return tableHtml;
        });

        // 處理列表項
        html = html
            .replace(/^- (.+)/gm, '<li>$1</li>')
            .replace(/(<li>.*<\/li>\n?)+/gs, '<ul>$&</ul>')
            .replace(/<\/ul>\s*<ul>/g, '');

        // 處理段落
        html = html
            .replace(/\n\n+/g, '</p><p>')
            .replace(/\n(?!<)/g, '<br>');

        // 包裝為段落
        html = `<p>${html}</p>`;

        // 清理空段落和多餘標籤
        html = html
            .replace(/<p>\s*<\/p>/g, '')
            .replace(/<p>\s*(<h[1-4])/g, '$1')
            .replace(/(<\/h[1-4]>)\s*<\/p>/g, '$1')
            .replace(/<p>\s*(<hr>)/g, '$1')
            .replace(/(<hr>)\s*<\/p>/g, '$1')
            .replace(/<p>\s*(<div)/g, '$1')
            .replace(/(<\/div>)\s*<\/p>/g, '$1')
            .replace(/<p>\s*(<ul)/g, '$1')
            .replace(/(<\/ul>)\s*<\/p>/g, '$1');

        return html;
    }

    /**
     * 渲染帶 Tab 的行業詳情（overview + postloan）
     */
    function renderIndustryWithTabs(postData, overviewData) {
        const contentEl = document.getElementById('industryContent');

        // 準備 overview 內容
        const overviewHtml = overviewData ? overviewData.html : '';

        // 準備 postloan 內容（複用現有渲染邏輯）
        let postloanHtml = '';
        if (postData.isSpecialReport && postData.rawContent) {
            postloanHtml = `
                <div class="detail-section">
                    <div class="business-risk-content special-report-content">
                        ${formatSpecialReportContent(postData.rawContent)}
                    </div>
                </div>
            `;
        } else {
            postloanHtml = `
                ${postData.businessRisk ? `
                <div class="detail-section">
                    <h3 class="section-title">📋 核心業務風險特徵</h3>
                    <div class="business-risk-content">
                        ${formatMarkdownContent(postData.businessRisk)}
                    </div>
                </div>
                ` : ''}
                ${renderIndicatorSection('🔵 盈利能力指標', postData.profitability, 'profitability')}
                ${renderIndicatorSection('🟢 資產質量指標', postData.assetQuality, 'asset-quality')}
                ${renderIndicatorSection('🟡 流動性指標', postData.liquidity, 'liquidity')}
                ${renderIndicatorSection('🟠 槓桿與償債指標', postData.leverage, 'leverage')}
                ${renderIndicatorSection('🔴 行業特定風險指標', postData.industrySpecific, 'industry-specific')}
                ${postData.monitoring ? `
                <div class="detail-section">
                    <h3 class="section-title">🔍 貸後監測重點</h3>
                    <div class="monitoring-content">
                        ${formatMarkdownContent(postData.monitoring)}
                    </div>
                </div>
                ` : ''}
            `;
        }

        contentEl.innerHTML = `
            <div class="industry-detail">
                <div class="detail-header">
                    <span class="detail-icon">${selectedIndustry.icon}</span>
                    <h2 class="detail-title">${selectedIndustry.nameZh}</h2>
                    <button class="btn btn-outline btn-sm export-industry-docx" data-id="${selectedIndustry.id}">
                        📄 導出 Word
                    </button>
                </div>

                <div class="industry-tabs">
                    <div class="tab-nav" role="tablist">
                        <button class="tab-btn active" data-tab="overview" role="tab" aria-selected="true">
                            📊 行業最新狀況
                        </button>
                        <button class="tab-btn" data-tab="postloan" role="tab" aria-selected="false">
                            🔍 貸後重點
                        </button>
                    </div>
                    <div class="tab-panels">
                        <div class="tab-panel active" id="tab-overview" role="tabpanel">
                            <div class="overview-content">
                                ${overviewHtml}
                            </div>
                        </div>
                        <div class="tab-panel" id="tab-postloan" role="tabpanel">
                            ${postloanHtml}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 格式化行業最新狀況 Markdown（含引用處理）
     */
    function formatOverviewContent(content) {
        if (!content) return '';

        // 先提取參考資料區域
        let refSection = '';
        let mainContent = content;

        const refMatch = content.match(/\n## 參考資料\s*\n([\s\S]+)$/);
        if (refMatch) {
            mainContent = content.substring(0, refMatch.index);
            refSection = refMatch[1].trim();
        }

        let html = mainContent
            // 處理分隔線
            .replace(/^\*{3,}$/gm, '<hr>')
            .replace(/^-{3,}$/gm, '<hr>')
            // 處理四級標題
            .replace(/^####\s+(.+?)$/gm, '<h4>$1</h4>')
            // 處理三級標題
            .replace(/^###\s+(.+?)$/gm, '<h3 class="section-title">$1</h3>')
            // 處理二級標題
            .replace(/^##\s+(.+?)$/gm, '<h2>$1</h2>')
            // 處理一級標題
            .replace(/^#\s+(.+?)$/gm, '<h1>$1</h1>')
            // 粗體
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            // 斜體
            .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>')
            // 代碼
            .replace(/`(.+?)`/g, '<code>$1</code>');

        // 處理引用標號 [N]（排除參考資料行）
        html = html.replace(/\[(\d{1,2})\]/g, (match, num) => {
            return `<a href="#ref-${num}" class="citation" data-ref="${num}" title="參考資料 ${num}">[${num}]</a>`;
        });

        // 處理表格
        html = html.replace(/(\|.+\|\n)+/g, (match) => {
            const rows = match.trim().split('\n');
            if (rows.length < 2) return match;

            let tableHtml = '<div class="indicators-table-wrapper"><table class="indicators-table">';

            rows.forEach((row, index) => {
                if (row.match(/^[|\s:-]+$/)) return;
                const cells = row.split('|').filter(c => c.trim());
                const tag = index === 0 ? 'th' : 'td';
                tableHtml += '<tr>';
                cells.forEach(cell => {
                    tableHtml += `<${tag}>${cell.trim()}</${tag}>`;
                });
                tableHtml += '</tr>';
            });

            tableHtml += '</table></div>';
            return tableHtml;
        });

        // 處理列表項
        html = html
            .replace(/^-\s+(.+)/gm, '<li>$1</li>')
            .replace(/(<li>.*<\/li>\n?)+/gs, '<ul>$&</ul>')
            .replace(/<\/ul>\s*<ul>/g, '');

        // 處理段落
        html = html
            .replace(/\n\n+/g, '</p><p>')
            .replace(/\n(?!<)/g, '<br>');

        // 包裝為段落
        html = `<p>${html}</p>`;

        // 清理空段落和多餘標籤
        html = html
            .replace(/<p>\s*<\/p>/g, '')
            .replace(/<p>\s*(<h[1-4])/g, '$1')
            .replace(/(<\/h[1-4]>)\s*<\/p>/g, '$1')
            .replace(/<p>\s*(<hr>)/g, '$1')
            .replace(/(<hr>)\s*<\/p>/g, '$1')
            .replace(/<p>\s*(<div)/g, '$1')
            .replace(/(<\/div>)\s*<\/p>/g, '$1')
            .replace(/<p>\s*(<ul)/g, '$1')
            .replace(/(<\/ul>)\s*<\/p>/g, '$1');

        // 渲染參考資料區域
        if (refSection) {
            const refItems = refSection.split('\n').map(line => {
                const m = line.match(/^\[(\d+)\]\s+(.+)/);
                if (m) {
                    const num = m[1];
                    const desc = m[2];
                    const urlIdx = desc.search(/https?:\/\//);
                    if (urlIdx !== -1) {
                        const textPart = desc.substring(0, urlIdx).replace(/[\s—-]+$/, '').trim();
                        const urlPart = desc.substring(urlIdx).trim();
                        return `<li id="ref-${num}"><span class="ref-num">[${num}]</span><span class="ref-content">${textPart} — <a href="${urlPart}" target="_blank" rel="noopener">${urlPart}</a></span></li>`;
                    }
                    return `<li id="ref-${num}"><span class="ref-num">[${num}]</span><span class="ref-content">${desc}</span></li>`;
                }
                return '';
            }).filter(Boolean).join('\n');

            html += `
                <div class="references-section">
                    <h3 class="section-title">📚 參考資料</h3>
                    <ol class="references-list">
                        ${refItems}
                    </ol>
                </div>
            `;
        }

        return html;
    }

    /**
     * 綁定 Tab 切換事件
     */
    function bindTabEvents() {
        document.addEventListener('click', (e) => {
            const tabBtn = e.target.closest('.tab-btn');
            if (!tabBtn) return;

            const tabContainer = tabBtn.closest('.industry-tabs');
            if (!tabContainer) return;

            const targetTab = tabBtn.dataset.tab;

            tabContainer.querySelectorAll('.tab-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.tab === targetTab);
                btn.setAttribute('aria-selected', btn.dataset.tab === targetTab);
            });

            tabContainer.querySelectorAll('.tab-panel').forEach(panel => {
                panel.classList.toggle('active', panel.id === `tab-${targetTab}`);
            });
        });
    }

    /**
     * 綁定引用點擊事件（平滑滾動 + 高亮）
     */
    function bindCitationEvents() {
        document.addEventListener('click', (e) => {
            const cite = e.target.closest('a.citation');
            if (!cite) return;

            e.preventDefault();
            const refNum = cite.dataset.ref;
            const target = document.getElementById(`ref-${refNum}`);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                target.classList.add('ref-highlight');
                setTimeout(() => target.classList.remove('ref-highlight'), 2500);
            }
        });
    }

    /**
     * 獲取所有行業數據（供其他模組使用）
     */
    function getAllIndustries() {
        return industries;
    }

    /**
     * 獲取選中的行業
     */
    function getSelectedIndustry() {
        return selectedIndustry;
    }

    /**
     * 根據ID獲取行業信息
     */
    function getIndustryById(id) {
        return industries.find(ind => ind.id === id);
    }

    // 公開 API
    return {
        init,
        getAllIndustries,
        getSelectedIndustry,
        getIndustryById,
        loadIndustryData,
        loadOverviewData,
        selectIndustry
    };
})();

// DOM 載入完成後初始化
document.addEventListener('DOMContentLoaded', () => {
    IndustryDataModule.init();
});
