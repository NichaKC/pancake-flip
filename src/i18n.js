// Tiny i18n: English (default) + Thai.
// Static HTML uses data-i18n="key" (text), data-i18n-html="key" (markup), data-i18n-title="key" (title + aria-label).

const STRINGS = {
  en: {
    'doc.title': 'Pancake Flip 🥞',
    'lang.switch': 'ภาษาไทย',
    'lang.switchShort': 'TH',
    'lang.switchTitle': 'เปลี่ยนเป็นภาษาไทย',

    'start.title': 'Pancake Flip',
    'start.sub': 'Your phone is the frying pan!',
    'start.warn': '⚠️ <b>Hold your phone tight. Don\'t let go!</b><br>Play away from people and breakable things.',
    'start.how1': 'Hold your phone <b>screen-up</b>, like a frying pan.',
    'start.how2': '<b>Tilt the pan down</b> a little, then <b>flick it up fast</b>. Harder flick = higher toss, more spins.',
    'start.how3': 'Watch the pancake\'s <b>shadow</b> and tilt to slide the pan under it (big, dark shadow = about to land!).',
    'start.how4': 'Flipped cleanly = <b class="perfect">Perfect</b> · on its side = <b class="ok">Ok</b> · not flipped / dropped = <b class="miss">Miss</b>',
    'start.how5': 'Perfects in a row multiply your score · 3 misses and it\'s game over.',
    'start.btn': 'Start 🍳',
    'start.connecting': 'Connecting sensors…',
    'start.deskNote': 'On a computer: hold <kbd>Space</kbd> and release to flip · mouse/arrow keys move the pan',
    'best': 'Best: {n}',

    'calib.title': 'Calibrate your grip',
    'calib.body': 'Hold your phone screen-up the way you\'ll play,<br>and <b>keep it still</b> for a moment.',
    'calib.measuring': 'Measuring…',
    'calib.still': 'Nice, hold it there…',
    'calib.moving': 'You\'re moving, try to hold it steadier',

    'over.title': 'Game over!',
    'over.newBest': '🏆 New record!',
    'over.stats': 'Perfect ×{p} · Caught ×{c} · Best combo {s}',
    'over.again': 'Play again 🔁',

    'rotate': 'Please hold your phone upright<br>and turn off auto-rotate before playing.',

    'hud.recal': 'Recalibrate',
    'hud.debug': 'Debug / tuning',
    'hud.combo': 'Combo {n} · x{m}',

    'hint.device': 'Tilt the pan down a little, then flick up fast!',
    'hint.touch': 'Hold and release to flip · drag to move the pan',
    'hint.desktop': 'Hold Space and release to flip · mouse/arrows move the pan',

    'toast.noGyro': 'No gyroscope found. Using touch/mouse mode instead (hold and release to flip).',
    'toast.noLock': 'Couldn\'t lock portrait mode. Turn off auto-rotate before playing.',
    'toast.noCalib': 'Desktop mode doesn\'t need calibration.',

    'perm.html': '<b>Motion sensor access was not granted 😢</b><br>' +
      'This game needs the gyroscope to feel your flick.<br>' +
      'On iPhone: tap "Allow" when asked. If you tapped "Don\'t Allow", close this tab and open it again, ' +
      'or go to Settings › Safari › Advanced › Website Data, delete this site\'s data, then try again.<br>' +
      '<small>({perm})</small><br>' +
      '<a href="?desktop=1">Or play without sensors</a>',

    'pop.perfect': 'Perfect! ✨',
    'pop.ok': 'Ok 👍',
    'pop.floor': 'Dropped! 😵',
    'pop.wrong-side': 'Not flipped! 😣',

    'dbg.title': '🛠️ Debug / Tuning',
    'dbg.reset': 'Reset',
    'dbg.close': 'Close ✕',
  },

  th: {
    'doc.title': 'Pancake Flip 🥞 พลิกแพนเค้ก',
    'lang.switch': 'English',
    'lang.switchShort': 'EN',
    'lang.switchTitle': 'Switch to English',

    'start.title': 'พลิกแพนเค้ก',
    'start.sub': 'Pancake Flip — ใช้มือถือเป็นกระทะ!',
    'start.warn': '⚠️ <b>จับโทรศัพท์ให้แน่น อย่าปล่อยมือ!</b><br>เล่นห่างจากคนและของแตกง่ายนะ',
    'start.how1': 'ถือมือถือ<b>หงายจอขึ้น</b> เหมือนถือกระทะ',
    'start.how2': '<b>เอียงหน้ากระทะลง</b>นิดนึง แล้ว<b>กวักขึ้นเร็ว ๆ</b> — แรงมาก = ลอยสูง หมุนหลายตลบ',
    'start.how3': 'ดู<b>เงา</b>แพนเค้ก แล้วเอียงเครื่องเลื่อนกระทะไปรับ (เงาใหญ่+เข้ม = ใกล้ตกแล้ว!)',
    'start.how4': 'กลับด้านพอดี = <b class="perfect">Perfect</b> · ตะแคง = <b class="ok">Ok</b> · ไม่กลับ/ตกพื้น = <b class="miss">Miss</b>',
    'start.how5': 'Perfect ติดกันได้คะแนนคูณ · พลาด 3 ครั้งจบเกม',
    'start.btn': 'เริ่มเกม 🍳',
    'start.connecting': 'กำลังเชื่อมต่อเซ็นเซอร์…',
    'start.deskNote': 'บนคอม: กด <kbd>Space</kbd> ค้างแล้วปล่อยเพื่อพลิก · เมาส์/ลูกศรเลื่อนกระทะ',
    'best': 'สถิติสูงสุด: {n}',

    'calib.title': 'ตั้งค่าตำแหน่งถือ',
    'calib.body': 'ถือมือถือหงายจอขึ้นในท่าที่จะเล่น<br>แล้ว<b>ถือนิ่ง ๆ</b> สักครู่',
    'calib.measuring': 'กำลังวัด…',
    'calib.still': 'ดีมาก ถือนิ่ง ๆ ไว้…',
    'calib.moving': 'ขยับอยู่นะ ลองถือให้นิ่งกว่านี้',

    'over.title': 'จบเกม!',
    'over.newBest': '🏆 สถิติใหม่!',
    'over.stats': 'Perfect {p} ครั้ง · รับได้ {c} ครั้ง · Combo สูงสุด {s}',
    'over.again': 'เล่นอีกครั้ง 🔁',

    'rotate': 'กรุณาถือมือถือแนวตั้ง<br>และปิด "หมุนจออัตโนมัติ" ก่อนเล่นนะ',

    'hud.recal': 'Calibrate ใหม่',
    'hud.debug': 'Debug / จูนค่า',
    'hud.combo': 'Combo {n} · x{m}',

    'hint.device': 'เอียงหน้ากระทะลงนิดนึง แล้วกวักขึ้นเร็ว ๆ!',
    'hint.touch': 'แตะค้างแล้วปล่อยเพื่อพลิก · ลากนิ้วเพื่อเลื่อนกระทะ',
    'hint.desktop': 'กด Space ค้างแล้วปล่อยเพื่อพลิก · เมาส์/ลูกศรเลื่อนกระทะ',

    'toast.noGyro': 'ไม่พบเซ็นเซอร์ไจโร — ใช้โหมดแตะ/เมาส์แทน (แตะค้างแล้วปล่อยเพื่อพลิก)',
    'toast.noLock': 'ล็อกจอแนวตั้งไม่ได้ — แนะนำให้ปิด "หมุนจออัตโนมัติ" ก่อนเล่น',
    'toast.noCalib': 'โหมดเดสก์ท็อปไม่ต้อง calibrate',

    'perm.html': '<b>ไม่ได้รับสิทธิ์เข้าถึงเซ็นเซอร์การเคลื่อนไหว 😢</b><br>' +
      'เกมนี้ต้องใช้ไจโรสโคปเพื่อรู้ว่าคุณกวักกระทะ<br>' +
      'บน iPhone: กด "อนุญาต" เมื่อมีหน้าต่างถาม ถ้าเคยกด "ไม่อนุญาต" ไปแล้ว ให้ปิดแท็บนี้แล้วเปิดใหม่ ' +
      'หรือไปที่ การตั้งค่า › Safari › ขั้นสูง › ข้อมูลเว็บไซต์ แล้วลบข้อมูลของเว็บนี้ จากนั้นลองใหม่<br>' +
      '<small>({perm})</small><br>' +
      '<a href="?desktop=1">หรือเล่นแบบไม่ใช้เซ็นเซอร์</a>',

    'pop.perfect': 'Perfect! ✨',
    'pop.ok': 'Ok 👍',
    'pop.floor': 'ตกพื้น! 😵',
    'pop.wrong-side': 'ไม่กลับด้าน! 😣',

    'dbg.title': '🛠️ Debug / จูนค่า',
    'dbg.reset': 'รีเซ็ตค่า',
    'dbg.close': 'ปิด ✕',
  },
};

const KEY = 'pancakeflip.lang';
const listeners = new Set();

function initialLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'th' || q === 'en') return q;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'th' || saved === 'en') return saved;
  } catch { /* storage unavailable */ }
  return 'en';
}

let lang = initialLang();

export function getLang() { return lang; }

export function t(key, vars = {}) {
  const s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export function setLang(next) {
  if (next !== 'en' && next !== 'th') return;
  lang = next;
  try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  applyStatic();
  for (const fn of listeners) fn(lang);
}

export function toggleLang() { setLang(lang === 'en' ? 'th' : 'en'); }

export function onLangChange(fn) { listeners.add(fn); }

export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  document.title = t('doc.title');
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-title]')) {
    const v = t(el.dataset.i18nTitle);
    el.title = v;
    el.setAttribute('aria-label', v);
  }
}

// Number formatting is the same in both languages (Arabic digits, comma grouping).
export const num = (n) => n.toLocaleString('en-US');
