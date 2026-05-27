---
name: risk-manager
description: 专业贷后风险可控性评估意见生成器。Use this skill to generate bank-grade risk controllability assessments for loan post-management, covering 29 industries with 800+ risk indicators.
---

# Risk Manager Skill - 专业贷后风险可控性评估意见生成器

为中资银行贷后管理岗提供专业风险可控性评估意见，覆盖29个行业，800+量化风险指标。

**重要规范**：
- 输出语言：**简体中文**（中资银行标准）
- 文档类型：**风险可控性评估**（非贷后报告）
- 格式要求：**禁止使用emoji**，禁止添加AI生成痕迹（如"报告生成时间"、"数据来源"等footer）

## When to Use This Skill

**触发关键词（任一匹配即触发）：**

### 中文触发词
- 风险可控性 / 风险评估 / 贷后分析 / 贷后报告
- 风险提示 / 风险意见 / 风险审查
- 做评估 / 写评估 / 出评估
- 分析一下 + 公司名称
- 看看 + 公司名称 + 风险
- [公司名称] + 盈警 / 亏损 / 负面 / 问题
- [公司名称] + 授信 / 信贷 / 贷款

### 英文触发词
- risk assessment / risk review / credit review
- post-loan analysis / loan monitoring
- analyze [company name]

### 简短触发（快捷方式）
- "评估 [公司名称]"
- "分析 [公司名称]"
- "[公司名称] 风险"
- "做一份 [公司名称]"

### 参数触发
- 提及 LTV / DSCR / covenant / 抵押品
- 提及行业风险指标

## Core Workflow (6 Steps)

### Step 1: Task Reception & Intake Confirmation

**收到请求后，执行以下标准流程：**

1. **确认客户信息**：精简覆述债务人名称
2. **主动询问附加信息**（可选）：
   - 这笔贷款是什么性质？（例如：双边/银团/债券/贸融等）
   - 这笔贷款总额是多少，什么币种？
   - 这笔授信有否担保人或押品？

**用户提供的附加信息写在报告头部**：
```
**债务人**：[公司名]
**贷款性质**：[双边/银团(银团编号)/债券/贸融]
**贷款金额**：[金额及币种]
**担保人**：[如有]
**押品**：[如有]
**母公司**：[如有]
**行业**：[行业分类]
```

---

### Step 1.5: Loan Type Specific Analysis (条件触发)

**当用户提供贷款详细信息时，根据贷款性质自动增加对应分析：**

#### 双边贷款 (Bilateral)
| 核心指标 | 预警阈值 | 跟进重点 |
|:---------|:---------|:---------|
| DSCR (偿债覆盖率) | <1.2x | 要求债务人提供现金流预测 |
| 利息保障倍数 | <2.0x | 评估利息支付能力 |
| 流动比率 | <1.0x | 关注短期偿债压力 |

**跟进建议**：每季度获取财务报表，监控还款进度

---

#### 银团贷款 (Syndicated)
| 核心指标 | 预警阈值 | 跟进重点 |
|:---------|:---------|:---------|
| Financial Covenants | 任何breach | 立即启动信息代理沟通 |
| DSCR | <1.25x | 与牵头行确认waiver可能性 |
| 杠杆率 (Debt/EBITDA) | >4.0x | 关注covenant headroom |

**跟进建议**：关注银团通函、covenant测试日期、agent bank通知

---

#### 债券投资 (Bond)
| 核心指标 | 预警阈值 | 跟进重点 |
|:---------|:---------|:---------|
| 信用利差 (Credit Spread) | 扩大>100bps | 市场对发行人信用担忧 |
| 国际评级变动 | 降级/展望负面 | 评估是否需减持 |
| 债券价格 | <面值90% | 关注违约风险 |

**跟进建议**：监控二级市场价格、评级变动、发行人公告

---

#### 贸易融资 (Trade Finance)
| 核心指标 | 预警阈值 | 跟进重点 |
|:---------|:---------|:---------|
| 账龄分析 | >90天应收 | 核实贸易真实性 |
| 买方信用 | 买方降级/违约 | 评估回款风险 |
| 单证合规 | 单证瑕疵 | 确认UCP600合规性 |

**跟进建议**：核查发票、提单真实性，监控买方付款记录

---

#### 项目融资 / 资产抵押 (Secured/Project Finance)
| 核心指标 | 预警阈值 | 跟进重点 |
|:---------|:---------|:---------|
| LTV (贷款价值比) | >70% | 关注抵押品价值波动 |
| DSCR | <1.3x | 评估项目现金流覆盖 |
| 抵押品估值 | 较上期下跌>10% | 要求补充押品或提前还款 |

