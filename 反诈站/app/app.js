/* 反诈站 · 手机与像素小镇联动版
   桌面 / 微信 / 短信 / 通话记录 / 备忘录 / 钱包 / 相册
   剧情按 data/story.json 的固定顺序推进，每个角色一个会话。
*/
const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICON = {
  wechat: '<svg viewBox="0 0 24 24"><ellipse cx="9.2" cy="9.6" rx="7" ry="5.7"/><ellipse cx="16.4" cy="15" rx="5.4" ry="4.3" opacity=".84"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M6.6 3.6c.4 0 .8.2 1 .6l1.6 2.6c.2.4.2.9-.1 1.2L8 9.3c1 2 2.7 3.7 4.7 4.7l1.3-1.1c.3-.3.8-.3 1.2-.1l2.6 1.6c.4.2.6.6.6 1v2.3c0 .9-.8 1.6-1.7 1.5C10.4 18.7 5.4 13.7 4.7 6.3c-.1-.9.6-1.7 1.5-1.7h.4z"/></svg>',
  sms: '<svg viewBox="0 0 24 24"><path d="M5 4.5h14a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 19 17.5H9.6L6 20.4V17.5h-1A2.5 2.5 0 0 1 2.5 15V7A2.5 2.5 0 0 1 5 4.5z"/></svg>',
  notes: '<svg viewBox="0 0 24 24"><path d="M6 3.5h9l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5A1.5 1.5 0 0 1 6.5 3.5zm8.5 1.5v3.5H18M8 11.5h8v1.6H8zm0 3.8h6v1.6H8z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24"><path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h11a1.5 1.5 0 0 1 1.5 1.5V8H16a3 3 0 0 0 0 6h3.5v3.5A2.5 2.5 0 0 1 17 20H7a2.5 2.5 0 0 1-2.5-2.5v-11zm11.5 3.2h4v2.6h-4a1.3 1.3 0 0 1 0-2.6z"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><path d="M12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zm8.4 4.3l1.4-1.1a.6.6 0 0 0 .1-.8l-1.3-2.3a.6.6 0 0 0-.7-.3l-1.7.7a6.7 6.7 0 0 0-1.5-.9l-.3-1.8a.6.6 0 0 0-.6-.5h-2.6a.6.6 0 0 0-.6.5l-.3 1.8a6.7 6.7 0 0 0-1.5.9l-1.7-.7a.6.6 0 0 0-.7.3L3.1 11a.6.6 0 0 0 .1.8l1.4 1.1a6.4 6.4 0 0 0 0 1.8l-1.4 1.1a.6.6 0 0 0-.1.8l1.3 2.3a.6.6 0 0 0 .7.3l1.7-.7c.5.4 1 .7 1.5.9l.3 1.8a.6.6 0 0 0 .6.5h2.6a.6.6 0 0 0 .6-.5l.3-1.8c.5-.2 1-.5 1.5-.9l1.7.7a.6.6 0 0 0 .7-.3l1.3-2.3a.6.6 0 0 0-.1-.8l-1.4-1.1c.1-.6.1-1.2 0-1.8z"/></svg>'
};

function contactAvatarHtml(c, clsExtra) {
  const id = (c && c.id) || '';
  const kind = (c && c.kind) || '';
  const grp = (c && c.group) || '';
  let badge = '<circle cx="12" cy="8.5" r="3.4" fill="rgba(255,255,255,.92)"/><path d="M5.5 19.2c.6-3.4 3.2-5.2 6.5-5.2s5.9 1.8 6.5 5.2" fill="rgba(255,255,255,.92)"/>';
  if (id === 'mom' || grp === '家人') {
    badge = '<path d="M12 19s-6.2-3.9-6.2-8.2c0-2.1 1.6-3.6 3.5-3.6 1.2 0 2.2.6 2.7 1.5.5-.9 1.5-1.5 2.7-1.5 1.9 0 3.5 1.5 3.5 3.6 0 4.3-6.2 8.2-6.2 8.2z" fill="#fff"/>';
  } else if (id === 'kefu') {
    badge = '<path d="M5 13v-1a7 7 0 0 1 14 0v1m-14 0a2 2 0 0 0-2 2v1a2 2 0 0 0 2 2h1v-5H5zm14 0h-1v5h1a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2z" stroke="#fff" stroke-width="1.8" fill="none"/><circle cx="18.2" cy="6.2" r="2.3" fill="#ff4d4d"/>';
  } else if (id === 'police') {
    badge = '<path d="M12 3.5L5.5 6.4v5.1c0 4.4 2.8 8.3 6.5 9.6 3.7-1.3 6.5-5.2 6.5-9.6V6.4L12 3.5z" fill="rgba(255,255,255,.22)" stroke="#fff" stroke-width="1.7"/><path d="M12 7.8l1.1 2.2 2.4.3-1.7 1.7.4 2.4-2.2-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.3z" fill="#fff"/>';
  } else if (id === 'credit') {
    badge = '<path d="M4 9.5L12 5l8 4.5H4zm2 2.2h2v5.8H6v-5.8zm5 0h2v5.8h-2v-5.8zm5 0h2v5.8h-2v-5.8zM4 19h16v1.6H4V19z" fill="#fff"/>';
  } else if (id === 'shuadan') {
    badge = '<circle cx="12" cy="12" r="7.5" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="1.6"/><path d="M9.5 9l2.5 3.2L14.5 9M9 13h6m-6 2.4h6m-3-2.4v4.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/>';
  } else if (id === 'buyer') {
    badge = '<path d="M4.5 8.5L12 4.5l7.5 4v7L12 19.5l-7.5-4v-7z" stroke="#fff" stroke-width="1.7" fill="rgba(255,255,255,.16)"/><path d="M4.5 8.5L12 12.5l7.5-4M12 12.5v7" stroke="#fff" stroke-width="1.6"/>';
  } else if (id === 'stranger') {
    badge = '<path d="M12 18.8s-5.6-3.6-5.6-7.5c0-1.9 1.4-3.3 3.2-3.3 1 0 1.9.5 2.4 1.3.5-.8 1.4-1.3 2.4-1.3 1.8 0 3.2 1.4 3.2 3.3 0 3.9-5.6 7.5-5.6 7.5z" fill="rgba(255,255,255,.26)" stroke="#fff" stroke-width="1.5"/><path d="M12 9l-1.5 3.2 2.2 1.8-1.2 3.2" stroke="#ff9c96" stroke-width="1.6" stroke-linecap="round" fill="none"/>';
  } else if (id === 'job_ad' || id === 'normal_hr' || id === 'landlord') {
    badge = '<rect x="4.5" y="7.5" width="15" height="11" rx="2.2" stroke="#fff" stroke-width="1.7" fill="rgba(255,255,255,.16)"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5" stroke="#fff" stroke-width="1.6" fill="none"/>';
  } else if (kind === 'call' || grp === '陌生来电') {
    badge = '<path d="M7.2 4.8h2l1.2 2.9-1.4 1.2c.8 1.6 2 2.8 3.6 3.6l1.2-1.4 2.9 1.2v2c0 .8-.7 1.5-1.5 1.4-5.8-.5-10-4.7-10.5-10.5-.1-.8.6-1.4 1.4-1.4z" fill="rgba(255,255,255,.92)"/><circle cx="16.8" cy="7.2" r="2.2" fill="#ff4d4d"/>';
  }
  const extra = clsExtra ? ' ' + clsExtra : '';
  return `<span class="avatar${extra}" style="background:linear-gradient(145deg,${esc(c.color || '#4a5568')},#1a202c)"><svg viewBox="0 0 24 24" width="60%" height="60%" aria-hidden="true">${badge}</svg></span>`;
}

let _soundMuted = false;
function playCue(type) {
  if (_soundMuted || typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = window._afAudioCtx || (window._afAudioCtx = new AC());
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    const now = ctx.currentTime;
    if (type === 'ring') {
      o.type = 'sine';
      o.frequency.setValueAtTime(440, now);
      o.frequency.setValueAtTime(520, now + 0.12);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      o.start(now); o.stop(now + 0.32);
    } else {
      o.type = 'triangle';
      o.frequency.setValueAtTime(660, now);
      g.gain.setValueAtTime(0.04, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      o.start(now); o.stop(now + 0.12);
    }
  } catch (e) {}
}
window.toggleGameSound = function(btn) {
  _soundMuted = !_soundMuted;
  if (btn) btn.textContent = _soundMuted ? '静音' : '音效';
};

const S = {
  meta: null, events: [], map: {}, story: null, steps: [],
  idx: -1, beat: 0, ev: null, contact: null, busy: false, over: false,
  day: 1, time: '06:40',
  money: 8000, trust: 50, alert: 50, blackout: 0, kept: 0, flags: [],
  msgs: {}, unread: {}, calls: [], sms: [], notes: [], ledger: [], log: [],
  view: 'home', chatWith: null, filter: '全部', tab: 'wx', seq: 0, toast: null,
  epoch: 0, keptThisStep: false, rejectCount: 0, verified: {}, doneSteps: [],
  profile: null, edit: '', draft: '', login: null,
  user: null, authMode: 'login', authName: '', authMsg: '',
  saved: null, saveT: null
};

const groups = () => (S.story ? S.story.groups : ['家人']);
const contact = (id) => (S.story.contacts.find((c) => c.id === id) || { id, name: id, group: '陌生人', avatar: '?', color: '#666', note: '' });
const unreadAll = () => Object.values(S.unread).reduce((a, b) => a + b, 0);
const DAY0 = new Date(2026, 8, 1); // 9 月 1 日落地

/* ------------------------------------------------ 玩家档案（名字 / 头像） */
const AVS = [
  { e: '🌱', bg: 'linear-gradient(135deg,#8fd0ac,#4c9a78)' },
  { e: '☕', bg: 'linear-gradient(135deg,#d4b08a,#9c6f4a)' },
  { e: '🌙', bg: 'linear-gradient(135deg,#9b9cc8,#5a5b8f)' },
  { e: '🐟', bg: 'linear-gradient(135deg,#8fc4dc,#3f7fa8)' },
  { e: '🍊', bg: 'linear-gradient(135deg,#f0bb85,#cf7a3a)' },
  { e: '📚', bg: 'linear-gradient(135deg,#b8aede,#7a6bb0)' },
  { e: '🌊', bg: 'linear-gradient(135deg,#87c8de,#3f8aa8)' },
  { e: '🍃', bg: 'linear-gradient(135deg,#b2cf93,#6f9a4e)' }
];
const PROFILE_KEY = 'firstyear.profile';
const AUTH_KEY = 'firstyear.token';

const authToken = () => {
  try { return localStorage.getItem(AUTH_KEY) || ''; } catch (e) { return ''; }
};
function setAuthToken(t) {
  try { if (t) localStorage.setItem(AUTH_KEY, t); else localStorage.removeItem(AUTH_KEY); } catch (e) {}
}
async function api(path, body, method) {
  const opt = { method: method || (body ? 'POST' : 'GET'), headers: {} };
  if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  const t = authToken();
  if (t) opt.headers['Authorization'] = 'Bearer ' + t;
  try {
    const r = await fetch(path, opt);
    let d = {};
    try { d = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, data: d };
  } catch (e) {
    return { ok: false, status: 0, data: { error: '连不上本地服务' } };
  }
}
function applyUser(u) {
  saveProfile({ name: u.nickname || u.username, av: u.avatar | 0, img: u.avatar_img || '' });
  S.user = {
    username: u.username, nickname: u.nickname, id: u.id,
    role: u.role || 'user', has_key: !!u.has_key, key_hint: u.key_hint || '',
    public_left: u.public_left | 0,
  };
}
async function pushProfile() {
  if (!authToken()) return;
  const p = S.profile || { name: '', av: 0, img: '' };
  const r = await api('/api/profile', { nickname: p.name, avatar: p.av | 0, avatar_img: p.img || '' });
  if (r.ok && r.data.user) {
    const u = r.data.user;
    S.user = { username: u.username, nickname: u.nickname, id: u.id,
      role: u.role || 'user', has_key: !!u.has_key, key_hint: u.key_hint || '',
      public_left: u.public_left | 0 };
  }
}

function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    if (p && typeof p.name === 'string') return { name: p.name, av: p.av | 0, img: p.img || '' };
  } catch (e) {}
  return null;
}
function saveProfile(p) {
  S.profile = p;
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (e) {}
}
function meName() { return (S.profile && S.profile.name) || '我'; }

