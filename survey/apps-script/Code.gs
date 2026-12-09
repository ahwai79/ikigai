/**
 * 大學生職涯去向調查：將網頁問卷嘅答案寫入呢份 Google Sheet。
 * 設定步驟見 README.md。
 */
const SHEET_NAME = '回覆';

const COLUMNS = [
  ['timestamp', '提交時間'],
  ['priority', '篩選級別'],
  ['name', '稱呼'],
  ['phone', 'WhatsApp'],
  ['ig', 'IG'],
  ['referrer', '介紹人'],
  ['school', '大學'],
  ['major', '主修'],
  ['grad', '預計畢業'],
  ['club', '學會／課外活動'],
  ['mbti', 'MBTI'],
  ['ab_自律', '自律'],
  ['ab_責任感', '責任感'],
  ['ab_溝通能力', '溝通能力'],
  ['ab_抗壓能力', '抗壓能力'],
  ['ab_執行能力', '執行能力'],
  ['ab_領導能力', '領導能力'],
  ['ab_團隊合作', '團隊合作'],
  ['values', '最重視三樣'],
  ['plan', '畢業後打算'],
  ['follow_major', '跟主修揀行業'],
  ['startup', '創業興趣(1-10)'],
  ['invest', '投資興趣(1-10)'],
  ['salary', '理想月薪'],
  ['industry', '了解香港金融(1-5)'],
  ['intern_now', '而家實習狀態'],
  ['intern_want', '實習想攞到'],
  ['days', '每星期可返日數'],
  ['result_type', '測驗結果'],
  ['consent', '私隱聲明'],
  ['marketing', '接收資訊'],
  ['status', '跟進狀態'],
  ['note', '備註']
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = getSheet_();
    const row = COLUMNS.map(([key]) => {
      if (key === 'timestamp') return new Date();
      if (key === 'status' || key === 'note') return '';
      const v = data[key];
      if (v === undefined || v === null || v === '') return '';
      const text = String(v).slice(0, 500);
      // 電話同 IG 當文字儲，避免 Sheet 將電話變數字（例如甩咗開頭嘅 0 或者 +852）
      return (key === 'phone' || key === 'ig') ? "'" + text : text;
    });
    sheet.appendRow(row);
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

/** 用瀏覽器開部署網址會見到呢句，代表連接正常。 */
function doGet() {
  return ContentService.createTextOutput('OK：問卷接收程式運作正常');
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS.map(([, label]) => label));
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight('bold');
  }
  return sheet;
}

/** 喺編輯器撳「執行」試一次：會寫入一行測試資料，並喺「執行記錄」顯示結果。 */
function testWrite() {
  Logger.log('連接緊嘅 Sheet：' + (SpreadsheetApp.getActiveSpreadsheet() ? SpreadsheetApp.getActiveSpreadsheet().getName() : '搵唔到 Sheet'));
  const out = doPost({ postData: { contents: JSON.stringify({ name: '測試', priority: '優先約', phone: '00000000' }) } });
  Logger.log('結果：' + out.getContent());
}