**跟进建议**：定期抵押品重估，监控项目运营数据

---

**Trigger Context**: (1) Client has significant negative news in past 60 days, OR (2) RM feedback on post-loan report

### Step 2: Negative News Scan (Past 60 Days)
**Purpose**: Identify recent material adverse events (within the past 60 days) that triggered this review. Do NOT include old news beyond 60 days.

**Search Scope**: Search for BOTH **债务人** AND **担保人/母公司** (guarantors are often parent companies).

**Search Method**: Use browser tool to search Google or Perplexity for information. If `search_web` is not available, use `browser` tool:
1. Navigate to `https://www.google.com` or `https://www.perplexity.ai`
2. Search for the following keywords:
```
- "[债务人/担保人] 盈警" / "profit warning"
- "[债务人/担保人] 盈喜" / "profit alert" 
- "[债务人/担保人] Moody's downgrade" / "标普降级" / "Fitch rating"
- "[债务人/担保人] 盈转亏" / "亏损" / "loss"
- "[债务人/担保人] 违约" / "default" / "重组"
- "[债务人/担保人] 停牌" / "trading halt" / "suspension"
- "[债务人/担保人] 退市" / "delisting" / "私有化" / "privatization"
- "[债务人/担保人] 董事长被捕" / "arrested" / "刑事" / "criminal"
- "[债务人/担保人] 立案" / "资产冻结" / "失联" / "跑路"
```
3. Extract relevant news from the past 60 days only

**Output Rules**:
- **If negative news found**: List concisely in report header:
  ```
  近期负面信息：
  - [YYYY-MM-DD] [事件主旨，一句话]
  - [YYYY-MM-DD] [事件主旨，一句话]
  ```
- **If no negative news**: Do NOT mention this section at all. Proceed silently.

### Step 3: Information Gathering

**硬性要求：多層級財務數據收集策略**

> [!IMPORTANT]
> **專業分析需同時參考多份財報**，因不同報告信息齊全度各異，且可洞悉客戶風險趨勢變化。
>
> **數據獲取原則：**
> 1. **該拿的都拿** - 季報、半年報、年報各有其分析價值
> 2. **信息互補** - 季報沒有的從半年報取，半年報沒有的從年報取
> 3. **避免重複** - 若最新一份已涵蓋某數據，不再分析過時數據
> 4. **趨勢分析** - 比較不同期間數據以識別風險走勢

#### 財報類型與信息特點

| 財報類型 | 發布時間 | 信息特點 |
|:---------|:---------|:---------|
| **季報 (Q1/Q3)** | 季末後45天 | 簡要，僅核心營收利潤 |
| **半年報 (中期報告)** | 8-9月 | 較詳細，含分部數據 |
| **年報** | 次年3-4月 | 最完整，含審計報告、風險披露 |

#### 數據收集層級邏輯

```
搜索順序（假設當前為2026年2月）：

1. 最新可得報告（優先）
   - "[公司名] 2025年年报"（若已發布）
   - "[公司名] 2025年中期报告"（若年報未發布）

2. 補充趨勢數據（次選）
   - 比較 2025年中期 vs 2024年中期（同比分析）
   - 比較 2025年中期 vs 2024年年報（環比分析）

3. 深度詳細數據（備選）
   - 若某指標僅在年報披露（如合約負債明細、關聯交易等），
     則從最近一份年報（2024年）獲取，並註明數據時點
```

#### 關鍵指標取數來源

| 指標類別 | 優先來源 | 備選來源 |
|:---------|:---------|:---------|
| 營收、淨利潤 | 最新季報/半年報 | 年報 |
| EBITDA、現金流 | 半年報/年報 | 季報通常不披露 |
| 資產負債表項目 | 最新半年報 | 年報 |
| 分部業績 | 半年報/年報 | 季報通常簡略 |
| 債務明細、到期表 | 年報 | 半年報 |
| 關聯交易、或有負債 | 年報 | 半年報可能不披露 |
| 評級變動 | 實時搜索 | - |

#### 搜索關鍵詞

Use `search_web` tool (preferred) or browser tool to collect:
```
財務數據搜索：
- "[公司名] 2025年年报 / 2025 annual results"
- "[公司名] 2025年中期报告 / 2025 interim results"
- "[公司名] 2024年年报"（用於趨勢對比或補充詳細數據）
- "[公司名] latest earnings / rating"

其他必查項目：
- "[公司名] credit rating Moody's S&P Fitch"
- Industry-specific indicators (see industry index below)
- "[公司名] 违约 / 重组 / lawsuit"
```