function isSafeImgUrl(u) {
  return typeof u === 'string' && /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u);
}

function meAvatar(size) {
  const p = S.profile || { av: 0, img: '' };
  if (isSafeImgUrl(p.img)) {
    return `<span class="avatar avimg" style="width:${size}px;height:${size}px;background-image:url('${p.img}')"></span>`;
  }
  const a = AVS[(p.av | 0) % AVS.length];
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:${a.bg};font-size:${Math.round(size * 0.48)}px">${a.e}</span>`;
}

function avGridHtml(p) {
  const cur = p || { av: 0, img: '' };
  return AVS.map((a, i) =>
    `<button class="avPick ${cur.img ? '' : (i === (cur.av | 0) ? 'on' : '')}" data-av="${i}" style="background:${a.bg}">${a.e}</button>`
  ).join('') + `<label class="avPick upch" title="上传图片">＋<input type="file" data-avfile="1" accept="image/*" hidden></label>`;
}

function TOTAL() { return (S.meta && S.meta.days) || 60; }

function dateOf(day) {
  const d = new Date(DAY0.getTime() + (day - 1) * 86400000);
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

/* ------------------------------------------------ 启动 */
async function boot() {
  try {
    const r = await fetch('/api/meta');
    const d = await r.json();
    S.meta = d.meta;
    S.events = d.events;
    S.story = d.story;
    d.events.forEach((e) => { S.map[e.id] = e; });
  } catch (e) {
    $('#app').innerHTML = '<div class="app"><div class="card">后端没起来。先双击「启动.bat」，或者运行 python server.py。</div></div>';
    return;
  }
  S.steps = S.story.order || [];
  S.profile = loadProfile();
  if (authToken()) {
    const r = await api('/api/me');
    if (r.ok && r.data.user) {
      applyUser(r.data.user);
      if (r.data.user.nickname) return enterGame();
      return profileScreen();
    }
    setAuthToken('');
  }
  // 反诈站：演一次是免登录的，不问名字直接开局
  S.guest = true;
  if (!S.profile) S.profile = { name: '访客', av: 0, img: '' };
  if (window.__STANDALONE__) {
    const sr = await api('/api/save');
    if (sr.ok && sr.data && sr.data.save && sr.data.save.data) {
      S.saved = sr.data.save;
      resumeGame();
      return;
    }
  }
  startGame();
}

function startGame() {
  const st = S.meta.start;
  S.epoch = (S.epoch || 0) + 1;
  Object.assign(S, {
    idx: -1, beat: 0, ev: null, contact: null, busy: false, over: false, keptThisStep: false, rejectCount: 0, verified: {}, doneSteps: [],
    day: 1, time: '06:40',
    money: st.money, trust: st.trust, alert: st.alert, blackout: 0, kept: 0, flags: [],
    msgs: {}, unread: {}, calls: [], ledger: [], log: [],
    sms: (S.story.sms || []).map((x) => ({ ...x, day: 1 })),
    notes: (S.story.notes || []).map((t) => ({ text: t, done: false })),
    view: 'home', chatWith: null, filter: '全部', tab: 'wx', seq: 0, toast: null, hint: true
  });
  render();
  const ep = S.epoch;
  setTimeout(() => { if (ep === S.epoch) nextStep(); }, 900);   // 新局的第一步会自动覆盖旧档
}

/* ------------------------------------------------ 渲染骨架 */
function setStatus() {
  $('#screen').classList.toggle('dark', S.view === 'home' || S.view === 'ending' || !!document.querySelector('.callmask'));
  $('#stTime').textContent = S.time;
}

function render() {
  // 登录页和启动页由 authScreen()/splash() 自己画，别让残留的定时器把它们刷白
  if (S.view === 'login' || S.view === 'splash') return;
  setStatus();
  if (window.PixelTown) {
    window.PixelTown.sync({
      day: S.day,
      time: S.time,
      money: S.money,
      alert: S.alert,
      eventId: (S.ev && S.ev.id) || '',
      eventType: (S.ev && S.ev.type) || '',
      scene: (S.ev && S.ev.scene) || '',
      replyStage: S.replyStage || '',
      beat: S.beat || 0,
      verified: !!(S.ev && S.verified && S.verified[S.ev.id]),
    });
  }
  const app = $('#app');
  let html = '';
  if (S.view === 'home') html = viewHome();
  else if (S.view === 'wechat') html = viewWechat();
  else if (S.view === 'chat') html = viewChat();
  else if (S.view === 'sms') html = viewSms();
  else if (S.view === 'phone') html = viewPhone();
  else if (S.view === 'notes') html = viewNotes();
  else if (S.view === 'wallet') html = viewWallet();
  else if (S.view === 'settings') html = viewSettings();
  app.innerHTML = html;
  if (S.toast && S.view !== 'chat') app.insertAdjacentHTML('beforeend', toastHtml());
  if (S.profile && S.view !== 'home' && S.view !== 'login' && S.view !== 'splash' && !S.over && S.hint) app.insertAdjacentHTML('beforeend', '<div class="barhint">点下面这条横线回桌面</div>');
  // 聊天页滚到底
  const m = app.querySelector('.msgs');
  if (m) m.scrollTop = m.scrollHeight;
  bind();
}

function toastHtml() {
  const c = contact(S.toast.cid);
  const low = S.view === 'home' ? '' : ' low';
  return `<div class="toast${low}" data-open="${c.id}">
    ${contactAvatarHtml(c)}
    <span class="ts">
      <span class="tn">${esc(c.name)}<span class="tag">${esc(c.group)}</span></span>
      <span class="tt">${esc((S.toast.text || '').slice(0, 24))}</span>
    </span>
    <span class="tm">现在</span>
  </div>`;
}

function bind() {
  // 底部横条 = 回桌面
  const hb = document.querySelector('.homebar');
  if (hb) {
    hb.style.cursor = 'pointer';
    hb.onclick = () => {
      if (S.over || S.view === 'login' || S.view === 'splash') return;
      S.hint = false;
      S.toast = null;
      S.view = 'home';
      render();
    };
  }
  document.querySelectorAll('[data-go]').forEach((b) => {
    b.onclick = () => {
      S.view = b.dataset.go;
      if (b.dataset.clear) S.unread[b.dataset.clear] = 0;
      render();
    };
  });
  document.querySelectorAll('[data-open]').forEach((b) => {
    b.onclick = () => openChat(b.dataset.open);
  });
  document.querySelectorAll('[data-toast]').forEach((b) => {
    b.onclick = () => openChat(b.dataset.toast);
  });
  document.querySelectorAll('[data-filter]').forEach((b) => {
    b.onclick = () => { S.filter = b.dataset.filter; render(); };
  });
  document.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => { S.tab = b.dataset.tab; render(); };
  });
  document.querySelectorAll('[data-rep]').forEach((b) => {
    b.onclick = () => choose(b.dataset.rep, false);
  });
  document.querySelectorAll('[data-keep]').forEach((b) => {
    b.onclick = () => {
      if (S.keptThisStep) return;
      S.keptThisStep = true;
      S.kept++;
      S.blackout = Math.min(100, S.blackout + 8);
      push(S.contact, 'sys', '〔你把这句记在心里了〕');
      saveSoon();
      render();
    };
  });
  document.querySelectorAll('[data-next]').forEach((b) => {
    b.onclick = () => nextStep();
  });
  document.querySelectorAll('[data-start]').forEach((b) => {
    b.onclick = () => startGame();
  });
  document.querySelectorAll('[data-send]').forEach((b) => {
    b.onclick = () => sendTyped();
  });
  const tin = document.querySelector('#typin');
  if (tin) {
    tin.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendTyped(); }
    });
    tin.addEventListener('input', () => { S.draft = tin.value; });
    // 发完一句不用再点输入框：每轮渲染后自动把光标放回去
    if (!S.busy && S.replyStage === 'act' && document.activeElement !== tin) {
      tin.focus();
      const n = tin.value.length;
      try { tin.setSelectionRange(n, n); } catch (e) {}
    }
  }
  const lgName = document.querySelector('#lgName');
  if (lgName) {
    lgName.addEventListener('input', () => { S.login.name = lgName.value; });
    if (document.activeElement !== lgName) { lgName.focus(); }
  }
  document.querySelectorAll('[data-av]').forEach((b) => {
    b.onclick = () => {
      const p = (S.view === 'login') ? S.login : (S.profile || { name: meName(), av: 0, img: '' });
      p.av = parseInt(b.dataset.av, 10) || 0;
      p.img = '';
      if (S.view === 'login') {
        document.querySelectorAll('#lgGrid .avPick').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        $('#lgPreview').innerHTML = meAvatarOf(p, 62);
      } else {
        saveProfile({ name: meName(), av: p.av, img: '' });
        S.edit = '';
        render();
        pushProfile();
      }
    };
  });
  document.querySelectorAll('[data-avfile]').forEach((inp) => {
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      if (f.size > 900 * 1024) { alert('图片太大了，换一张小于 900KB 的'); return; }
      const fr = new FileReader();
      fr.onload = () => {
        const p = (S.view === 'login') ? S.login : (S.profile || { name: meName(), av: 0, img: '' });
        p.img = String(fr.result);
        if (S.view === 'login') {
          document.querySelectorAll('#lgGrid .avPick').forEach((x) => x.classList.remove('on'));
          $('#lgPreview').innerHTML = meAvatarOf(p, 62);
        } else {
          saveProfile({ name: meName(), av: p.av | 0, img: p.img });
          S.edit = '';
          render();
          pushProfile();
        }
      };
      fr.readAsDataURL(f);
    };
  });
  document.querySelectorAll('[data-login]').forEach((b) => {
    b.onclick = async () => {
      const p = S.login || { name: '', av: 0, img: '' };
      const nm = (p.name || '').trim() || '无名的人';
      saveProfile({ name: nm.slice(0, 8), av: p.av | 0, img: p.img || '' });
      S.login = null;
      await pushProfile();
      await enterGame();
    };
  });
  document.querySelectorAll('[data-save-name]').forEach((b) => {
    b.onclick = () => {
      const v = (document.querySelector('#editName') || {}).value || '';
      const nm = v.trim().slice(0, 8);
      if (!nm) { alert('名字总得有一个'); return; }
      saveProfile({ name: nm, av: (S.profile || {}).av | 0, img: (S.profile || {}).img || '' });
      S.edit = '';
      render();
      pushProfile();
    };
  });
  document.querySelectorAll('[data-edit]').forEach((b) => {
    b.onclick = () => { S.edit = (b.dataset.edit === 'close') ? '' : b.dataset.edit; render(); };
  });
  document.querySelectorAll('[data-key]').forEach((b) => {
    b.onclick = async () => {
      if (b.dataset.key === 'edit') { S.edit = 'key'; render(); return; }
      if (b.dataset.key === 'clear') {
        if (!confirm('清掉现在这把 key？清掉后就没有 AI 台词了。')) return;
        const r = await api('/api/key', { action: 'clear' });
        if (r.ok && r.data.user) applyUser(r.data.user);
        S.edit = '';
        render();
      }
    };
  });
  document.querySelectorAll('[data-save-key]').forEach((b) => {
    b.onclick = async () => {
      const msg = (t) => { const m = document.querySelector('#meKeyMsg'); if (m) m.textContent = t; };
      const key = ((document.querySelector('#meKey') || {}).value || '').trim();
      const base = ((document.querySelector('#meBase') || {}).value || '').trim();
      const model = ((document.querySelector('#meModel') || {}).value || '').trim();
      if (!key) return msg('key 不能空着');
      msg('正在验证…');
      b.disabled = true;
      const r = await api('/api/key', { api_key: key, api_base: base, api_model: model });
      b.disabled = false;
      if (!r.ok) return msg(r.data.error || '存不上，再试一次');
      if (r.data.user) applyUser(r.data.user);
      S.edit = '';
      render();
    };
  });
  document.querySelectorAll('[data-auth-open]').forEach((b) => {
    b.onclick = () => authScreen(b.dataset.authOpen || 'login');
  });
  document.querySelectorAll('[data-guest-back]').forEach((b) => {
    b.onclick = () => {
      S.guest = true;
      if (!S.profile) S.profile = { name: '访客', av: 0, img: '' };
      startGame();
    };
  });
  document.querySelectorAll('[data-admin]').forEach((b) => {
    b.onclick = () => { location.href = '/admin'; };
  });
  document.querySelectorAll('[data-logout]').forEach((b) => {
    b.onclick = async () => {
      await api('/api/logout', {}, 'POST');
      setAuthToken('');
      S.user = null;
      S.profile = null;
      S.login = null;
      try { localStorage.removeItem(PROFILE_KEY); } catch (e) {}
      authScreen('login');
    };
  });
  document.querySelectorAll('[data-mode]').forEach((b) => {
    b.onclick = () => {
      const nm = (document.querySelector('#auName') || {}).value || '';
      S.authName = nm.trim();
      authScreen(b.dataset.mode);
    };
  });
  document.querySelectorAll('[data-submit]').forEach((b) => {
    b.onclick = () => submitAuth();
  });
  document.querySelectorAll('#auName, #auPass, #auPass2').forEach((inp) => {
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submitAuth(); }
    });
  });
  document.querySelectorAll('[data-vkill]').forEach((b) => {
    b.onclick = () => executeVerifyKill();
  });
  document.querySelectorAll('[data-answer]').forEach((b) => {
    b.onclick = () => answerCall();
  });
  document.querySelectorAll('[data-reject]').forEach((b) => {
    b.onclick = () => rejectCall();
  });
  document.querySelectorAll('[data-resume]').forEach((b) => {
    b.onclick = () => resumeGame();
  });
  document.querySelectorAll('[data-restart]').forEach((b) => {
    b.onclick = async () => {
      if (!window.confirm('这一局的进度会清掉，从头再来？')) return;
      if (authToken() || window.__STANDALONE__) await api('/api/save/reset', {}, 'POST');
      S.saved = null;
      startGame();
    };
  });
  document.querySelectorAll('[data-again]').forEach((b) => {
    b.onclick = async () => {
      document.querySelector('.endmask')?.remove();
      if (authToken() || window.__STANDALONE__) await api('/api/save/reset', {}, 'POST');
      S.saved = null;
      startGame();
    };
  });
}

