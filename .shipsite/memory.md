# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-29 · Never put a checkout anchor (href, data-shipsite-checkout, data-product) on deep-report or reports-3-pack while Waffo live review is pending: those plans are explicit sales holds — sell only the five approved plans (pro-monthly with offer pro-first-month-2, pro-annual, studio-monthly, studio-annual, credit-pack), monthly/annual toggle only switches visibility with both cycles in the HTML.

## Product decisions
- 2026-12-24 · 付费档（Plus/Pro/Deep Report）自本轮起可正常购买：实现方式改为站点服务器按测量向量确定性生成报告，不再依赖 LLM 密钥；早前「coming soon 禁用按钮」的决定随实现落地而失效。 — why: 站长指示「保留收费，换实现方式」（PRD v1 修订）；Waffo 拒审的原因（卖未上线的 Deep Report）已消除。 (from run_82b7d298-0bd-design)
- 2026-12-24 · Paid reports (Deep Report, 3 Reports) are coming soon, not purchasable: paid CTAs render as disabled aria-disabled .at-soon buttons with data-shipsite-checkout but no href, and comparison-table price cells/FAQs say "Comi — why: Waffo store review rejected the site for selling the not-yet-available Deep Report while /report/ and the homepage FAQ said "not open yet"; owner request orq_r1dmytvo1c unified the copy to free-today/coming-soon. (from run_fc3f19fb-5c7)
- 2026-12-10 · 首页 H1 必须原样用批准标题「Attractiveness Test: How Attractive Is My Face?」；工具工作态的照片只能是访客自己上传的那张，不用库图占位。 — why: 首稿 H1 去掉关键词被 render_draft 退回；工作/出分态误用了 photo-tips 的库图。 (from run_69913aac-3e7-design)

## Open issues
- 2026-12-31 · Migration 0007_shipsites_sessions (shipsite_sessions, relay dedupe tables) is committed but not yet applied to the remote preview and production D1; scripts/offline-checkout.mjs has not been run. Apply both with wrangler — why: Every run_command on the auth/relay wiring run answered cf_included_quota, so no command could execute; the build check passed on the untested tree. (from run_861302e9-2ce)
- 2026-12-29 · Waffo sales hold: deep-report and reports-3-pack plans are explicit sales holds while Waffo live review is pending — no checkout anchor, href, data-shipsite-checkout or data-product may exist for them anywhere (they must — why: Waffo store review rejected the site for selling the not-yet-approved one-off plans (owner requests orq_rvbk861teo, orq_r12wtesq9h); a hold rendered as a disabled checkout control still reads as one. (from run_281c34c9-de0)
- 2026-12-25 · QA keeps finding: commerce:named-plan-cta:checkout:/pricing/ — a checkout link has a missing, unapproved or conflicting plan. Match the control, tier and billing period to the approved contract. Do not default to another — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_9ed35ad7-c77-infra-qa)
- 2026-12-25 · QA keeps finding: commerce:site-payment-redirect: Preview /api/pay/status reports keysBound=false. Trace worker.mjs and imports to /api/pay/checkout and /api/pay/status. Both must use Waffo with PAYMENT_TEST_MERCHANT_ID — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_9ed35ad7-c77-infra-qa)

## Lessons
- 2026-12-30 · visual_recipe.css 不能用 url("data:image/svg+xml,...") 载荷（如自绘 select 折角）：平台交付时会剥离，改用 CSS 边框伪元素或纯色实现。 — why: 本站 select 折角初稿被 check_design advice 点名「data: payload replaced with none」；改为 .ss-field-selectwrap::after 边框折角后复查通过。 (from run_76c7fa88-77f-design)
- 2026-12-28 · 增长页「面部吸引力分析器」的简报两次被拒：新页落在受保护路由/与现有内容重复。不要再开第二页；以后新增长页先确认路径不与受保护路由或现有内容页重叠。 — why: add_page 简报两次被拒后失败，业主指示不要重开。 (from dijiang:turn_bc75f3eeada24f2f96a5)
- 2026-12-25 · 本站全站禁止 1px 发丝分隔线（页眉/页脚/结果井），区块间用明度台阶分开；页眉 logo 与导航需固定间隙防重叠。 — why: t2.8 render_draft measured_broken 实测报 hairline rules 与页眉重叠。 (from run_3bd347fd-6b1-design)
- 2026-12-25 · face-score tool_specs 验收用例必须 given:{} 且文件输入内嵌 base64 字节；tool_specs 与 capability_bindings 的 id 不能重名（contact-message 曾撞名被拒）。 — why: check_design 两次因此拒收；t1.17 与 t2.5 的失败原因。 (from run_3bd347fd-6b1-design)
- 2026-12-11 · Homepage closing CTA lands on id=start-now via BackToTool's id prop; DocPage leads must go through rich() so [label](url) becomes an anchor; narrow pricing headers stay one line with .at-table th { min-width: 7.5rem; whi — why: Post-launch findings: missing #start-now, raw markdown on /about/, Deep Report wrapping at 390px. (from run_b4e4ac46-3e4)
- 2026-12-11 · Production analytics tags load from lib/site-config.json analyticsTags via components/AnalyticsTags.tsx (PageShell), production build only; worker.mjs withMeasurementHosts always adds the measurement hosts to script-src — why: Shipsite found GA4 missing on the live page because tags were not injected and a base-uri-only CSP blocked gtag.js. (from run_d59a406d-eaf)
- 2026-12-10 · Contact form posts to POST /api/_site/contact (not /api/contact); rows go to shipsite_contact_messages as id "msg_"+16 hex, path and payload JSON. — why: QA's 18s check reads that table for a msg_ row; a curl to the wrong path reads as not_found. (from run_1adf007f-4c1)
