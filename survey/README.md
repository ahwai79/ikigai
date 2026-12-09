# 大學生找實習及職涯去向調查 2026-27

網頁版問卷（一頁一題、填完即時出「職場關鍵詞」），答案自動寫入 Google Sheet。

- `index.html`：問卷網頁（GitHub Pages 直接用）
- `apps-script/Code.gs`：接收答案、寫入 Google Sheet 嘅程式

## 設定 Google Sheet（大約 5 分鐘，做一次就得）

1. 開一份新 Google Sheet，改名做「大學生職涯去向調查 2026-27（回覆）」
2. 上面選單：**擴充功能 → Apps Script**
3. 刪走預設內容，將 `apps-script/Code.gs` 全部貼入去，撳儲存
4. 撳右上角 **部署 → 新增部署作業**
   - 類型揀 **網頁應用程式**
   - 執行身分：**我**
   - 誰可以存取：**所有人**
5. 撳部署，跟指示授權，複製「網頁應用程式網址」（`https://script.google.com/macros/s/.../exec`）
6. 喺 `index.html` 搵 `PASTE_APPS_SCRIPT_URL_HERE`，換成上面條網址

之後每次有人提交，Sheet 嘅「回覆」分頁就會多一行，連「篩選級別」（優先約／其次／唔約）都計好。

## 介紹人追蹤

將網址加 `?ref=名字`，介紹人一欄會自動填好，例如：

`https://ahwai79.github.io/ikigai/survey/?ref=Ken`

## 篩選規則（index.html 入面嘅 `priority()`）

- **優先約**：每星期可以返 1 日或以上，加上創業或投資興趣 ≥7，加上自律或責任感 ≥4
- **其次**：可以返工、只係暑假得，或者最重視「多勞多得」「時間自由」
- **唔約（邀請轉介）**：其餘