/* ------------------------------------------------ 桌面 */
function viewHome() {
  const topApps = [
    { id: 'notes', lb: '备忘录', color: 'linear-gradient(145deg,#f5b935,#d48806)', ic: ICON.notes, badge: 0 },
    { id: 'settings', lb: '设置', color: 'linear-gradient(145deg,#6f7682,#414752)', ic: ICON.settings, badge: 0 }
  ];
  const dockApps = [
    { id: 'wechat', lb: '微信', color: 'linear-gradient(145deg,#18d26d,#06a34e)', ic: ICON.wechat, badge: unreadAll() },
    { id: 'phone', lb: '电话', color: 'linear-gradient(145deg,#43c461,#219344)', ic: ICON.phone, badge: 0 },
    { id: 'sms', lb: '信息', color: 'linear-gradient(145deg,#3ea6ff,#1976d2)', ic: ICON.sms, badge: S.sms.filter((x) => !x.read).length },
    { id: 'wallet', lb: '钱包', color: 'linear-gradient(145deg,#2db5a1,#187a6b)', ic: ICON.wallet, badge: 0 }
  ];
  const cell = (a) => `
    <button class="app-i" data-go="${a.id}">
      <span class="icon" style="background:${a.color}">
        ${a.ic}
        ${a.badge ? `<span class="badge">${a.badge > 99 ? '99+' : a.badge}</span>` : ''}
      </span>
      <span class="lb">${a.lb}</span>
    </button>`;
  return `
  <div class="home">
    <div class="homeClock">${esc(S.time)}</div>
    <div class="homeDate">第 ${Number(S.day) || 1} 天 · ${esc(dateOf(Number(S.day) || 1))}</div>
    <div class="homeWidget">
      <div><span>账户余额</span><b>¥ ${(Number(S.money) || 0).toLocaleString('zh-CN')}</b></div>
      <div style="text-align:right"><span>抗诈警惕</span><b>${Math.max(0, Math.min(100, Number(S.alert) || 0))} / 100</b></div>
    </div>
    <div class="grid">${topApps.map(cell).join('')}</div>
    <div class="homeFoot">第 ${Number(S.day) || 1} 天 · 还有 ${Math.max(0, TOTAL() - (Number(S.day) || 1))} 天</div>
    <div class="dock">${dockApps.map(cell).join('')}</div>
  </div>`;
}

function authScreen(mode) {
  S.view = 'login';
  S.authMode = mode || 'login';
  S.authMsg = '';
  const reg = S.authMode === 'register';
  $('#screen').classList.add('dark');
  $('#app').innerHTML = `
  <div class="home login">
    <div class="lgTop">
      <div class="lgSub">六 十 天</div>
      <h1>反诈站</h1>
      <p>一座城，八千块。<br>这六十天发生的事，都在手机里。</p>
    </div>
    <div class="lgCard">
      <div class="authTabs">
        <button class="${reg ? '' : 'on'}" data-mode="login">登录</button>
        <button class="${reg ? 'on' : ''}" data-mode="register">注册</button>
      </div>
      <input id="auName" class="lgin" maxlength="20" autocomplete="username"
             placeholder="用户名（3 到 20 个字）" value="${esc(S.authName || '')}">
      <input id="auPass" class="lgin" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}"
             placeholder="密码（至少 6 位）">
      ${reg ? `<input id="auPass2" class="lgin" type="password" autocomplete="new-password" placeholder="再输一次密码">
      <input id="auKey" class="lgin" autocomplete="off" spellcheck="false"
             placeholder="你的 API Key（sk-…，只存在服务器上）">
      <div style="font-size:11px;line-height:1.5;color:#6b7a85;padding:0 4px 6px">
        每个人用自己的模型额度，填了才有 AI 台词；不填也能注册，游戏里只会看到固定的兜底台词。
      </div>` : ''}
      <div class="authMsg" id="auMsg"></div>
      <button class="rep go" data-submit="1" style="width:100%;margin-top:4px;padding:12px 0">${reg ? '注册并进入' : '登录'}</button>
    </div>
    <p class="lgFoot">账号存在这台电脑的 data/users.db 里 · <span data-guest-back="1" style="cursor:pointer;text-decoration:underline;color:#8fa3ae">先以访客身份继续</span></p>
  </div>`;
  bind();
  const n = document.querySelector('#auName');
  if (n) n.focus();
}

