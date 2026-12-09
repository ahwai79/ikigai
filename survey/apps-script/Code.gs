/**
 * 大學生找實習及職涯去向調查：將網頁問卷嘅答案寫入呢份 Google Sheet，
 * 自動計級別、排序，俾秘書跟進。
 * 設定步驟見 README.md。
 */
const SHEET_NAME = '名單';

// 秘書用嘅跟進狀態
const STATUS_OPTIONS = [
  '未聯絡',
  '已 WhatsApp／致電',
  '已約見面',
  '已見面（已俾 $200）',
  '暑假再約',
  '冇回覆',
  '對方唔考慮',
  '已邀請轉介'
];

// 欄位次序：秘書最常用嘅放前面
const COLUMNS = [
  ['level', '級別'],
  ['status', '跟進狀態'],
  ['meet_date', '約見日期'],
  ['note', '備註'],
  ['name', '稱呼'],
  ['phone', 'WhatsApp'],
  ['year', '年級'],
  ['school', '大學'],
  ['major', '主修'],
  ['grad', '預計畢業'],
  ['days', '每星期可返日數'],
  ['intern_now', '而家實習狀態'],
  ['plan', '畢業後打算'],
  ['startup', '創業興趣(1-10)'],
  ['invest', '投資興趣(1-10)'],
  ['score', '分數'],
  ['referrer', '介紹人'],
  ['referral_paid', '轉介費已俾'],
  ['ig', 'IG'],
  ['timestamp', '提交時間'],
  ['mbti', 'MBTI'],
  ['ab_自律', '自律'],
  ['ab_責任感', '責任感'],
  ['ab_溝通能力', '溝通能力'],
  ['ab_抗壓能力', '抗壓能力'],
  ['ab_執行能力', '執行能力'],
  ['ab_領導能力', '領導能力'],
  ['ab_團隊合作', '團隊合作'],
  ['values', '最重視三樣'],
  ['follow_major', '跟主修揀行業'],
  ['salary', '理想月薪'],
  ['industry', '了解香港金融(1-5)'],
  ['intern_want', '實習想攞到'],
  ['club', '學會／課外活動'],
  ['result_type', '測驗結果'],
  ['consent', '私隱聲明'],
  ['marketing', '接收資訊'],
  ['sort_key', '排序用（唔使理）']
];

const LEVEL_COLORS = {
  'A': '#d4e0d9', // 首選：湖水綠
  'B': '#e9e0d3', // 次選：沙色
  'C': '#f4efe7',
  'D': '#eeeeee',
  'E': '#ffffff'
};

const col_ = key => COLUMNS.findIndex(([k]) => k === key) + 1;

/** 按阿維嘅規則計級別同分數 */
function grade_(d) {
  const grad = String(d.grad || '');
  const days = String(d.days || '');
  const startup = Number(d.startup) || 0;
  const invest = Number(d.invest) || 0;
  const ab = k => Number(d['ab_' + k]) || 0;

  const yearMap = {
    '已畢業': '已畢業',
    '2026': '已畢業',
    '2027': 'Year 4／應屆',
    '2028': 'Year 3',
    '2029': 'Year 2',
    '2030 或之後': 'Year 1'
  };
  const year = yearMap[grad] || '';
  const graduated = year === '已畢業';
  const year1 = grad === '2030 或之後';
  const canWork = ['1 日', '2 日', '3 日或以上'].includes(days);
  const summerOnly = days.indexOf('學期中') === 0;
  const wantIntern = String(d.intern_now || '') !== '冇，暫時未打算搵';
  const interested = startup >= 6 || invest >= 6;
  const fullTime = d.plan === '即刻搵全職工' || graduated;

  let level;
  if (year1) level = (canWork || summerOnly) ? 'D 最尾（Year 1）' : 'E 唔約（邀請轉介）';
  else if (!graduated && canWork && wantIntern && interested) level = 'A 首選（實習）';
  else if (fullTime) level = 'B 次選（全職）';
  else if (canWork || summerOnly) level = 'C 其次';
  else level = 'E 唔約（邀請轉介）';

  const dayBonus = { '1 日': 1, '2 日': 2, '3 日或以上': 3 }[days] || 0;
  const score = startup + invest + ab('自律') + ab('責任感') + dayBonus * 2;

  // 越近畢業越前；已畢業排喺應屆之後
  const gradRank = { '2027': 1, '2028': 2, '2029': 3, '已畢業': 4, '2026': 4 }[grad] || 5;
  const sortKey = level.charAt(0) + gradRank + String(100 - score).padStart(3, '0');

  return { level, year, score, sortKey };
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const g = grade_(data);
    const computed = {
      level: g.level, year: g.year, score: g.score, sort_key: g.sortKey,
      status: '未聯絡', meet_date: '', note: '', referral_paid: false
    };
    const sheet = getSheet_();
    const row = COLUMNS.map(([key]) => {
      if (key === 'timestamp') return new Date();
      if (key in computed) return computed[key];
      const v = data[key];
      if (v === undefined || v === null || v === '') return '';
      const text = String(v).slice(0, 500);
      // 電話同 IG 當文字儲，避免 Sheet 將電話變數字（例如甩咗開頭嘅 0 或者 +852）
      return (key === 'phone' || key === 'ig') ? "'" + text : text;
    });
    sheet.appendRow(row);
    formatRow_(sheet, sheet.getLastRow());
    sortSheet_(sheet);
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
    sheet = ss.insertSheet(SHEET_NAME, 0);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS.map(([, label]) => label));
    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(col_('name'));
    sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight('bold').setBackground('#05414c').setFontColor('#ffffff');
    sheet.setColumnWidth(col_('level'), 140);
    sheet.setColumnWidth(col_('status'), 150);
    sheet.setColumnWidth(col_('note'), 200);
    sheet.hideColumns(col_('sort_key'));
  }
  return sheet;
}

function formatRow_(sheet, r) {
  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUS_OPTIONS, true).setAllowInvalid(false).build();
  sheet.getRange(r, col_('status')).setDataValidation(statusRule);
  sheet.getRange(r, col_('meet_date')).setDataValidation(
    SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(true).build());
  sheet.getRange(r, col_('referral_paid')).insertCheckboxes();
  const level = String(sheet.getRange(r, col_('level')).getValue());
  sheet.getRange(r, col_('level')).setBackground(LEVEL_COLORS[level.charAt(0)] || '#ffffff').setFontWeight('bold');
}

function sortSheet_(sheet) {
  const last = sheet.getLastRow();
  if (last < 3) return;
  sheet.getRange(2, 1, last - 1, COLUMNS.length).sort({ column: col_('sort_key'), ascending: true });
}

/** 打開 Sheet 時加一個「問卷工具」選單，俾秘書手動重新排序 */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('問卷工具')
    .addItem('重新排序（按級別）', 'resort')
    .addToUi();
}

function resort() {
  sortSheet_(getSheet_());
}

/** 喺編輯器撳「執行」試一次：會寫入一行測試資料，並喺「執行記錄」顯示結果。 */
function testWrite() {
  Logger.log('連接緊嘅 Sheet：' + (SpreadsheetApp.getActiveSpreadsheet() ? SpreadsheetApp.getActiveSpreadsheet().getName() : '搵唔到 Sheet'));
  const out = doPost({ postData: { contents: JSON.stringify({
    name: '測試', phone: '91234567', grad: '2027', days: '2 日', intern_now: '冇，但想搵實習',
    plan: '即刻搵全職工', startup: 8, invest: 6, 'ab_自律': 4, 'ab_責任感': 5
  }) } });
  Logger.log('結果：' + out.getContent());
}