> [!WARNING]
> **時效性紅線**：
> - 禁止在當年Q2後（6月後）仍僅使用兩年前的年報數據
> - 若僅能獲取過舊數據，必須在報告中明確提示數據時效風險

**數據時效標註**：在報告中必須清晰標註數據截止日期，如「截至2025年6月30日」。若使用非最新數據，需注明原因及獲取來源。



### Step 4: Risk Analysis
Apply industry-specific risk indicators from `industry-data/`:
1. Load matching industry file (e.g., `03-aircraft-leasing.md`)
2. Calculate each indicator: Profitability / Asset Quality / Liquidity / Leverage / Industry-Specific
3. Rate each: 健康 / 预警 / 风险
4. Rank by severity: 风险区 > 预警区（趋势恶化）> 健康区

### Step 5: Report Generation

**必须严格参照 `examples/sample_report.md` 格式生成！**

加载 `examples/sample_report.md` 作为模板，按照其写作风格和结构生成风险可控性评估。

**核心要点**：
- 直接、简洁、有理有据
- 风险隐患：段落式描述 + 表格数据支撑
- 缓释因素：具体数据（净利润XX亿、增长XX%）
- 跟进重点：详细说明理由和预警阈值，不可过于简略
- 结尾固定使用：`如认为需变更为预警户或调整五级分类，请及早向风险管理部提出。`

---

## 写作规范 SOP（标准化口吻）

### 1. 用语保守原则
- 只陈述事实，不作正面评价
- 禁止使用过于乐观的措辞

| 禁止用词 | 替换为 |
|:---------|:-------|
| 财务弹性充足 | （删除，只列数据） |
| 大幅改善 | 有所改善 |
| 景气回升 | 景气有所恢复 |
| 强劲 | 较好 |
| 稳健 | （删除，只列数据） |
| 韧性 | （删除，只列数据） |