function profileScreen() {
  S.view = 'login';
  const cur = S.login || S.profile || { name: '', av: 0, img: '' };
  S.login = cur;
  $('#screen').classList.add('dark');
  $('#app').innerHTML = `
  <div class="home login">
    <div class="lgTop">
      <div class="lgSub">六 十 天</div>
      <h1>反诈站</h1>
      <p>先给自己留个名字。<br>往后这六十天，别人叫你的时候，用的就是它。</p>
    </div>
    <div class="lgCard">
      <div class="lgAv" id="lgPreview">${meAvatarOf(cur, 62)}</div>
      <input id="lgName" class="lgin" maxlength="8" autocomplete="off"
             placeholder="给自己起个名字" value="${esc(cur.name)}">
      <div class="avGrid" id="lgGrid">${avGridHtml(cur)}</div>
      <button class="rep go" data-login="1" style="width:100%;margin-top:12px;padding:12px 0">进入这座城</button>
    </div>
    <p class="lgFoot">人物与事件均为虚构</p>
  </div>`;
  bind();
}

async function submitAuth() {
  const val = (sel) => (document.querySelector(sel) || {}).value || '';
  const reg = S.authMode === 'register';
  const username = val('#auName').trim();
  const password = val('#auPass');
  const again = val('#auPass2');
  const tip = (t) => {
    S.authMsg = t;
    const m = document.querySelector('#auMsg');
    if (m) m.textContent = t;
  };
  S.authName = username;
  if (!username || password.length < 6) return tip('用户名要填，密码至少 6 位');
  if (reg && again !== password) return tip('两次输入不一样');
  tip(reg ? '正在注册…' : '正在登录…');
  const myKey = reg ? ((document.querySelector('#auKey') || {}).value || '').trim() : '';
  const r = await api(reg ? '/api/register' : '/api/login',
    reg ? { username, password, api_key: myKey } : { username, password });
  if (!r.ok) return tip(r.data.error || '出了点问题，再试一次');
  setAuthToken(r.data.token);
  applyUser(r.data.user);
  S.authMsg = '';
  S.authName = '';
  if (r.data.user.nickname) return enterGame();
  return profileScreen();
}

function splash() {
  S.view = 'splash';
  $('#screen').classList.add('dark');
  $('#app').innerHTML = `
  <div class="home" style="justify-content:center;align-items:center;text-align:center;padding:0 30px">
    <div style="font-size:13px;letter-spacing:6px;color:#7d99a8">六 十 天</div>
    <h1 style="font-size:40px;font-weight:200;letter-spacing:6px;margin:16px 0 8px">反诈站</h1>
    <p style="font-size:12.5px;color:#8fa3ae;line-height:2;margin:0">一座城，八千块。<br>这六十天发生的事，都在手机里。</p>
    <div style="margin-top:26px;display:flex;align-items:center;gap:10px;justify-content:center">
      ${meAvatar(30)}
      <span style="font-size:13px;color:#9fb3bd">以「${esc(meName())}」的身份</span>
    </div>
    ${S.saved && S.saved.data
      ? `<button class="rep go" data-resume="1" style="margin-top:20px;padding:11px 30px">继续 · 第 ${Number(S.saved.data.day) || 1} 天</button>
    <p style="font-size:11px;color:#5f707a;margin-top:14px"><span data-restart="1" style="cursor:pointer;text-decoration:underline">从头再来</span></p>`
      : `<button class="rep go" data-start="1" style="margin-top:20px;padding:11px 30px">开始</button>`}
    <p style="font-size:11px;color:#5f707a;margin-top:30px">人物与事件均为虚构</p>
    <p style="font-size:11px;color:#4a5a63;margin-top:14px"><span data-logout="1" style="cursor:pointer;text-decoration:underline">换个身份</span></p>
  </div>`;
  bind();
}

/* 登录页预览头像（用临时档案，不写 S.profile） */
function meAvatarOf(p, size) {
  if (isSafeImgUrl(p.img)) return `<span class="avatar avimg" style="width:${size}px;height:${size}px;background-image:url('${p.img}')"></span>`;
  const a = AVS[(p.av | 0) % AVS.length];
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:${a.bg};font-size:${Math.round(size * 0.48)}px">${a.e}</span>`;
}

/* ------------------------------------------------ 微信 */
function sessionsList() {
  const list = Object.keys(S.msgs)
    .map((id) => {
      const ms = S.msgs[id];
      const last = [...ms].reverse().find((m) => m.who !== 'sys' && m.who !== 'typing');
      return { id, last, n: ms.length, unread: S.unread[id] || 0 };
    })
    .filter((x) => x.last)
    .sort((a, b) => b.n - a.n);
  return list;
}

function viewWechat() {
  if (S.tab === 'contacts') return viewContacts();
  if (S.tab === 'me') return viewMe();
  const list = sessionsList().filter((x) => S.filter === '全部' || contact(x.id).group === S.filter);
  const rows = list.map((x) => {
    const c = contact(x.id);
    const txt = (x.last.text || '').replace(/\s+/g, ' ').slice(0, 26);
    return `
    <button class="sess" data-open="${c.id}">
      ${contactAvatarHtml(c)}
      <span class="mid">
        <span class="nm">${esc(c.name)} <span class="tag">${esc(c.group)}</span></span>
        <span class="last">${x.last.who === 'me' ? '我：' : ''}${esc(txt)}</span>
      </span>
      <span class="right">
        <span>${esc(S.time)}</span>
        ${x.unread ? `<span class="dot">${x.unread}</span>` : ''}
      </span>
    </button>`;
  }).join('');
  return `
  <div class="wx">
    <div class="nav">微信${unreadAll() ? `（${unreadAll()}）` : ''}</div>
    <div class="search"><i>⌕</i> 搜索</div>
    <div class="filters">
      ${['全部', ...groups()].map((g) => `<button data-filter="${g}" class="${S.filter === g ? 'on' : ''}">${g}</button>`).join('')}
    </div>
    <div class="sessions">${rows || '<div class="empty">还没有消息。等等看。</div>'}</div>
    ${tabbar()}
  </div>`;
}

function viewContacts() {
  const body = groups().map((g) => {
    const cs = S.story.contacts.filter((c) => c.group === g);
    if (!cs.length) return '';
    return `<div class="groupHead">${g}</div>
      <div style="background:#fff">
      ${cs.map((c) => `
        <button class="sess" data-open="${c.id}">
          ${contactAvatarHtml(c)}
          <span class="mid">
            <span class="nm">${esc(c.name)}</span>
            <span class="last">${esc(c.note || '')}</span>
          </span>
          ${(S.unread[c.id] || 0) ? `<span class="right"><span class="dot">${S.unread[c.id]}</span></span>` : ''}
        </button>`).join('')}
      </div>`;
  }).join('');
  return `
  <div class="wx">
    <div class="nav">通讯录</div>
    <div class="sessions" style="background:#f7f7f7">${body}</div>
    ${tabbar()}
  </div>`;
}

function viewMe() {
  const pct = (v) => Math.max(0, Math.min(100, v));
  return `
  <div class="wx">
    <div class="nav">我</div>
    <div class="app" style="padding-top:6px">
      <div class="card" style="display:flex;gap:13px;align-items:center">
        ${meAvatar(52)}
        <div style="flex:1">
          <div style="font-size:17px">${esc(meName())}</div>
          <div class="muted">二十二岁 · 刚毕业 · 第 ${S.day} 天</div>
          ${S.user ? `<div class="uname">@${esc(S.user.username || '')}</div>` : `<div class="uname">访客试玩模式</div>`}
        </div>
        <button class="mini" data-edit="name">改</button>
      </div>
      ${S.edit === 'name' ? `
      <div class="card">
        <div class="muted" style="margin-bottom:8px">改个名字，最多八个字</div>
        <input id="editName" class="lgin" maxlength="8" autocomplete="off" value="${esc(meName())}">
        <div style="display:flex;gap:8px;margin-top:10px">
          <button class="rep go" data-save-name="1">保存</button>
          <button class="rep" data-edit="close">算了</button>
        </div>
      </div>` : ''}
      ${S.edit === 'av' ? `
      <div class="card">
        <div class="muted" style="margin-bottom:8px">换张头像，也可以传自己的图</div>
        <div class="avGrid" id="meGrid">${avGridHtml(S.profile)}</div>
        <div style="margin-top:10px"><button class="rep" data-edit="close">收起</button></div>
      </div>` : ''}
      <div class="card">
        <div class="row"><span class="k">身上还有</span><span class="v">¥ ${S.money.toLocaleString('zh-CN')}</span></div>
        <div class="row"><span class="k">警惕</span><span class="v">${pct(S.alert)}</span></div>
        <div class="bar"><i style="width:${pct(S.alert)}%"></i></div>
        <div class="row" style="margin-top:8px"><span class="k">和人之间的信任</span><span class="v">${pct(S.trust)}</span></div>
        <div class="bar"><i style="width:${pct(S.trust)}%;background:#4a9edb"></i></div>
        <div class="row" style="margin-top:8px"><span class="k">孤立风险</span><span class="v">${pct(S.blackout)}</span></div>
        <div class="bar"><i style="width:${pct(S.blackout)}%;background:#c25a4a"></i></div>
      </div>
      <div class="card">
        <div class="row"><span class="k">记下来的话</span><span class="v">${S.kept} 句</span></div>
        <div class="row"><span class="k">走过的天</span><span class="v">${S.day} / ${TOTAL()}</span></div>
      </div>
      ${S.user ? `<div class="card">
        <button class="rowbtn" data-key="edit"><span class="k">我的 API Key</span><span class="v">${S.user.has_key ? esc(S.user.key_hint) + ' ›' : '还没填 ›'}</span></button>
        ${S.edit === 'key' ? `
        <div style="margin-top:10px">
          <input id="meKey" class="lgin" autocomplete="off" spellcheck="false" placeholder="sk-…（换一个就覆盖）">
          <input id="meBase" class="lgin" autocomplete="off" placeholder="接口地址（留空=DeepSeek 官方）">
          <input id="meModel" class="lgin" autocomplete="off" placeholder="模型名（留空=deepseek-chat）">
          <div style="display:flex;gap:8px;margin-top:10px">
            <button class="rep go" data-save-key="1">保存并验证</button>
            <button class="rep" data-key="clear">清掉</button>
            <button class="rep" data-edit="close">算了</button>
          </div>
          <div class="authMsg" id="meKeyMsg"></div>
        </div>` : ''}
        ${S.user.role === 'admin' ? '<button class="rowbtn" data-admin="1"><span class="k">后台</span><span class="v">玩家、用量、测试 ›</span></button>' : ''}
      </div>` : (window.__STANDALONE__ ? `<div class="card">
        <div class="muted">当前为单文件离线体验版：免登录即可畅玩全部 60 天剧情，进度自动保存在本浏览器中。</div>
      </div>` : `<div class="card">
        <div class="muted" style="margin-bottom:10px">登录或注册账号可开启云端存档，也可绑定你自己的模型 API Key。</div>
        <div style="display:flex;gap:8px">
          <button class="rep go" style="flex:1" data-auth-open="login">登录账号</button>
          <button class="rep" style="flex:1;text-align:center" data-auth-open="register">注册新号</button>
        </div>
      </div>`)}
      <div class="card">
        <button class="rowbtn" data-edit="name"><span class="k">名字</span><span class="v">${esc(meName())} ›</span></button>
        <button class="rowbtn" data-edit="av"><span class="k">头像</span><span class="v">换一张 ›</span></button>
        ${S.user ? '<button class="rowbtn" data-logout="1"><span class="k">退出登录</span><span class="v">›</span></button>' : ''}
      </div>
    </div>
    ${tabbar()}
  </div>`;
}

function tabbar() {
  const b = unreadAll();
  return `<div class="tabs">
    <button data-tab="wx" class="${S.tab === 'wx' ? 'on' : ''}">微信${b ? `<b>${b}</b>` : ''}</button>
    <button data-tab="contacts" class="${S.tab === 'contacts' ? 'on' : ''}">通讯录</button>
    <button data-tab="me" class="${S.tab === 'me' ? 'on' : ''}">我</button>
  </div>`;
}

/* ------------------------------------------------ 聊天 */
function viewChat() {
  const c = contact(S.chatWith);
  const ms = S.msgs[c.id] || [];
  const bubbles = ms.map((m) => {
    if (m.who === 'sys') {
      const k = (m.kind === 'pit' || m.kind === 'good') ? m.kind : '';
      return `<div class="sys ${k}">${esc(m.text)}</div>`;
    }
    if (m.who === 'coach') {
      const srcTag = m.source === 'llm' ? 'AI 复盘' : '战术复盘';
      return `<div class="coach-msg">
        <div class="cm-h"><span>AI 战术复盘教练</span><span class="cm-tag">${srcTag}</span></div>
        <div>${esc(m.text)}</div>
        ${m.turnPoint ? `<div style="margin-top:3px;color:#4a5851">转折：${esc(m.turnPoint)}</div>` : ''}
        ${m.tip ? `<div class="cm-tip">建议：${esc(m.tip)}</div>` : ''}
      </div>`;
    }
    if (m.who === 'typing') return `<div class="typing">${contactAvatarHtml(c)}<span class="dots"><span></span><span></span><span></span></span></div>`;
    const cls = m.who === 'me' ? 'me' : '';
    return `<div class="msg ${cls} ${m.fresh ? 'new' : ''}">
      ${m.who === 'me' ? meAvatar(34) : contactAvatarHtml(c)}
      <div class="bub">${esc(m.text)}</div>
    </div>`;
  }).join('');

  let replies = '';
  if (S.ev && S.contact === c.id && !S.busy && S.idx >= 0 && S.steps[S.idx] && S.steps[S.idx].event === S.ev.id && S.replyStage === 'act') {
    const isRiskScene = S.ev.type === 'scam' || S.ev.type === 'black';
    const visibleActs = (isRiskScene && S.beat < 2)
      ? S.ev.actions.filter((a) => !a.pit)
      : S.ev.actions;
    const list = visibleActs.length ? visibleActs : S.ev.actions;
    const evid = S.verified && S.verified[S.ev.id];
    const vkillBtn = evid
      ? `<button class="rep vkill" data-vkill="1">${evid.kind === 'life' ? '✨ [小镇现场回应] ' : '🛡️ [小镇实证反杀] '}${esc(evid.label)}</button>`
      : '';
    const beatHint = (!evid)
      ? '<div style="font-size:11px;color:#0b6e4f;text-align:center;padding:2px 4px 0;font-weight:600">💡 去左侧像素小镇点击金色 [!] 地标互动，可解锁专属回应</div>'
      : '';
    replies = `<div class="replies">${vkillBtn}${beatHint}${list.map((a) => `<button class="rep" data-rep="${esc(a.label)}">${esc(a.label)}</button>`).join('')}</div>`;
  }
  if (S.replyStage === 'settle' && S.contact === c.id) {
    const pitsBox = (S.ev && Array.isArray(S.ev.pits) && S.ev.pits.length)
      ? `<div style="margin:6px 12px 4px;padding:10px 12px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;font-size:12px;line-height:1.65;color:#7c2d12">
          <b style="display:block;margin-bottom:4px;color:#c2410c">本场暗坑拆解：</b>
          ${S.ev.pits.map((p) => `<div>· ${esc(p)}</div>`).join('')}
        </div>`
      : '';
    replies = `${pitsBox}<div class="replies">
      ${S.lastResult === 'pit' && !S.keptThisStep ? `<button class="rep keep" data-keep="1">这句话记下了</button>` : ''}
      <button class="rep go" data-next="1">${findNextUnplayedIdx(S.idx + 1) < 0 ? '过完这六十天' : '继续下一场'}</button>
    </div>`;
  }

  return `
  <div class="chat">
    <div class="chatNav">
      <button class="back" data-go="wechat">‹</button>
      
      <div>
        <div class="t">${esc(c.name)}</div>
        <div class="s">${esc(c.group)}${S.ev && S.contact === c.id ? ' · ' + esc(S.ev.scene) : ''}</div>
      </div>
    </div>
    <div class="msgs">${bubbles || '<div class="empty">还没有消息</div>'}</div>
    ${replies}
    ${inputBarHtml(c)}
  </div>`;
}

function inputBarHtml(c) {
  const mine = S.ev && S.contact === c.id;
  if (mine && !S.busy && S.replyStage === 'act') {
    return `<div class="inputbar">
      <input id="typin" class="realin" autocomplete="off" value="${esc(S.draft || '')}"
             placeholder="点上面的句子，或者自己打字">
      <button class="sendbtn" data-send="1">发送</button>
    </div>`;
  }
  let hint = '现在不是这一场';
  if (mine && S.replyStage === 'settle') hint = '这一场聊完了';
  else if (mine && S.busy) hint = '对方正在打字……';
  else if (mine) hint = '等对方先开口';
  return `<div style="padding:16px 18px;text-align:center;color:#8a8f98;font-size:13px">${hint}</div>`;
}

function openChat(id) {
  S.chatWith = id;
  S.draft = '';
  S.unread[id] = 0;
  S.toast = null;
  S.view = 'chat';
  render();
}

/* ------------------------------------------------ 其它 App */
function viewSms() {
  const items = S.sms.map((s) => `
    <div class="smsItem">
      <div class="h"><b>${esc(s.title)}</b><span>第 ${Number(s.day) || 1} 天</span></div>
      <div class="t">${esc(s.text)}</div>
    </div>`).join('');
  S.sms.forEach((s) => { s.read = true; });
  return `<div class="app">
    <h1>信息</h1>
    <div class="card">${items || '<div class="muted">没有新短信</div>'}</div>
    <div class="muted">银行的、验证码的、催缴的，都会落在这里。</div>
  </div>`;
}

function viewPhone() {
  const items = S.calls.slice().reverse().map((c) => `
    <div class="row"><span class="k">${esc(c.name)} <span class="tag">${esc(c.kind || '来电')}</span></span><span class="v">第 ${Number(c.day) || 1} 天 ${esc(c.time || '')}</span></div>`).join('');
  return `<div class="app">
    <h1>电话</h1>
    <div class="card">${items || '<div class="muted">还没有通话记录</div>'}</div>
    <div class="muted">陌生号码打来的时候，先想一秒：他为什么知道你的名字。</div>
  </div>`;
}

function viewNotes() {
  const items = S.notes.map((n) => `
    <div class="todo ${n.done ? 'done' : ''}"><span class="check"></span><span>${esc(n.text)}</span></div>`).join('');
  return `<div class="app">
    <h1>备忘录</h1>
    <div class="card">${items || '<div class="muted">空的</div>'}</div>
  </div>`;
}

function viewWallet() {
  const rows = S.ledger.slice().reverse().map((l) => `
    <div class="row"><span class="k">${esc(l.label)}</span>
      <span class="v" style="color:${l.amount > 0 ? '#2f8a5b' : '#c25a4a'}">${l.amount > 0 ? '+' : ''}${l.amount.toLocaleString('zh-CN')}</span></div>`).join('');
  return `<div class="app">
    <h1>钱包</h1>
    <div class="card">
      <div class="muted">余额</div>
      <div class="money">¥ ${S.money.toLocaleString('zh-CN')}</div>
      <div class="muted">第 ${S.day} 天 · 一共 ${TOTAL()} 天</div>
    </div>
    <div class="card">${rows || '<div class="muted">还没有流水</div>'}</div>
  </div>`;
}

function viewSettings() {
  return `<div class="app">
    <h1>设置</h1>
    <div class="card">
      <div class="row"><span class="k">这一局</span><span class="v">第 ${S.day} 天</span></div>
      <div class="row"><span class="k">踩过的坑</span><span class="v">${S.log.filter((x) => x.result === 'pit').length} 次</span></div>
      ${S.user && !S.user.has_key ? `<div class="row"><span class="k">剩余模型调用次数</span><span class="v">${S.user.public_left | 0} 次</span></div>` : ''}
      <div class="row"><span class="k">存档</span><span class="v">${S.user ? '每步自动存到账号' : (window.__STANDALONE__ ? '每步自动存到本浏览器' : '访客试玩（登录可云存档）')}</span></div>
      ${!S.user && !window.__STANDALONE__ ? '<div class="row"><span class="k">账号</span><span class="v"><span data-auth-open="login" style="cursor:pointer;text-decoration:underline;color:#069c4c">登录 / 注册</span></span></div>' : ''}
      <div class="row"><span class="k">重开这一局</span><span class="v"><span data-restart="1" style="cursor:pointer;text-decoration:underline;color:#c25a4a">清档重来</span></span></div>
      <div class="row"><span class="k">版本</span><span class="v">手机界面版 v3</span></div>
    </div>
    <div class="card">
      <div class="muted">人物和事件是虚构的。真遇到事，立即拨打 110 或 96110 反诈专线，不要向陌生账户转账。</div>
    </div>
  </div>`;
}