### 2. 评级机构规则
- **禁止引用**：国内评级机构（联合资信、中诚信、大公国际等），缺乏说服力
- **可引用**：穆迪(Moody's)、标普(S&P)、惠誉(Fitch) 三大国际机构评级

### 3. 五级分类与观察名单规则
- 禁止自行建议五级分类（正常/关注/次级/可疑/损失）
- 结尾固定使用：`如认为需变更为预警户或调整五级分类，请及早向风险管理部提出。`

**观察名单建议逻辑**：
- 若存在实质风险隐患（如担保人盈警、财务约束临界、重大负面事件）→ 建议列入"贷后风险观察名单"
- 若结论为"风险可控"且无重大隐患 → 不提观察名单建议

### 4. 表格与数据格式（中资银行标准）

| 禁止写法 | 正确写法 |
|:---------|:---------|
| 2025E | 2025年预计 |
| 2024A | 2024年 |
| +1.27ppt | +1.27个百分点 |
| YoY | 同比 |
| QoQ | 环比 |
| CAGR | 年均复合增长率 |

### 5. Word文档格式规范
- **字体**：微软雅黑（Microsoft YaHei），简体中文系统通用
- **段落间距**：紧凑，不加空行，控制在2页以内
- **表格**：使用"Table Grid"样式，**表格后必须添加一行空行**
- **输出位置**：用户桌面
- **署名**：文末左下角添加：
  ```
  风险管理部
  [当天日期，格式：YYYY年MM月DD日]
  ```

### 6. 术语规范
- **母公司 vs 担保人**：
  - 默认为**母公司**
  - 仅在用户明确提供**公开银团贷款信息**（含银团编号）且明确该户为担保人时，才可使用**担保人**称谓
  - 严禁自行推断为担保人

### 7. 格式禁止事项
- 禁止使用任何emoji符号
- 禁止添加"报告生成时间"、"数据来源"等footer
- 禁止出现AI生成痕迹

### Step 6: Quality Check (Internal)
Before output, verify:
- Complete 3-section structure
- Each risk has quantified support
- Industry indicators correctly applied
- Time dimension marked (短期/中期/长期)
- NO emojis used
- NO AI footers added

### Step 7: Word Export & Email Delivery (强制执行)

**每次评估完成后必须自动生成Word文档并放置于用户桌面，不需询问用户。**

1. **生成Word文档**（强制）：
   - 使用 `python-docx` 库
   - 输出格式：`[客户名称]_风险可控性评估_[YYYYMMDD].docx`
   - **输出位置**：`C:\Users\natha\Desktop\`（用户桌面）
   - **禁止询问用户是否需要Word版本**

2. **发送邮件**（可选）：
   - 收件人：`uploadsinla@gmail.com`
   - 附件：生成的Word文档
   - 邮件主题：`[客户名称] 风险可控性评估`

**脚本模板**：参考 `generate_report.py`（位于artifacts目录）

## Industry Index (Quick Lookup)

| ID | Industry | File | Key Indicators |
|:---|:---------|:-----|:---------------|
| 01 | 证券公司 | `01-securities.md` | 佣金率, 两融余额, 自营收益率 |
| 02 | 船舶租赁 | `02-ship-leasing.md` | BDI/SCFI, 船舶利用率, LTV |
| 03 | 飞机租赁 | `03-aircraft-leasing.md` | 租金收益率, 机龄, DSCR |
| 04 | 香港房地产 | `04-hk-real-estate.md` | 空置率, 住宅均价 |
| 05 | 内地房地产 | `05-mainland-real-estate.md` | 去化周期, 预售资金监管 |
| 06 | 数据中心 | `06-data-center.md` | PUE, 上架率 |
| 07 | 绿色能源-上游 | `07-green-energy-manufacturing.md` | 硅料价格, 组件毛利率 |
| 08 | 绿色能源-电站 | `08-green-energy-power-plants.md` | 消纳率, 弃光率, 电站IRR |
| 09 | 储能系统 | `09-energy-storage.md` | 循环次数, 容量衰减 |
| 11 | 贵金属 | `11-precious-metals.md` | 金价波动, 套保比例 |
| 12 | 社交平台 | `12-social-media.md` | DAU/MAU, ARPU, 内容安全 |
| 13 | 电商平台 | `13-ecommerce.md` | GMV, Take Rate, 物流成本 |
| 14 | 大宗商品 | `14-commodity-trading.md` | VaR, 套保比例 |
| 15 | 酒店业 | `15-hotel.md` | RevPAR, 入住率 |
| 16 | 零售业 | `16-retail.md` | 同店销售, 存货周转 |
| 17 | 汽车制造 | `17-automotive.md` | 产销率, 库存深度 |
| 18 | 中国建筑 | `18-construction-cn.md` | 工程进度, 回款率 |
| 19 | 香港建筑 | `19-construction-hk.md` | 工程进度, 回款率 |
| 20 | 集装箱航运 | `20-container-shipping.md` | SCFI, 闲置率 |
| 21 | 餐饮行业 | `21-catering.md` | 翻台率, 坪效 |
| 22 | 航空运输 | `22-aviation.md` | 客座率, 票价 |
| 23 | 香港住宅展望 | `23-hk-residential-outlook.md` | 空置率, 价格趋势 |
| 24 | 化工/纺织 | `24-chemical-textile.md` | 产能利用率, 毛利率 |
| 25 | 半导体 | `25-semiconductor.md` | 销售额增速, HBM, 设备投资 |
| 26 | 数据中心建设 | `26-datacenter-construction.md` | 工程进度, LTV, 上架率 |
| 27 | AI应用 | `27-ai-applications.md` | 现金消耗率, 融资进度, 合规 |
| 28 | 中东银团 | `28-middle-east-syndication.md` | 主权风险, 石油依赖度 |
| 29 | 贸易融资 | `29-trade-finance.md` | 不良率, 不符点率 |

## Time Dimension

| Level | Timeframe | Action Priority |
|:------|:----------|:----------------|
| 短期风险 | <6 months | Immediate |
| 中期风险 | 6-18 months | Quarterly |
| 长期风险 | >18 months | Annual |
| 不确定性风险 | External event | Scenario analysis |

## Special Scenarios

1. **Non-public company**: Use rating reports, bond prospectus, or qualitative analysis
2. **Cross-border guarantee**: Check legal validity, FX controls
3. **Related party**: Penetration analysis, risk isolation check
4. **Project finance**: 70% project risk / 30% sponsor risk weighting
5. **Syndicated loan**: Clarify lead arranger vs participant role
6. **Construction loan**: Phase-based monitoring (see `26-datacenter-construction.md`)

## References

For detailed specifications, see:
- `industry-data/INDEX.md` - **Quick lookup table** (use this first!)
- `industry-data/附件A：行业风险指标库.md` - Complete 71KB master reference
- `references/full_spec.md` - Complete 1700-line specification
- `examples/sample_report.md` - Sample output format