/* ------------------------------------------------ 剧情推进 */
function push(cid, who, text, extra) {
  if (!S.msgs[cid]) S.msgs[cid] = [];
  // 每条消息记下它属于哪一场（ev），取历史时按场次筛，避免同一个人多场戏串味
  S.msgs[cid].push({ who, text, seq: S.seq++, ev: S.ev ? S.ev.id : null, ...(extra || {}) });
}

/* ------------------------------------------------ 存档 */

function packSave() {
  const msgs = {};
  Object.keys(S.msgs || {}).forEach((k) => {
    const arr = (S.msgs[k] || []).filter((m) => m.who !== 'typing');
    if (arr.length) msgs[k] = arr;
  });
  return {
    v: 1,
    idx: S.idx, beat: S.beat, day: S.day, time: S.time, over: !!S.over,
    money: S.money, trust: S.trust, alert: S.alert, blackout: S.blackout, kept: S.kept,
    flags: S.flags || [], msgs, unread: S.unread || {}, calls: S.calls || [],
    sms: S.sms || [], notes: S.notes || [], ledger: S.ledger || [], log: S.log || [],
    seq: S.seq || 0, replyStage: S.replyStage || '', lastResult: S.lastResult || '',
    tab: S.tab || 'wx', filter: S.filter || '全部'
  };
}

function unpackSave(d, steps, map) {
  d = (d && typeof d === 'object') ? d : {};
  const idx = Number(d.idx) | 0;
  const step = steps && steps[idx];
  const rawMsgs = (d.msgs && typeof d.msgs === 'object' && !Array.isArray(d.msgs)) ? d.msgs : {};
  const msgs = {};
  Object.keys(rawMsgs).forEach((cid) => {
    if (!Array.isArray(rawMsgs[cid])) return;
    msgs[cid] = rawMsgs[cid].filter((m) => m && typeof m === 'object').map((m) => ({
      who: ['me', 'them', 'sys', 'coach'].includes(m.who) ? m.who : 'sys',
      kind: ['pit', 'good'].includes(m.kind) ? m.kind : '',
      text: String(m.text || ''),
      turnPoint: m.turnPoint ? String(m.turnPoint) : '',
      tip: m.tip ? String(m.tip) : '',
      source: m.source === 'llm' ? 'llm' : 'rules',
      seq: Number(m.seq) || 0,
      ev: m.ev ? String(m.ev) : null,
      fresh: false,
    }));
  });
  const rawUnread = (d.unread && typeof d.unread === 'object' && !Array.isArray(d.unread)) ? d.unread : {};
  const unread = {};
  Object.keys(rawUnread).forEach((k) => { unread[String(k)] = Math.max(0, Number(rawUnread[k]) | 0); });
  return {
    idx, beat: Math.max(0, Number(d.beat) | 0),
    day: Math.max(1, Number(d.day) | 0) || 1,
    time: String(d.time || '06:40').slice(0, 12),
    over: !!d.over,
    money: Math.max(0, Number(d.money) | 0),
    trust: Math.max(0, Math.min(100, Number(d.trust) | 0)),
    alert: Math.max(0, Math.min(100, Number(d.alert) | 0)),
    blackout: Math.max(0, Math.min(100, Number(d.blackout) | 0)),
    kept: Math.max(0, Number(d.kept) | 0),
    flags: Array.isArray(d.flags) ? d.flags.map((x) => String(x || '')) : [],
    msgs, unread,
    calls: Array.isArray(d.calls) ? d.calls.filter((c) => c && typeof c === 'object').map((c) => ({
      name: String(c.name || ''), day: Math.max(1, Number(c.day) | 0) || 1,
      time: String(c.time || '').slice(0, 12), kind: String(c.kind || '来电'),
    })) : [],
    sms: Array.isArray(d.sms) ? d.sms.filter((s) => s && typeof s === 'object').map((s) => ({
      title: String(s.title || ''), text: String(s.text || ''),
      day: Math.max(1, Number(s.day) | 0) || 1, read: !!s.read,
    })) : [],
    notes: Array.isArray(d.notes) ? d.notes.filter((n) => n && typeof n === 'object').map((n) => ({
      text: String(n.text || ''), done: !!n.done,
    })) : [],
    ledger: Array.isArray(d.ledger) ? d.ledger.filter((l) => l && typeof l === 'object').map((l) => ({
      label: String(l.label || ''), amount: Number(l.amount) || 0,
    })) : [],
    log: Array.isArray(d.log) ? d.log.filter((l) => l && typeof l === 'object').map((l) => ({
      event: String(l.event || ''), action: String(l.action || ''),
      result: ['pit', 'good', 'neutral'].includes(l.result) ? l.result : 'neutral',
    })) : [],
    seq: Math.max(0, Number(d.seq) | 0),
    replyStage: ['act', 'settle'].includes(d.replyStage) ? d.replyStage : '',
    lastResult: ['pit', 'good', 'neutral'].includes(d.lastResult) ? d.lastResult : '',
    tab: ['wx', 'contacts', 'me'].includes(d.tab) ? d.tab : 'wx',
    filter: String(d.filter || '全部').slice(0, 16),
    ev: step ? map[step.event] : null,
    contact: step ? step.contact : null,
    chatWith: step ? step.contact : null,
    busy: false, keptThisStep: false, toast: null, draft: '', hint: true, saved: null
  };
}

function saveSoon() {
  if (!authToken() && !window.__STANDALONE__) return;
  clearTimeout(S.saveT);
  S.saveT = setTimeout(saveNow, 300);
}

async function saveNow() {
  if (!authToken() && !window.__STANDALONE__) return;
  const r = await api('/api/save', { data: packSave() });
  if (!r.ok) console.warn('[save] 没存上', r.status, r.data && r.data.error);
}

async function enterGame() {
  S.saved = null;
  const r = await api('/api/save');
  if (r.ok && r.data && r.data.save) S.saved = r.data.save;
  splash();
}

function resumeGame() {
  const d = S.saved && S.saved.data;
  if (!d) return startGame();
  S.epoch = (S.epoch || 0) + 1;
  Object.assign(S, unpackSave(d, S.steps, S.map));
  if (S.over) { finish(); return; }          // 已经过完一年：直接把结局调回来
  if (!S.ev) {
    S.view = 'home';
    render();
    return;
  }
  S.view = 'home';
  S.toast = { cid: S.contact, text: '上次说到这儿了' };
  render();
}

function lastEventFor(cid) {
  const step = S.steps[S.idx];
  return step && step.contact === cid ? S.map[step.event] : null;
}

function findNextUnplayedIdx(startIdx) {
  if (!S.steps || !S.steps.length) return -1;
  const done = new Set(S.doneSteps || []);
  for (let i = Math.max(0, startIdx); i < S.steps.length; i++) {
    if (!done.has(S.steps[i].event)) return i;
  }
  for (let i = 0; i < Math.min(startIdx, S.steps.length); i++) {
    if (!done.has(S.steps[i].event)) return i;
  }
  return -1;
}

async function nextStep(forcedIdx) {
  if (S.view === 'login' || S.view === 'splash') return;
  S.epoch = (S.epoch || 0) + 1;
  const ep = S.epoch;
  if (typeof forcedIdx === 'number' && forcedIdx >= 0 && forcedIdx < S.steps.length) {
    S.idx = forcedIdx;
  } else {
    const nxt = findNextUnplayedIdx(S.idx + 1);
    if (nxt < 0) return finish();
    S.idx = nxt;
  }
  const step = S.steps[S.idx];
  if (!Array.isArray(S.doneSteps)) S.doneSteps = [];
  if (!S.doneSteps.includes(step.event)) S.doneSteps.push(step.event);
  const ev = S.map[step.event];
  S.ev = ev;
  S.contact = step.contact;
  S.beat = 0;
  S.keptThisStep = false;
  S.rejectCount = 0;
  S.day = step.day;
  S.time = step.time || '10:00';
  S.replyStage = '';
  S.lastResult = '';

  // 每一步都先回到桌面：消息到了，自己点开
  S.chatWith = step.contact;
  S.toast = null;
  if (contact(step.contact).kind !== 'call') S.view = 'home';

  // 前情：固定旁白 + 有条件的旁白
  const bridge = pickBridge(step);
  push(step.contact, 'sys', `第 ${step.day} 天 · ${S.time}`);
  push(step.contact, 'sys', bridge);

  // 短信的伏笔：验证码、分期生效
  if (step.event === 'kefu_call') {
    addSms('服务号', '【平台安全】验证码 631428，5 分钟内有效。任何人索要都不要给。');
  }
  updateNotes(step.event, null);

  render();
  const c = contact(step.contact);
  if (c.kind === 'call') {
    showCall(c);
  } else {
    await deliverOpening(step, ev);
  }
  saveSoon();
}

function pickBridge(step) {
  if (step.bridge_if) {
    for (const k of Object.keys(step.bridge_if)) {
      if (S.flags.includes(k)) return step.bridge_if[k];
    }
  }
  return step.bridge || '';
}

function addSms(title, text) {
  S.sms.unshift({ title, text, day: S.day, read: false });
}

function updateNotes(evId, result) {
  const map = {
    job_ad: '招聘：先交钱的活儿，一律不去',
    normal_hr: '面试：社保从哪个月开始缴，问清楚',
    kefu_call: '任何要验证码的电话，一律挂掉',
    shuadan: '垫钱做任务，就是被骗的开始',
    credit_call: '征信只在人民银行征信中心查',
    police_call: '公安不会电话办案，没有安全账户',
    secondhand: '二手交易只走平台担保',
    pig_butcher: '网上认识的人带你投资，一定是骗局'
  };
  if (map[evId]) {
    const existing = S.notes.find((n) => n.text === map[evId]);
    if (!existing) {
      S.notes.push({ text: map[evId], done: result === 'good' });
    } else if (result === 'good') {
      existing.done = true;
    }
  }
}

async function fetchOpen(ev) {
  // 开场这句由模型现场说；模型不可用时才退回剧本里的那句话
  try {
    const r = await api('/api/open', { event_id: ev.id, state: snap() });
    return ((r.data && r.data.reply) || '').trim() || ev.opening;
  } catch (e) {
    return ev.opening;
  }
}

async function deliverOpening(step, ev) {
  const ep = S.epoch;
  const cid = step.contact;
  push(cid, 'typing', '');
  render();
  const line = await fetchOpen(ev);
  if (ep !== S.epoch) return;
  await sleep(450);
  if (ep !== S.epoch) return;
  const i = (S.msgs[cid] || []).findIndex((m) => m.who === 'typing');
  if (i >= 0) S.msgs[cid].splice(i, 1);
  push(cid, 'them', line, { fresh: true });
  playCue('msg');
  S.replyStage = 'act';
  if (S.view !== 'chat' || S.chatWith !== cid) {
    S.unread[cid] = (S.unread[cid] || 0) + 1;
    S.toast = { cid, text: line };
    const mine = cid;
    setTimeout(() => {
      if (ep === S.epoch && S.toast && S.toast.cid === mine) { S.toast = null; render(); }
    }, 4200);
  }
  render();
  markRead();
}

function markRead() {
  S.msgs[S.chatWith]?.forEach((m) => { m.fresh = false; });
}

/* ------------------------------------------------ 来电 */
function showCall(c) {
  const app = $('#app');
  app.insertAdjacentHTML('beforeend', `
    <div class="callmask">
      ${contactAvatarHtml(c, 'cav')}
      <div class="cname">${esc(c.name)}</div>
      <div class="cnum">${esc(c.id === 'kefu' ? '400-6351 · 未知机构' : c.id === 'credit' ? '未知号码 · 归属地不明' : '陌生来电')}</div>
      <div class="hintx">第 ${Number(S.day) || 1} 天 · ${esc(S.time)}</div>
      <div class="btns">
        <button class="cbtn end" data-reject="1">拒接</button>
        <button class="cbtn ans" data-answer="1">接听</button>
      </div>
    </div>`);
  bind();
  S.callPending = c;
  playCue('ring');
  if (window.PixelTown) window.PixelTown.onCall(c && c.name);
}

async function answerCall() {
  const c = S.callPending;
  document.querySelector('.callmask')?.remove();
  if (window.PixelTown) window.PixelTown.onCallEnd(true);
  S.calls.push({ name: c.name, day: S.day, time: S.time, kind: '已接' });
  S.chatWith = c.id;
  S.unread[c.id] = 0;
  S.view = 'chat';
  render();
  const _st = S.steps[S.idx];
  if (_st && _st.contact === c.id) await deliverOpening(_st, S.map[_st.event]);
}

async function rejectCall() {
  const ep = S.epoch;
  const c = S.callPending;
  document.querySelector('.callmask')?.remove();
  if (window.PixelTown) window.PixelTown.onCallEnd(false);
  S.rejectCount = (S.rejectCount || 0) + 1;
  S.calls.push({ name: c.name, day: S.day, time: S.time, kind: '已拒接' });
  if (S.rejectCount >= 2 && S.ev && S.ev.type === 'scam') {
    S.chatWith = c.id;
    S.unread[c.id] = 0;
    S.view = 'chat';
    S.alert = Math.min(100, S.alert + 8);
    S.lastResult = 'good';
    S.log.push({ event: S.ev.id, action: '连续拒接陌生来电', result: 'good' });
    push(c.id, 'sys', '〔连续拒接陌生来电 · 你抢回了这三十秒，成功躲过！〕', { kind: 'good' });
    updateNotes(S.ev.id, 'good');
    S.replyStage = 'settle';
    try {
      localStorage.setItem('af.done.game', '1');
      localStorage.setItem('af.profile.game', JSON.stringify({
        money: S.money, alert: S.alert, trust: S.trust, blackout: S.blackout,
        flags: S.flags.slice(),
        pits: S.log.filter((x) => x.result === 'pit').length,
        goods: S.log.filter((x) => x.result === 'good').length,
        finished: !!S.over, ts: Date.now()
      }));
    } catch (e) {}
    saveSoon();
    render();
    return;
  }
  push(c.id, 'sys', '你挂了。三十秒后，同一个号码又打进来（再拒接一次即可彻底拦截）。');
  render();
  await sleep(1100);
  if (ep !== S.epoch) return;
  showCall(c);
}

/* ------------------------------------------------ 回复 */
function sendTyped() {
  const inp = document.querySelector('#typin');
  if (!inp || S.busy || S.replyStage !== 'act') return;
  const v = (inp.value || S.draft || '').trim();
  if (!v) return;
  inp.value = '';
  S.draft = '';
  choose(v, true);
}

async function choose(label, typed) {
  if (S.busy) return;
  // 串台闸：只有这一场对应的那个联系人窗口，才能推进这一场
  if (!S.ev || !S.contact || S.chatWith !== S.contact) return;
  const ep = S.epoch;
  S.busy = true;
  S.replyStage = '';
  push(S.chatWith, 'me', label, { fresh: true });
  push(S.chatWith, 'typing', '');
  render();

  const hist = (S.msgs[S.chatWith] || [])
    .filter((m) => (m.who === 'me' || m.who === 'them') && m.ev === S.ev.id)
    .map((m) => ({ who: m.who === 'me' ? 'player' : 'them', text: m.text }))
    .slice(-8);

  let reply = '……';
  try {
    const r = await api('/api/talk', { event_id: S.ev.id, beat: S.beat, text: label, history: hist, state: snap() });
    if (ep !== S.epoch) return;
    if (r.status === 401 || r.status === 403) {
      setAuthToken('');
      S.user = null;
      reply = (r.data && r.data.error) || '登录已失效，请重新登录';
    } else {
      const d = r.data || {};
      reply = d.reply || '……';
      try { localStorage.setItem('af.done.game', '1'); } catch (e) {}
      if (d.public_left != null && S.user) S.user.public_left = d.public_left;
    }
  } catch (e) { /* 走兜底 */ }

  await sleep(560);
  if (ep !== S.epoch) return;
  const arr = S.msgs[S.chatWith] || [];
  const i = arr.findIndex((m) => m.who === 'typing');
  if (i >= 0) arr.splice(i, 1);
  push(S.chatWith, 'them', reply, { fresh: true });
  S.beat++;
  S.busy = false;
  markRead();

  if (S.beat >= 5) return settle(label, typed);
  const matchedAct = (S.ev.actions || []).find((a) => a.label === label);
  if (matchedAct && (S.ev.type === 'scam' || S.ev.type === 'black')) {
    const isDecisive = !!matchedAct.pit || (!!matchedAct.good && /挂断|拉黑|报警|不去了|走人|拒绝/.test(matchedAct.label));
    if (isDecisive) return settle(label, typed);
  }
  if (typed && (S.ev.type === 'scam' || S.ev.type === 'black') && S.beat >= 1) {
    if (/挂断|挂了|拉黑|报警|110|96110|骗子|不转|不去|拒绝|验证码是|转过去了/.test(label)) {
      return settle(label, typed);
    }
  }
  S.replyStage = 'act';
  saveSoon();
  render();
  markRead();
}

function snap() {
  return { day: S.day, money: S.money, trust: S.trust, alert: S.alert, blackout: S.blackout, kept: S.kept, flags: S.flags.slice() };
}

async function mapAction(label) {
  if (!S.ev) return label;
  if (S.ev.actions.some((a) => a.label === label)) return label;
  try {
    const r = await api('/api/judge', { event_id: S.ev.id, text: label });
    if (r.data && r.data.label) return r.data.label;
  } catch (e) { /* 归不了类就当没选 */ }
  return label;
}

async function settle(label) {
  const ep = S.epoch;
  const act = await mapAction(label);
  if (ep !== S.epoch) return;
  if (act !== label) push(S.contact, 'sys', '〔按「' + act + '」结算〕');
  let d = null;
  const before = S.money;
  try {
    const r = await fetch('/api/settle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: S.ev.id, action: act, state: snap() })
    });
    d = await r.json();
  } catch (e) { /* 忽略 */ }
  if (ep !== S.epoch) return;

  if (d && d.state) {
    S.money = d.state.money;
    S.trust = d.state.trust;
    S.alert = d.state.alert;
    S.blackout = d.state.blackout;
    S.flags = d.state.flags || S.flags;
  }
  const result = (d && d.result) || 'neutral';
  S.lastResult = result;
  S.log.push({ event: S.ev.id, action: act, result });

  if (S.money !== before) {
    S.ledger.push({ label: `${S.ev.scene} · ${act}`, amount: S.money - before });
  }
  if (result === 'pit') {
    if (!S.ev.quiet) {                      // 第 15 场不说破，让玩家自己对上第 2 场
      push(S.contact, 'sys', '〔这句话你记住了〕', { kind: 'pit' });
      updateNotes(S.ev.id, 'pit');
    }
    if (S.money < before && (result === 'pit' || S.ev.id === 'kefu_call' || S.ev.id === 'credit_call' || S.ev.id === 'police_call')) {
      addSms('银行', `您尾号 3847 的账户转出 ${Math.abs(S.money - before).toLocaleString('zh-CN')} 元，余额 ${S.money.toLocaleString('zh-CN')} 元。`);
    }
  } else if (result === 'good') {
    push(S.contact, 'sys', '〔这一关你躲过去了〕', { kind: 'good' });
    updateNotes(S.ev.id, 'good');
  }
  if (window.PixelTown) {
    window.PixelTown.onSettle(result, S.money - before, S.ev && S.ev.scene);
  }

  S.replyStage = 'settle';
  if (S.ev && (S.ev.type === 'scam' || S.ev.type === 'black')) {
    fetchGameDebrief(ep, S.ev, S.contact, act, result);
  }
  try {
    localStorage.setItem('af.profile.game', JSON.stringify({
      money: S.money, alert: S.alert, trust: S.trust, blackout: S.blackout,
      flags: S.flags.slice(),
      pits: S.log.filter((x) => x.result === 'pit').length,
      goods: S.log.filter((x) => x.result === 'good').length,
      finished: !!S.over, ts: Date.now()
    }));
  } catch (e) {}
  saveSoon();
  render();
}

async function fetchGameDebrief(ep, ev, cid, act, result) {
  if (!ev || !cid) return;
  const hist = (S.msgs[cid] || [])
    .filter((m) => (m.who === 'me' || m.who === 'them') && m.ev === ev.id)
    .map((m) => ({ who: m.who === 'me' ? 'player' : 'them', text: m.text }))
    .slice(-10);
  try {
    const r = await api('/api/ai/debrief', {
      mode: 'game',
      event_id: ev.id,
      result,
      action: act,
      history: hist,
      state: snap()
    });
    if (ep !== S.epoch || !r.ok || !r.data || !r.data.result) return;
    const res = r.data.result;
    push(cid, 'coach', res.summary || '', {
      turnPoint: res.turning_point || '',
      tip: res.defense_tip || '',
      source: res.source || 'rules'
    });
    render();
    saveSoon();
  } catch (e) {}
}

/* ------------------------------------------------ 结局 */
async function finish() {
  let data = null;
  try {
    const r = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: snap(), log: S.log })
    });
    data = await r.json();
  } catch (e) { /* 忽略 */ }

  const ending = (data && data.ending) || { title: '结束', line: '这六十天过完了。' };
  const hits = (data && data.pits_hit) || [];
  const all = Object.values(S.msgs).flat()
    .filter((m) => m.who === 'me' || m.who === 'them')
    .sort((a, b) => a.seq - b.seq);
  const firstLine = all.find((m) => m.who === 'them');
  const lastMine = [...all].reverse().find((m) => m.who === 'me');

  S.over = true;
  try {
    localStorage.setItem('af.profile.game', JSON.stringify({
      money: S.money, alert: S.alert, trust: S.trust, blackout: S.blackout,
      flags: S.flags.slice(),
      pits: S.log.filter((x) => x.result === 'pit').length,
      goods: S.log.filter((x) => x.result === 'good').length,
      finished: true, ts: Date.now()
    }));
  } catch (e) {}
  saveSoon();
  S.view = 'ending';
  S.time = '23:58';
  setStatus();
  if (window.PixelTown) window.PixelTown.onEnding(ending && ending.title);
  $('#app').innerHTML = `
    <div class="endmask">
      <div class="tag2">第 ${Math.min(S.day, TOTAL())} 天</div>
      <h2>${esc(ending.title)}</h2>
      <div class="line">${esc(ending.line)}</div>
      ${firstLine ? `<div class="q">「${esc(firstLine.text)}」<br><span style="opacity:.5">六十天前，有人对你说的</span></div>` : ''}
      ${lastMine ? `<div class="q">「${esc(lastMine.text)}」<br><span style="opacity:.5">今天，你说出去的</span></div>` : ''}
      <div class="stats">
        <div><b>${data ? data.score : 0}</b>分</div>
        <div><b>¥${S.money.toLocaleString('zh-CN')}</b>剩下的钱</div>
        <div><b>${hits.length}</b>踩的坑</div>
      </div>
      ${hits.length ? `<ul>${hits.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      <div class="end-coach" id="endCoach"><b>AI 60 天总复盘</b>正在生成你的专属避坑总结…</div>
      <button class="again" data-again="1">重来一次</button>
    </div>`;
  bind();
  api('/api/ai/debrief', { mode: 'game', event_id: 'ending', state: snap(), log: S.log }).then((r) => {
    const box = document.getElementById('endCoach');
    if (!box) return;
    if (!r.ok || !r.data || !r.data.result) {
      box.style.display = 'none';
      return;
    }
    const res = r.data.result;
    box.innerHTML = `<b>AI 60 天总复盘（${res.source === 'llm' ? 'AI 实时' : '离线复盘'}）</b>
      <div>${esc(res.summary || '')}</div>
      <div style="margin-top:4px;opacity:.88">关键点：${esc(res.turning_point || '')}</div>
      <div style="margin-top:4px;color:#2ee6a8">建议：${esc(res.defense_tip || '')}</div>`;
  }).catch(() => {});
}

window.jumpToEvent = function(evId) {
  if (!evId || !S.steps || !S.steps.length) return;
  const targetIdx = S.steps.findIndex((st) => st.event === evId);
  if (targetIdx < 0) return;
  S.epoch = (S.epoch || 0) + 1;
  document.querySelector('.callmask')?.remove();
  document.querySelector('.endmask')?.remove();
  S.over = false;
  S.busy = false;
  S.keptThisStep = false;
  S.toast = null;
  S.replyStage = '';
  nextStep(targetIdx);
};

async function executeVerifyKill() {
  if (S.busy || !S.ev || S.replyStage !== 'act') return;
  const evid = S.verified && S.verified[S.ev.id];
  if (!evid) return;
  const ep = S.epoch;
  S.busy = true;
  push(S.contact, 'me', evid.label);
  render();
  await sleep(420);
  if (ep !== S.epoch) return;
  const replyMap = {
    mom_call: '那就好那就好！记得按时吃饭，陌生人要钱要验证码千万别信啊。',
    job_ad: '切，还跑去警务站问？算你机灵，不聊了！（对方已将你删除）',
    normal_hr: '好，心态很稳！明天上午十点带份简历过来聊聊。',
    kefu_call: '……啊？你去快递驿站当面核实了？（嘟嘟嘟——对方匆忙挂断了电话）',
    shuadan: '行吧，你既去问过反诈民警那就算了……（你已被移出群聊）',
    roommate_ask: '哈哈你比我当年稳多了！有事随时喊我，咱俩互相兜底。',
    credit_call: '你、你就在银行里面？那没事了！（对方立刻切断通话）',
    mom_money: '哈哈对上暗号就好！妈就喜欢你这股仔细劲儿，在外面这样我彻底放心了。',
    police_call: '……你在警务站门口？信号不好先挂了！（对方已拉黑并失联）',
    secondhand: '切，不点链接拉倒，不买了！（对方火速注销账号）',
    pig_butcher: '连我都不信还去问家里人和警察，算我白聊了！（对方已删除好友）',
    mom_home: '太好了！路上注意安全，妈在家给你炖好汤等着！',
  };
  const isLife = evid.kind === 'life';
  push(S.contact, 'them', replyMap[S.ev.id] || (isLife ? '好嘞，稳稳当当的！' : '……你竟然去现场核实了！（对方仓促挂断）'));
  S.alert = Math.min(100, (S.alert || 50) + (isLife ? 5 : 12));
  S.lastResult = 'good';
  const actName = (isLife ? '小镇现场互动回应（' : '小镇实地核实反杀（') + (evid.from || '现场互动') + '）';
  S.log.push({ event: S.ev.id, action: actName, result: 'good' });
  push(S.contact, 'sys', isLife ? '〔小镇现场联动完成！心态更稳，警觉 +5〕' : '〔实地核实一击反杀！你守住了钱包，警觉 +12〕', { kind: 'good' });
  updateNotes(S.ev.id, 'good');
  S.replyStage = 'settle';
  S.busy = false;
  if (window.PixelTown) {
    window.PixelTown.onSettle('good', 0, S.ev && S.ev.scene, true);
  }
  if (S.ev && (S.ev.type === 'scam' || S.ev.type === 'black')) {
    fetchGameDebrief(ep, S.ev, S.contact, actName, 'good');
  }
  try {
    localStorage.setItem('af.profile.game', JSON.stringify({
      money: S.money, alert: S.alert, trust: S.trust, blackout: S.blackout,
      flags: S.flags.slice(),
      pits: S.log.filter((x) => x.result === 'pit').length,
      goods: S.log.filter((x) => x.result === 'good').length,
      finished: !!S.over, ts: Date.now()
    }));
  } catch (e) {}
  saveSoon();
  render();
}

window.PhoneBridge = {
  openApp(viewName) {
    const allowed = ['home', 'wechat', 'sms', 'phone', 'notes', 'wallet', 'settings'];
    if (!allowed.includes(viewName)) return;
    document.querySelector('.callmask')?.remove();
    S.view = viewName;
    if (viewName !== 'chat') S.chatWith = null;
    playCue('msg');
    render();
  },
  unlockEvidence(evId, label, from, kind) {
    if (!evId || !label) return false;
    if (!S.verified) S.verified = {};
    S.verified[evId] = { label, from: from || '像素小镇核实', kind: kind || 'scam' };
    if (S.ev && S.ev.id === evId && S.contact) {
      if (S.callPending && S.callPending.id === S.contact) {
        answerCall();
      } else if (S.view !== 'chat' || S.chatWith !== S.contact) {
        S.chatWith = S.contact;
        S.unread[S.contact] = 0;
        S.view = 'chat';
        render();
      } else {
        render();
      }
    } else {
      render();
    }
    return true;
  },
  advanceDay() {
    if (S.replyStage === 'settle' && !S.busy) {
      nextStep();
      return true;
    }
    return false;
  },
  receiveSms(sender, text, bonusAlert) {
    if (!text) return;
    addSms(sender || '96110 反诈中心', text);
    if (bonusAlert && !S.over) {
      S.alert = Math.max(0, Math.min(100, (S.alert || 50) + Number(bonusAlert)));
    }
    S.toast = {
      id: '__sms__',
      name: sender || '96110 反诈中心',
      text: text,
      time: S.time,
      color: '#0b6e4f',
      openSms: true,
    };
    playCue('msg');
    render();
    setTimeout(() => {
      if (S.toast && S.toast.text === text) {
        S.toast = null;
        render();
      }
    }, 4500);
  },
  receiveWechat(contactId, text) {
    const cid = contactId || 'mom';
    if (!text) return;
    push(cid, 'them', text);
    S.unread[cid] = (S.unread[cid] || 0) + 1;
    const c = contact(cid);
    S.toast = { id: cid, name: c.name, text, time: S.time, color: c.color };
    playCue('msg');
    render();
  },
  triggerEvent(evId) {
    if (typeof window.jumpToEvent === 'function') window.jumpToEvent(evId);
  },
  getState() {
    return {
      day: S.day,
      time: S.time,
      money: S.money,
      alert: S.alert,
      eventId: (S.ev && S.ev.id) || '',
      scene: (S.ev && S.ev.scene) || '',
      eventType: (S.ev && S.ev.type) || '',
    };
  },
};

boot();
