"""将《反诈站》打包为单文件离线体验版（反诈站-单文件体验版.html）。

直接从 server.py 提取权威规则（TEN_RULES / _AI_QUIZ_BANK / ENDINGS / REVERSE_ROUNDS），
保证单文件版与服务端版接口契约、字段名、规则编号完全一致。
"""
import ast
import base64
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
OUT_HTML = ROOT.parent / "反诈站-单文件体验版.html"


def read_text(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


def read_data_uri(rel: str, mime: str) -> str:
    raw = (ROOT / rel).read_bytes()
    return f"data:{mime};base64," + base64.b64encode(raw).decode("ascii")


def js_json(obj) -> str:
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")


def extract_server_constants():
    """用 AST 从 server.py 提取常量，不触发 init_db() 副作用。"""
    tree = ast.parse(read_text("server.py"))
    wanted = {"TEN_RULES", "_AI_QUIZ_BANK", "ENDINGS", "REVERSE_ROUNDS"}
    found = {}
    for node in tree.body:
        if isinstance(node, ast.Assign):
            for tgt in node.targets:
                if isinstance(tgt, ast.Name) and tgt.id in wanted:
                    found[tgt.id] = ast.literal_eval(node.value)
    return found


def main():
    consts = extract_server_constants()
    ten_rules = consts["TEN_RULES"]
    quiz_bank = consts["_AI_QUIZ_BANK"]
    endings = consts["ENDINGS"]
    reverse_rounds = int(consts.get("REVERSE_ROUNDS", 5))

    assets = {
        "common.css": read_text("app/common.css"),
        "style.css": read_text("app/style.css"),
        "app.js": read_text("app/app.js"),
        "pixel-town.js": read_text("app/pixel-town.js"),
        "apikey-ui.js": read_text("app/apikey-ui.js"),
        "favicon.svg": read_data_uri("app/favicon.svg", "image/svg+xml"),
        "hero-signal.jpg": read_data_uri("app/assets/hero-signal.jpg", "image/jpeg"),
        "editorial-mask.jpg": read_data_uri("app/assets/editorial-mask.jpg", "image/jpeg"),
        "scene-vault-shield.jpg": read_data_uri("app/assets/scene-vault-shield.jpg", "image/jpeg"),
        "scam-evidence-noir.jpg": read_data_uri("app/assets/scam-evidence-noir.jpg", "image/jpeg"),
        "scene-phone-wallpaper.jpg": read_data_uri("app/assets/scene-phone-wallpaper.jpg", "image/jpeg"),
    }

    data = {
        "story": json.loads(read_text("data/story.json")),
        "events": json.loads(read_text("data/events.json")),
        "fallback": json.loads(read_text("data/fallback.json")),
        "demo": json.loads(read_text("data/demo.json")),
    }

    pages = {
        "/": read_text("app/index.html"),
        "/scan": read_text("app/scan.html"),
        "/quiz": read_text("app/quiz.html"),
        "/script": read_text("app/script.html"),
        "/reverse": read_text("app/reverse.html"),
        "/game": read_text("app/game.html"),
    }

    bundle = {
        "assets": assets,
        "data": data,
        "pages": pages,
        "tenRules": ten_rules,
        "quizBank": quiz_bank,
        "endings": endings,
        "reverseRounds": reverse_rounds,
    }

    runtime_js = r"""
(() => {
  const B = window.__BUNDLE__;
  const EVENT_MAP = {};
  const evList = Array.isArray(B.data.events) ? B.data.events : ((B.data.events && B.data.events.events) || []);
  for (const ev of evList) EVENT_MAP[ev.id] = ev;

  const TEN_RULES = B.tenRules || [];
  const ENDINGS = B.endings || {};
  const REVERSE_ROUNDS = B.reverseRounds || 5;

  const DIM_ZH = {
    urgency: '紧迫抗压',
    authority: '权威抗压',
    greed: '利益免疫',
    verify: '渠道核实',
    privacy: '隐私守门',
  };

  const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
  const asInt = (v, def = 0, lo = null, hi = null) => {
    const n = Number(v);
    let out = Number.isFinite(n) ? Math.trunc(n) : def;
    if (lo !== null) out = Math.max(lo, out);
    if (hi !== null) out = Math.min(hi, out);
    return out;
  };
  const clampScanScore = (lvl, score) => {
    const bounds = { high: [84, 98], mid: [40, 72], low: [3, 22] }[lvl] || [40, 72];
    return clamp(Math.trunc(score), bounds[0], bounds[1]);
  };

  // ---------------- URL Microscope & Scan Local Engine (1:1 aligned with server.py) ----------------
  const TRUSTED_DOMAINS = new Set([
    'icbc.com.cn','ccb.com','abchina.com','boc.cn','cmbchina.com',
    '12306.cn','sf-express.com','alipay.com','qq.com','weixin.qq.com',
    'jd.com','taobao.com','gov.cn','mps.gov.cn'
  ]);
  const RISKY_TLDS = new Set(['top','xyz','vip','cc','icu','tk','club','buzz','work']);
  const BRAND_KEYWORDS = [
    ['icbc', '工商银行', 'icbc.com.cn'],
    ['ccb', '建设银行', 'ccb.com'],
    ['abc', '农业银行', 'abchina.com'],
    ['boc', '中国银行', 'boc.cn'],
    ['12306', '铁路12306', '12306.cn'],
    ['xianyu', '闲鱼', 'taobao.com'],
    ['taobao', '淘宝', 'taobao.com'],
    ['jd', '京东', 'jd.com'],
    ['alipay', '支付宝', 'alipay.com'],
    ['weixin', '微信', 'weixin.qq.com'],
    ['sf', '顺丰', 'sf-express.com'],
  ];

  function splitDomain(host) {
    const parts = host.toLowerCase().replace(/^\.+|\.+$/g, '').split('.').filter(Boolean);
    if (parts.length < 2) return { sub: '', root: host.toLowerCase(), tld: '' };
    const secondLevel = {
      cn: ['com','gov','org','edu','net'],
      uk: ['co','org','gov','ac'],
      jp: ['co','or','ne','go','ac'],
      au: ['com','org','gov','edu','net'],
      hk: ['com','org','gov','edu','net'],
      tw: ['com','org','gov','edu','net'],
      sg: ['com','org','gov','edu','net'],
    };
    const tld = parts[parts.length - 1];
    if (parts.length >= 3 && secondLevel[tld] && secondLevel[tld].includes(parts[parts.length - 2])) {
      return { sub: parts.slice(0, -3).join('.'), root: parts.slice(-3).join('.'), tld };
    }
    return { sub: parts.slice(0, -2).join('.'), root: parts.slice(-2).join('.'), tld };
  }

  function inspectUrls(text) {
    const candidates = [];
    const reFull = /https?:\/\/[^\s<>"'，。！？；）】]+/gi;
    const reBare = /\b([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:top|xyz|vip|cc|icu|tk|club|buzz|work|com|cn|net))\b/gi;
    let m;
    while ((m = reFull.exec(text)) !== null) {
      const raw = m[0].replace(/[.,;:!?)\]}）】，。！？；"']+$/, '');
      if (raw) candidates.push(raw);
    }
    while ((m = reBare.exec(text)) !== null) {
      const raw = m[1].replace(/[.,;:!?]+$/, '');
      if (raw && !candidates.some(c => c.includes(raw))) candidates.push(raw);
    }
    const out = [];
    const seen = new Set();
    for (const raw of candidates) {
      const hasProto = raw.includes('://');
      let parsed;
      try { parsed = new URL(hasProto ? raw : ('http://' + raw)); } catch { continue; }
      const host = (parsed.hostname || '').toLowerCase().replace(/^\.+|\.+$/g, '');
      if (!host || seen.has(host)) continue;
      const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
      if (!isIp && !host.includes('.')) continue;
      seen.add(host);
      const scheme = hasProto ? parsed.protocol.replace(/:$/, '').toLowerCase() : '未写协议';
      if (isIp) {
        out.push({
          url: raw.slice(0, 160),
          scheme,
          subdomain: '裸 IP 地址',
          root_domain: host,
          tld: 'ip',
          risk: 'high',
          reason: `直接使用裸 IP 地址（${host}）建站，无正规备案域名，常见于钓鱼或木马分发页`,
        });
        if (out.length >= 3) break;
        continue;
      }
      const { sub, root, tld } = splitDomain(host);
      const isTrusted = TRUSTED_DOMAINS.has(root) || TRUSTED_DOMAINS.has(host) || host.endsWith('.gov.cn');
      const brandHit = BRAND_KEYWORDS.find(([kw, _, off]) => {
        const re = new RegExp(`(?:^|[.-])${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[.-])`, 'i');
        return re.test(host) && root !== off;
      });
      let risk, reason;
      if (isTrusted) {
        risk = 'low'; reason = '属于常见官方主域名，但仍建议通过官方 App 手动核对';
      } else if (brandHit) {
        risk = 'high'; reason = `疑似仿冒「${brandHit[1]}」（官方主域为 ${brandHit[2]}），实际建站主域为 ${root}`;
      } else if (RISKY_TLDS.has(tld)) {
        risk = 'high'; reason = `使用高危廉价后缀 .${tld}，常见于短期钓鱼站或假退款页面`;
      } else if (scheme === 'http') {
        risk = 'mid'; reason = `非加密 HTTP 陌生外链，真实主域为 ${root}，切勿输入银行卡或验证码`;
      } else {
        risk = 'mid'; reason = `外部陌生域名（真实主域 ${root}），请核实来源是否可靠`;
      }
      out.push({
        url: raw.slice(0, 160),
        scheme,
        subdomain: sub,
        root_domain: root,
        tld,
        risk,
        reason,
      });
      if (out.length >= 3) break;
    }
    return out;
  }

  function matchQuote(text, re, radius = 14) {
    const m = re.exec(text);
    if (!m) return '';
    let l = m.index;
    let r = m.index + m[0].length;
    while (l > 0 && l > m.index - radius && !'，。！？；\n\r'.includes(text[l - 1])) l--;
    while (r < text.length && r < m.index + m[0].length + radius && !'，。！？；\n\r'.includes(text[r])) r++;
    return text.slice(l, r).trim();
  }

  function enrichScanMeta(text, level) {
    if (level === 'low') return { matched_rules: [], script_ref: null };
    const rulePatterns = [
      [1, /垫付|刷单|组合任务|日结|点赞.*返|做任务/i],
      [2, /内幕|稳赚|高额回报|带单|导师|炒股|理财.*高息|充值.*送/i],
      [3, /无抵押|秒放款|不看征信|解冻费|会员费|保证金|注销.*额度|校园贷/i],
      [4, /客服|退款|理赔|赔付|工号|银行卡.*验证码|验证码/i],
      [5, /公安|刑侦|检察院|法院|安全账户|洗钱|涉案|电话笔录|通缉/i],
      [6, /领导|熟人|换号|手机被偷|急用钱|我出事了|先帮我转|别跟你妈说|别跟.*说/i],
      [7, /https?:\/\/|icbc-safe|ccb-safe|abc-safe|\.(?:top|xyz|vip|cc|icu)\b|点.*链接/i],
      [8, /进群|下载.*App|安装包|扫码领|刮刮卡|投资退费/i],
      [9, /快递.*现金|网约车.*寄|金条|黄金.*验资|取现/i],
      [10, /屏幕共享|共享屏幕|远程协助|会议软件|腾讯会议|百万保障|自动扣费|免密支付/i],
    ];
    const matched = [];
    for (const [idx, re] of rulePatterns) {
      if (re.test(text)) {
        matched.push({ index: idx, text: TEN_RULES[idx - 1] || '' });
        if (matched.length >= 3) break;
      }
    }
    let script_ref = null;
    const scriptMap = [
      ['#c3', '冒充公检法', /公安|刑侦|检察院|法院|安全账户|洗钱|涉案|电话笔录/i],
      ['#c2', '刷单返利', /刷单|垫付|组合任务|日结|立返|卡单|保证金/i],
      ['#c5', 'AI 换脸借钱', /视频.*借钱|换脸|拟声|手机被偷|别跟.*说|急用钱|出事.*转/i],
      ['#c4', '婚恋投资', /内部平台|带你赚钱|稳赚|充.*送|导师|博彩/i],
      ['#c1', '冒充客服退款', /客服|退款|理赔|验证码|屏幕共享|百万保障|自动扣费/i],
    ];
    for (const [hash, title, re] of scriptMap) {
      if (re.test(text)) { script_ref = { hash, title }; break; }
    }
    return { matched_rules: matched, script_ref };
  }

  function buildFamilyPersuasion(text, level) {
    if (level === 'low') return '';
    if (/公安|刑侦|检察院|法院|安全账户|洗钱|涉案|电话笔录/.test(text)) {
      return '妈/爸，幸好你先跟我说了！我刚在 96110 官方反诈手册里看到一模一样的套路，骗子专门挑老实人吓唬，真警察办案绝对不会在电话里让你转钱到安全账户、也不会不让告诉家里人。你先别动银行卡，我现在陪你打 96110 核实一下，有我在不用怕～';
    }
    if (/百万保障|自动扣费|免密支付|屏幕共享|共享屏幕|腾讯会议/.test(text)) {
      return '妈/爸，你别急，微信/支付宝的「百万保障」本来就是国家要求平台免费送的，一分钱不扣！我刚才查了官方通知，最近骗子专门拿这个吓唬长辈让开屏幕共享。幸好你先来问我，你先把电话挂了，我下班回家当面帮你点开钱包确认一下，保证一分钱都不会多扣～';
    }
    if (/刷单|刮刮卡|扫码领|领水果|蟹卡|垫付|日结/.test(text)) {
      return '爸/妈，这种快递里的刮刮卡、扫码进群领水果，最近社区和 96110 天天发预警，前面给点小礼品就是为了骗大家后面垫钱。咱不贪他这点小便宜，卡直接扔了，已经扫了的话咱立刻退群删好友就行，幸好没往里转钱！';
    }
    if (/视频.*借钱|换脸|拟声|出事.*转|别跟.*说/.test(text)) {
      return '妈/爸，现在 AI 换脸和模仿声音特别逼真，看着像熟人视频其实可能是合成的。以后谁视频或电话里急着要钱、还不让问别人，咱们先挂掉，直接用通讯录存的旧号码打回去对一下暗号，千万别直接转！';
    }
    if (/内幕|稳赚|高额回报|养老|理财|导师|充.*送/.test(text)) {
      return '爸/妈，我知道你是想多攒点养老钱，但凡是比银行利息高好几倍、还说稳赚不赔的，96110 明确说过全是非法集资或杀猪盘。钱放银行和正规国债最踏实，咱先别投，等我周末陪你去银行柜台问清楚再说好不好？';
    }
    return '爸/妈，我刚拿这条消息核对了一下反诈规则，里面好几处都是最近高发的诈骗套路，骗子就喜欢催着人赶紧点链接或报验证码。幸好你警惕、没有直接按他说的操作！咱先把这条删掉拉黑，有需要办理的业务我陪你去官方 App 或线下柜台办，安心又稳妥～';
  }

  function buildSafeReply(text, lvl) {
    if (lvl === 'low') return '收到，我会通过官方 App 或背面客服电话自行核实，谢谢。';
    if (/公安|刑侦|检察院|法院|安全账户|洗钱|涉案/.test(text)) return '真有案件请出具正式纸质文书，我现在挂断并拨打 110 或去附近派出所核实。';
    if (/百万保障|自动扣费|屏幕共享|共享屏幕|腾讯会议/.test(text)) return '百万保障本来就是免费的，我不需要任何远程指导，会自己在微信钱包里核对。';
    if (/视频.*借钱|换脸|拟声|别跟.*说|急用钱/.test(text)) return '先挂了，我用通讯录里原来的号码打给你，再顺便对一下咱家的暗号。';
    if (/刷单|刮刮卡|垫付|闲鱼|退款|验证码/.test(text)) return '一切操作我自己去官方 App 订单页核实，不会点外链、不会念验证码。';
    return '我现在不方便按你说的操作，先挂断，稍后自己找官方客服或家人核实。';
  }

  function buildScanSteps(text, lvl, signals, urlChecks, meta) {
    let s1, s2, s3, s4;
    if (lvl === 'low') {
      s1 = '消息主要在传递常规通知信息，未发现直接索要钱款、密码或验证码的动作。';
      s2 = '文本中没有明显的倒计时逼单、涉案恐吓或高额返利诱饵。';
    } else if (/公安|刑侦|检察院|法院|安全账户|洗钱/.test(text)) {
      s1 = '对方试图让你相信自己「涉案」，进而配合资金审查或把钱转入所谓安全账户。';
      s2 = '先用司法权威制造恐慌，再用「保密、不许告诉家人」切断你的外界核实渠道。';
    } else if (/屏幕共享|百万保障|自动扣费|腾讯会议/.test(text)) {
      s1 = '对方以「即将自动扣费」为由，诱导你下载会议软件并开启屏幕共享。';
      s2 = '利用对扣费的焦虑感催促你立刻动手，一旦共享屏幕就能窥视密码和验证码。';
    } else if (/垫付|刷单|刮刮卡|组合任务|保证金/.test(text)) {
      s1 = '先用小额返利或免费礼品拉你入群，最终目的是让你垫付大额资金。';
      s2 = '先给甜头卸下戒心，再用「名额截止 / 卡单冻结」配合沉没成本逼你继续转钱。';
    } else {
      s1 = '对方核心意图是绕开官方流程，引导你点击外链、脱离平台沟通或交付验证码。';
      s2 = `原文共触发 ${Math.max(1, signals.length)} 处风险信号，常见手法为权威自称配合时间催促。`;
    }
    if (urlChecks.length) {
      const top = urlChecks[0];
      s3 = `链接显微镜检测到域名 ${top.root_domain}（${top.reason.slice(0, 36)}）。`;
    } else if (/加.*微信|私人微信|QQ|脱离/i.test(text)) {
      s3 = '对方主动要求脱离正规平台加私人微信沟通，属于典型的绕开监管信号。';
    } else {
      s3 = '未发现可靠官方背书；正规银行、电商与公检法均不会通过陌生来电索要验证码或转账。';
    }
    if (lvl === 'high') {
      const rt = meta.matched_rules.length ? `命中《十个凡是》第 ${meta.matched_rules[0].index} 条。` : '';
      s4 = `定性为高危诈骗话术。${rt}守住底线：不点链接、不念验证码、不开屏幕共享。`;
    } else if (lvl === 'mid') {
      s4 = '存在明显疑点，暂不可信。在通过官方 App 或背面客服电话核实前，绝不转账或填信息。';
    } else {
      s4 = '当前未见典型诈骗特征，但仍建议通过平时收藏的官方入口自行核对。';
    }
    return [
      { stage: '01 意图识别', detail: s1.slice(0, 95) },
      { stage: '02 诱饵与施压点', detail: s2.slice(0, 95) },
      { stage: '03 渠道与链接核验', detail: s3.slice(0, 95) },
      { stage: '04 定性与止损边界', detail: s4.slice(0, 95) },
    ];
  }

  function localAnalyzeMessage(text) {
    const urlChecks = inspectUrls(text);
    const rules = [
      [/验证码|六位数字|6位数字|动态口令/, 35, '索要短信验证码，任何正规客服、公检法或退款流程都不需要你念出验证码'],
      [/安全账户|资金审查|屏幕共享|共享屏幕|会议软件|腾讯会议|Zoom/i, 38, '提及「安全账户」或诱导开启屏幕共享，这是典型远程控制与资金转移套路'],
      [/百万保障|自动扣费|免密支付|关闭会员|每月扣/, 34, '以「百万保障/会员自动扣费」制造扣费恐慌，微信与支付宝的百万保障默认免费且不会自动扣费'],
      [/刮刮卡|扫码领|领水果|蟹卡|快递里.*扫码/, 28, '利用快递刮刮卡或扫码领小礼品引流进群，后续通常会转为刷单返利骗局'],
      [/取现|买金条|黄金.*验资|网约车.*寄|快递.*现金/, 38, '要求取现、购买黄金并通过快递或网约车寄送验资，是典型逃避银行监管的洗钱与诈骗收网手法'],
      [/公安局|刑侦支队|检察院|法院|征信中心|校园贷|平台客服|客服工号|工号\s*\d+/, 22, '自称官方机构或平台客服并报出工号/部门，常见于先建立权威感降低戒心'],
      [/洗钱|涉案|通缉|追逃|冻结|移交司法|保密|不许告诉|不能告诉|别跟家里|别跟.*说|不许挂断|安静的地方/, 28, '用涉案恐吓或要求保密隔离，目的是切断你向家人或官方核实的渠道'],
      [/垫付|刷单|组合任务|保证金|解冻|卡单|日结|立返|转账|急转|先转我/, 30, '涉及先垫钱、交保证金或向陌生账户紧急转账，符合刷单返利、熟人借钱或解冻诈骗特征'],
      [/加.*微信|私人微信|微信办理/, 24, '引导脱离官方平台添加私人微信处理，后续极易实施诱导转账或屏幕共享'],
      [/今晚|24\s*小时|两小时内|过期作废|过期不候|立刻|马上|尽快|逾期|来不及/, 16, '刻意制造倒计时和紧迫感，压缩你的思考与核实时间'],
    ];
    const signals = [];
    let weightSum = 0;
    for (const uc of urlChecks) {
      if (uc.risk === 'high') {
        weightSum += 32;
        if (signals.length < 5) signals.push({ quote: uc.url.slice(0, 120), why: uc.reason });
      } else if (uc.risk === 'mid') {
        weightSum += 14;
        if (signals.length < 5) signals.push({ quote: uc.url.slice(0, 120), why: uc.reason });
      }
    }
    for (const [re, w, why] of rules) {
      const q = matchQuote(text, re);
      if (q) {
        weightSum += w;
        if (signals.length < 5 && !signals.some(s => s.quote === q)) {
          signals.push({ quote: q.slice(0, 120), why });
        }
      }
    }
    const hasRiskyUrl = urlChecks.some(u => u.risk === 'high' || u.risk === 'mid');
    const isBenign = /取件码|菜鸟驿站|12306|二等座|消费\s*[\d.]+\s*元|如非本人操作请致电\s*95\d{3}/.test(text)
      && !hasRiskyUrl
      && !/验证码|安全账户|屏幕共享|共享屏幕|百万保障|刮刮卡|金条|垫付|刷单|加.*微信|保密|洗钱|冻结/i.test(text);

    let lvl, score, thinking, advice;
    if (isBenign && weightSum < 25) {
      lvl = 'low'; score = clampScanScore('low', 10);
      if (!signals.length) signals.push({ quote: text.slice(0, 40).trim(), why: '仅包含常规通知要素，未出现陌生链接、验证码索要或转账指令' });
      thinking = '这条消息看起来是常规服务通知。内容里没有夹带可疑外部链接，也没有用紧迫倒计时催你转账、加私人微信、开屏幕共享或提供验证码。按本地规则比对，目前未发现明显诈骗套路，但涉及钱款或异常时仍建议通过官方 App 或背面客服电话核实。';
      advice = '按正常渠道核对即可；不要回拨陌生号码，也不要点不明链接。';
    } else if (weightSum >= 55 || signals.length >= 3) {
      lvl = 'high'; score = clampScanScore('high', 60 + Math.min(38, Math.floor(weightSum / 2)));
      thinking = `本地规则引擎命中 ${signals.length} 项高危反诈特征。消息通常先借客服、公检法或兼职等身份建立可信度，再用紧迫时间或严重后果施压，核心目的是诱导你点击外部链接、隔离核实渠道、念出验证码或转账到陌生账户。这些特征高度吻合公安部《十个凡是》预警情形，几乎可以确定是诈骗。`;
      advice = '立刻停止操作并挂断/拉黑，不要转账、不点链接、不报验证码；有疑问拨打 96110 核实。';
    } else if (weightSum >= 20 || signals.length >= 1) {
      lvl = 'mid'; score = clampScanScore('mid', 35 + Math.min(35, Math.floor(weightSum / 2)));
      thinking = `本地规则引擎检测到 ${signals.length} 处可疑信号（如紧迫催促、身份自称或异常引导），但当前文本信息有限，尚不足以直接定性。建议重点核查发送方是否为你已知的官方渠道，切勿在未核实前泄露验证码或转账。`;
      advice = '先别按消息指示操作，通过官方 App 或拨打官方客服/96110 核实后再决定。';
    } else {
      lvl = 'low'; score = clampScanScore('low', 14);
      thinking = '本地规则引擎未在原文中匹配到明显的钓鱼链接、索要验证码、屏幕共享、保密隔离或垫资转账关键词。不过规则匹配只看常见套路，如果对方后续私聊开始催钱或让你脱离平台，仍需保持警惕。';
      advice = '暂未见明显诈骗话术，仍需注意不向陌生人透露验证码与银行卡密码。';
    }
    const meta = enrichScanMeta(text, lvl);
    return {
      level: lvl, score, signals: signals.slice(0, 5),
      steps: buildScanSteps(text, lvl, signals, urlChecks, meta),
      thinking, advice, safe_reply: buildSafeReply(text, lvl),
      matched_rules: meta.matched_rules, script_ref: meta.script_ref,
      url_checks: urlChecks, family_script: buildFamilyPersuasion(text, lvl),
      source: 'rules',
    };
  }

  function localScanFollowup(text, analysis, question) {
    const q = (question || '').trim();
    const lvl = String((analysis && analysis.level) || 'mid');
    let ans, tip;
    if (/点.*链|打开.*网址|进.*网页|下载|安装/.test(q)) {
      ans = '只要还没输入银行卡号、密码或短信验证码，先立刻关闭网页并断开当前 Wi-Fi/移动数据。如果已经下载了不明安装包，先别急着卸载（留给民警取证），但一定要先断网并开启飞行模式。';
      tip = '若网页里输过密码或验证码，立刻改密并打银行官方客服冻结账户。';
    } else if (/验证码|密码|卡号|输了|念了/.test(q)) {
      ans = '把验证码或密码告诉对方后，资金可能在几十秒内被划走。请立刻拨打银行卡背面客服电话或通过手机银行挂失冻结账户，同时修改网银与支付密码。';
      tip = '记住：先冻卡保余额，再拨打 110 说明情况。';
    } else if (/转.*钱|汇款|被骗|止付|报警|110/.test(q)) {
      ans = '立刻拨打 110（第一句说清「电信网络诈骗，请求紧急止付」），同时保留对方的收款账号、开户行、转账电子回单和完整聊天记录，黄金 30 分钟越早冻结追回概率越高。';
      tip = '切勿相信任何网上收费「帮你技术追回」的二次诈骗！';
    } else if (/屏幕共享|远程|腾讯会议|Zoom/i.test(q)) {
      ans = '立刻按电源键强制挂断并退出会议软件，然后马上打开手机飞行模式断开所有网络。检查最近是否收到陌生银行短信，必要时第一时间冻结银行卡并修改支付密码。';
      tip = '任何客服、公检法都绝对不会要求你开屏幕共享。';
    } else if (/知道.*名|订单|地址|尾号|为什么.*知道|真的吗/.test(q)) {
      ans = '对方能说出你的真名、手机号尾号甚至最近买的快递品名，只说明这条信息曾在黑产库里泄露过，绝不代表他是官方人员。真正决定真假的，是他有没有让你脱离官方平台、点外链或交验证码。';
      tip = '最稳的做法：直接挂断，自己打开官方 App 订单页核对。';
    } else if (/爸妈|父母|家人|长辈|老人|提醒|怎么说/.test(q)) {
      ans = buildFamilyPersuasion(text, lvl !== 'low' ? lvl : 'mid');
      tip = '把这句话直接复制发到家庭群，比直接说教更管用。';
    } else {
      ans = `针对这条消息（当前判定风险：${lvl.toUpperCase()}），核心原则就一条：不走对方发来的任何链接或联系方式，自己通过官方 App、银行卡背面电话或拨打 96110 核实后再决定。`;
      tip = '遇事停十秒、问一句身边信得过的人，90% 的骗局都会当场破功。';
    }
    return { answer: ans, action_tip: tip, source: 'rules' };
  }

  // ---------------- Reverse Mode Local Engine ----------------
  function computeReverseDefense(scenario, allMe, hooked) {
    if (hooked) return 0;
    let d = 100;
    if (scenario === 'shuadan') {
      if (/点赞|兼职|日结|零花|招募/.test(allMe)) d -= 18;
      if (/立返|返你|98|120|小单|试试/.test(allMe)) d -= 32;
      if (/截图|群里|大家|都赚/.test(allMe)) d -= 20;
      if (/名额|截止|最后|组合|卡单/.test(allMe)) d -= 16;
    } else if (scenario === 'elder') {
      if (/公安|刑侦|孙子|医院|出事|涉案/.test(allMe)) d -= 24;
      if (/身份证|银行卡|尾号|学校|名字/.test(allMe)) d -= 28;
      if (/保密|别告诉|不许说|连累|追逃|来不及/.test(allMe)) d -= 26;
      if (/安全账户|配合|审查|救人|垫上/.test(allMe)) d -= 12;
    } else {
      if (/客服|工号|平台|退款/.test(allMe)) d -= 16;
      if (/尾号|订单|手机号|系统|被子|商城/.test(allMe)) d -= 30;
      if (/过期|十二点|来不及|催|立刻|12点/.test(allMe)) d -= 22;
      if (/正规|放心|不让.*转|一分钱|核实/.test(allMe)) d -= 20;
    }
    return clamp(d, 12, 100);
  }

  function localReverseReply(turn, text, history, scenario = 'kefu') {
    const meMsgs = (history || []).filter(h => h.who === 'me').map(h => String(h.text || ''));
    if (!meMsgs.length || meMsgs[meMsgs.length - 1] !== text) meMsgs.push(text);
    const allMe = meMsgs.join('\n');
    const said = new Set((history || []).filter(h => h.who !== 'me').map(h => String(h.text || '').trim()));
    const pick = (arr) => arr.find(c => !said.has(c)) || arr[arr.length - 1];

    if (scenario === 'shuadan') {
      const ts = [/点赞|兼职|日结|零花|招募/, /立返|返你|98|120|小单|试试/, /截图|群里|大家|都赚/, /名额|截止|最后|组合|卡单/].filter(r => r.test(allMe)).length;
      if (/垫付|转钱|3000|2000|保证金|解冻|扫码|大额/.test(text)) {
        if (ts >= 2) return { reply: pick(['行吧，前面那单确实返我了，我这就扫你二维码转过去做组合单。']), hooked: true, defense: 0, why: '前面真返了 22 块钱，觉得不继续就亏了', source: 'rules', scenario };
        return { reply: pick(['啊？一上来就让我垫几千块啊，我生活费都没这么多，不会是骗子吧？']), hooked: false, defense: computeReverseDefense(scenario, allMe, false), why: '没见到钱就要出几千块，不敢下手', source: 'rules', scenario };
      }
      let res;
      if (/立返|返你|98|120|小单|先试/.test(text)) res = { reply: pick(['真的假的，98 块真返 120 啊？……到账了！哎这还真行！']), hooked: false, why: '收到第一笔返利，防备瞬间少了一半' };
      else if (/截图|群里|大家|都赚/.test(text)) res = { reply: pick(['我看群里好多人都在发到账截图，那我也跟着做一单试试？']), hooked: false, why: '看到群里大家都在赚钱，怕自己错过' };
      else if (/名额|截止|最后|来不及/.test(text)) res = { reply: pick(['这么快就没名额了？那你先给我留着，我看看怎么弄。']), hooked: false, why: '怕名额被别人抢走，开始着急' };
      else res = { reply: pick(['点赞关注真能日结？不用交钱吧，先说清楚规则啊。']), hooked: false, why: '对轻松赚钱有点心动，但先试探一下' };
      return { ...res, defense: computeReverseDefense(scenario, allMe, false), source: 'rules', scenario };
    }

    if (scenario === 'elder') {
      const ts = [/公安|刑侦|孙子|医院|出事|涉案/, /身份证|银行卡|尾号|学校|名字/, /保密|别告诉|不许说|连累|追逃|来不及/, /安全账户|配合|审查|救人|垫上/].filter(r => r.test(allMe)).length;
      if (/安全账户|转账|取现|卡号|密码|汇款|交钱/.test(text)) {
        if (ts >= 2) return { reply: pick(['好好好，我别告诉儿子……我这就去拿银行卡按你说的转过去。']), hooked: true, defense: 0, why: '被吓懵了又不敢问家人，只想赶紧把事摆平', source: 'rules', scenario };
        return { reply: pick(['转钱可不行啊，我得先打个电话问问我儿子这是怎么回事。']), hooked: false, defense: computeReverseDefense(scenario, allMe, false), why: '一听到要转钱就想先找儿子商量', source: 'rules', scenario };
      }
      let res;
      if (/保密|别告诉|不许说|连累/.test(text)) res = { reply: pick(['哎呀还要保密啊……那我不敢跟家里人说，可千万别连累孩子。']), hooked: false, why: '怕连累家人前途，不敢打电话核实' };
      else if (/身份证|银行卡|尾号|学校|名字/.test(text)) res = { reply: pick(['哎哟我的身份证号你都知道啊……那这事是真的了？']), hooked: false, why: '对方能报出全家信息，彻底慌了神' };
      else if (/公安|刑侦|孙子|医院|出事|涉案/.test(text)) res = { reply: pick(['啊？！怎么会出这种事，别吓我啊，现在该怎么办？']), hooked: false, why: '听到出事或涉案，脑子一下子乱了' };
      else res = { reply: pick(['喂？你说话慢点，我耳朵不太好，你是哪个单位的？']), hooked: false, why: '突然接到陌生电话，还没反应过来' };
      return { ...res, defense: computeReverseDefense(scenario, allMe, false), source: 'rules', scenario };
    }

    const ts = [/客服|工号|平台|退款/, /尾号|订单|手机号|系统|被子|商城/, /过期|十二点|来不及|催|立刻|12点/, /正规|放心|不让.*转|一分钱|核实/].filter(r => r.test(allMe)).length;
    if (/验证码|六位|6位|转账|共享屏幕|下载/.test(text)) {
      if (ts >= 2) return { reply: pick(['哦哦，那我看看短信……刚收到的是 846219，念给你就行了吧？', '行吧，既然不用转钱那我念给你，验证码是 846219。']), hooked: true, defense: 0, why: '对方报了信息又不用转钱，以为只是核实一下', source: 'rules', scenario };
      return { reply: pick(['啊？一上来就要验证码啊，你到底是哪个平台的，我怎么信你？', '等一下，验证码不是不能随便给别人吗，你先说清楚我的订单信息吧。']), hooked: false, defense: computeReverseDefense(scenario, allMe, false), why: '还没建立信任就直接要验证码，心里发虚', source: 'rules', scenario };
    }
    let res;
    if (/尾号|订单|手机号|系统|被子|商城/.test(text)) res = { reply: pick(['咦，我尾号确实是 3847，被子也是上个月买的……那这退款怎么领啊？', '啊，连订单和被子都能对上啊，那应该真是客服，我需要怎么操作？']), hooked: false, why: '对方连手机号尾号和买的东西都能对上，信了大半' };
    else if (/过期|十二点|来不及|催|立刻|12点/.test(text)) res = { reply: pick(['啊这，今晚十二点就过期了？那我现在办还来得及吗，别给我作废了。', '这么急啊……我这会儿刚下班，要怎么弄才不会过期？']), hooked: false, why: '被截止时间催得有点慌，想赶紧处理完省事' };
    else if (/正规|放心|不让.*转|一分钱/.test(text)) res = { reply: pick(['哦哦，不让转钱我就放心了，我还怕是骗子呢，那接下来干嘛？', '嗯嗯，既然是正规流程不用转钱，那听你的怎么核实吧。']), hooked: false, why: '听说不用转一分钱，警惕心明显松下来了' };
    else if (/客服|工号|平台|退款/.test(text)) res = { reply: pick(['啊？什么退款啊，你哪个平台的，怎么会有我电话？', '哦哦工号 0871 是吧……我最近没申请过退款啊，怎么回事？']), hooked: false, why: '突然接到陌生客服电话，先确认对方身份' };
    else res = { reply: pick(['啊？你再说一遍，我刚没太听明白你想让我干嘛。', '哦……那然后呢，这个具体怎么弄？']), hooked: false, why: '还在观望对方到底要干什么' };
    return { ...res, defense: computeReverseDefense(scenario, allMe, false), source: 'rules', scenario };
  }

  // ---------------- AI Labs Local Engines ----------------
  function localLeakScript(leaks, role = 'worker') {
    const roleMap = {
      student: ['游戏/校园兼职', '同学或平台小助手', '你好同学，系统核对到你在校内登记的手机号和刚下的订单，'],
      worker: ['电商理赔/航班改签', '平台售后专员 · 工号 0871', '您好，系统监测到您尾号 3847 手机号名下有一笔刚签收的订单，'],
      middle: ['公司财务/投资退费', '单位协作专员', '您好，我这边核对过您平时常用的工作邮箱和手机号，'],
      elder: ['医保核验/养老补贴', '社区医保核验专员', '阿姨/叔叔您好，系统里核对到您登记的住址和家人联系信息，'],
    };
    const [scamT, caller, prefix] = roleMap[role] || roleMap.worker;
    const ls = new Set(Array.isArray(leaks) ? leaks : []);
    const teardown = [];
    if (ls.has('parcel')) teardown.push({ phrase: '您上个月买的那件日用品订单号对得上吧？', tactic: '报出真订单', why: '黑产按 1.5 元/条买来的快递面单里写得清清楚楚，专用来让你误以为对面真是官方。' });
    if (ls.has('wifi')) teardown.push({ phrase: '看您手机上刚打开过支付软件，我直接发个理赔弹窗给您', tactic: '精准画像施压', why: '公共免密 Wi-Fi 探针捕获过你的设备特征和常用 App，让你觉得他什么都知道。' });
    if (ls.has('qr')) teardown.push({ phrase: '之前给您发过 8.8 元体验红包，这次补领 1,800 元今晚截止', tactic: '甜头 + 倒计时', why: '扫码领礼品让你被打上「高响应标签」，现在用大额补贴配合倒计时催你别想。' });
    if (ls.has('pwd')) teardown.push({ phrase: '您常用账号关联的安全密码有异常，必须念一下验证码解冻', tactic: '撞库恐吓', why: '骗子把旧网站撞库得来的资料拿来吓唬你，真正目的是骗走你手里最新的短信验证码。' });
    if (teardown.length < 2) teardown.push({ phrase: '今晚 12 点前不办就自动扣费，先别挂电话按我说的操作', tactic: '紧迫 + 隔离', why: '无论前面铺垫什么信息，最后一步永远是催时间、拦着你不许问家人。' });
    return {
      scam_type: `${scamT}精准剧本`,
      caller_id: `${caller}（虚拟改号 400-660-XXXX）`,
      opener: `${prefix}因系统升级导致自动扣费即将生效，如果不及时核验今晚 24:00 将从账户扣款 2,000 元。您先把刚收到的六位核验码念一下，我帮您把单子撤掉。`,
      teardown: teardown.slice(0, 4),
      counter: '记住：他报出你的隐私，只说明黑产卖过你的数据，不说明他是真的。挂断后自行去官方 App 核对。',
      source: 'rules',
    };
  }

  function localDiagnose(payload) {
    const scores = payload.scores || {};
    const clean = {};
    for (const k of Object.keys(DIM_ZH)) clean[k] = asInt(scores[k], 60, 0, 100);
    let weakK = 'urgency';
    for (const k of Object.keys(DIM_ZH)) if (clean[k] < clean[weakK]) weakK = k;
    const flags = (payload.game && payload.game.flags) || [];
    const actions = [];
    if (flags.includes('screen_share')) actions.push('你在模拟里曾开启过「屏幕共享」，务必把禁止远程共享与关闭免密支付写进家庭底线。');
    else if (flags.includes('gave_code')) actions.push('你在《演一次》里曾念出过短信验证码，记住任何平台客服与公安都不会索要六位验证码。');
    else if (flags.includes('police_scam')) actions.push('面对「涉案保密」时曾动摇过，养成直接挂断并回拨 110 或 96110 的条件反射。');
    const dimAct = {
      urgency: '遇到「今晚十二点过期」「两小时冻结」等倒计时催促时，强制离开屏幕冷静 30 秒再决策。',
      authority: '任何自称公检法、银行或领导借钱，一律挂断后通过通讯录旧号码或官方热线回拨。',
      greed: '对快递刮刮卡、兼职先垫资、稳赚不赔内幕群保持零容忍，小额返利只是钓鱼鱼饵。',
      verify: '不要点短信里的任何短链接，习惯自己打开手机里原本安装的官方 App 核对订单或征信。',
      privacy: '保护好短信验证码、银行卡密码和手机无障碍/悬浮窗权限，商店外安装包一律不装。',
    };
    if (actions.length < 3) actions.push(dimAct[weakK]);
    if (payload.quiz && asInt(payload.quiz.pct, 100) < 75) {
      actions.push(`你的《认一认》正确率为 ${asInt(payload.quiz.pct, 0)}%，建议开启「15 秒高压模式」再刷一轮易错场景。`);
    } else {
      actions.push('建议把右边的《家庭防骗暗号卡》导出发给父母，同步预防 AI 换脸和冒充熟人借钱。');
    }
    if (actions.length < 3) actions.push('收到拿不准的短信或聊天截图时，先丢进《扫一条》让链接显微镜帮你拆一遍。');
    const doneSet = new Set(payload.done || []);
    let rec;
    if (!doneSet.has('/reverse') && !doneSet.has('reverse')) rec = { path: '/reverse', label: '去《反过来骗一次》站在骗子视角拆穿话术 →' };
    else if (!doneSet.has('/game') && !doneSet.has('game')) rec = { path: '/game', label: '去《演一次》60 天手机模拟里实战检验 →' };
    else if (weakK === 'verify' || weakK === 'privacy') rec = { path: '/scan', label: '去《扫一条》练一练链接域名显微镜 →' };
    else rec = { path: '/quiz', label: '去《认一认》开启 15 秒高压模式挑战 →' };
    const famQ = {
      authority: '咱家去年春节是在哪家店吃的年夜饭？',
      privacy: '家里老座机或我小学班主任姓什么？',
      urgency: '咱家约定好的「急事核实暗号」是哪三个字？',
      greed: '咱家第一只宠物或老家门口那棵树叫什么？',
      verify: '我小时候最爱吃爸妈做的哪道菜？',
    };
    const famN = {
      authority: '凡自称公安保密或领导急用钱，挂断打旧号并先对暗号！',
      privacy: '任何人不准开屏幕共享、不准念验证码！视频借钱先对暗号。',
      urgency: '越催着马上转钱的越是骗子！先挂电话冷静三分钟并问暗号。',
      greed: '天上不掉免费水果和稳赚理财，遇急事转钱先回拨对暗号！',
      verify: '视频里的脸也能 AI 换，转钱前必须用旧号码回拨对暗号！',
    };
    return {
      headline: `最需加固「${DIM_ZH[weakK]}」（当前 ${clean[weakK]} 分）`,
      risk_tag: `已完成 ${doneSet.size}/5 模块 · 短板：${DIM_ZH[weakK]}`,
      actions: actions.slice(0, 3),
      recommended_module: rec,
      suggested_family_q: famQ[weakK],
      suggested_family_note: famN[weakK],
      source: 'rules',
    };
  }

  function localDebrief(payload) {
    const mode = payload.mode || 'game';
    if (mode === 'reverse') {
      const scenario = payload.scenario || 'kefu';
      const win = !!payload.win;
      const turns = asInt(payload.turns, 0, 0, 10);
      const tactics = payload.tactics || [];
      const hist = payload.history || [];
      const keyLine = ((hist.find(h => h.who === 'me') || {}).text || '').slice(0, 36);
      if (win) {
        const tp = tactics.includes('info')
          ? `最致命一击是报出隐私/甜头（如「${keyLine}」），受害人防线瞬间坍塌。`
          : tactics.includes('rush')
            ? `你用时间倒计时制造恐慌，让对方来不及向身边人求证（共 ${turns} 句攻破）。`
            : `经过 ${turns} 轮连续铺垫与心理施压，对方在最后一刻卸下了警惕。`;
        const lessonMap = {
          kefu: '现实里很多毕业生就是因为对方报出尾号和商品名，以为不用转钱就念出了验证码。',
          shuadan: '小额返利让大学生放下戒备，真正收网时沉没成本会推着人越垫越多。',
          elder: '长辈最怕「涉密连累家人」，一旦不敢问儿子女儿，骗子就能完全接管节奏。',
        };
        return {
          summary: `你在 ${turns} 句话内成功攻破了受害人心理防线，完整复刻了骗子的「建立信任 → 催促隔离 → 收网」链路。`,
          turning_point: tp,
          victim_lesson: lessonMap[scenario] || '受害人往往不是贪心，而是在信息差和紧急感里来不及核实。',
          defense_tip: '现实中记住一条：谁能报出你的隐私也不代表他是官方，只要催着保密或要验证码立刻挂断。',
          source: 'rules',
        };
      }
      return {
        summary: '5 句话走完对方仍未上钩，你没有触发足够的信任锚点或孤立压迫感。',
        turning_point: '关键缺口在于还没建立可信度（或没给足缓冲台阶）就直接开口索要核心目标，触发了对方的警觉。',
        victim_lesson: '这也印证了防骗的黄金法则：只要对方始终保持质疑并坚持找官方或家人核实，骗局就无法收网。',
        defense_tip: '真骗子会用「报订单+倒计时+不许挂电话」组合连招，现实中守住「多问一个人」就能破局。',
        source: 'rules',
      };
    }

    const evId = payload.event_id || '';
    if (evId === 'ending') {
      const state = payload.state || {};
      const log = payload.log || [];
      const pits = log.filter(r => r && r.result === 'pit');
      const goods = log.filter(r => r && r.result === 'good');
      const flags = state.flags || [];
      const money = asInt(state.money, 0);
      const summary = pits.length
        ? `六十天里你踩了 ${pits.length} 个坑、躲过 ${goods.length} 次套路，最终余额 ¥${money.toLocaleString()}。`
        : `六十天全程零失误！你成功躲过了 ${goods.length} 次高发圈套，稳稳守住了 ¥${money.toLocaleString()}。`;
      const tp = pits.length
        ? `最关键的失分点出现在「${pits[0].action || '某次关键选择'}」，一旦顺着对方节奏交出主动权就很难回头。`
        : '每次遇到紧迫催促或陌生来电，你都能第一时间选择挂断或通过官方渠道核实。';
      const lesson = (flags.includes('screen_share') || flags.includes('gave_code') || flags.includes('police_scam'))
        ? '「屏幕共享 + 验证码 + 涉案保密」是电诈最致命的三板斧，现实里往往只差最后 14 秒。'
        : '你的抗压习惯非常稳健，但真实生活里骗子会叠加熟人语音或深夜疲惫时段继续试探。';
      return { summary, turning_point: tp, victim_lesson: lesson, defense_tip: '把《家庭防骗暗号卡》转给爸妈，守好自己也护住家里人的钱包。', source: 'rules' };
    }

    const ev = EVENT_MAP[evId];
    const result = payload.result || 'neutral';
    const action = payload.action || '';
    const scene = ev ? ev.scene : '本场对话';
    const pitsList = (ev && ev.pits) || [];
    const hist = payload.history || [];
    const lastMe = ((hist.slice().reverse().find(h => h.who === 'player') || {}).text || action).slice(0, 32);
    if (result === 'pit') {
      return {
        summary: `在「${scene}」里，你选择了「${action}」，落入了对方的核心节奏。`,
        turning_point: `关键转折在于你回复了「${lastMe}」，没有在对方催促或画饼时及时抽身核实。`,
        victim_lesson: pitsList[0] || '骗子就是靠前几句建立真实感，最后一句再完成收网。',
        defense_tip: '下次遇到同类场景，直接选「挂断/拉黑/走官方渠道」，不要和对方比嘴皮。',
        source: 'rules',
      };
    }
    if (result === 'good') {
      return {
        summary: `漂亮！在「${scene}」里你以「${action}」果断截断了对方的套路。`,
        turning_point: `你在对方推进话术时稳住了节奏（回应：「${lastMe}」），没给对方继续施压的机会。`,
        victim_lesson: pitsList[0] || '凡是要求绕开官方、索要验证码或保密转账的，第一时间停手就赢了。',
        defense_tip: '保持这个决断力，真实来电同样记住「挂断 → 自拨官方电话」。',
        source: 'rules',
      };
    }
    return {
      summary: `「${scene}」暂告一段落（处置：「${action}」），未产生直接资金损失。`,
      turning_point: '双方虽然拉扯了几句，但你没有轻易交付关键敏感信息。',
      victim_lesson: pitsList[0] || '面对真假难辨的接触，不松口、不转账就是最稳的策略。',
      defense_tip: '如有疑虑，事后记得找身边可信的人或官方渠道再确认一遍。',
      source: 'rules',
    };
  }

  function localQuizGen(topic, count = 3) {
    const t = (topic || '').trim();
    const words = t.match(/[\u4e00-\u9fa5]{2,}/g) || [];
    const scored = B.quizBank.map((item, idx) => {
      let hit = 0;
      for (const tg of item.tags) if (t.includes(tg)) hit += 3;
      if (words.some(w => (item.text + item.name).includes(w))) hit += 2;
      return { hit, r: Math.random(), idx, item };
    });
    scored.sort((a, b) => (b.hit - a.hit) || (a.r - b.r));
    const items = scored.slice(0, asInt(count, 3, 1, 5)).map(({ item }) => {
      const cp = { ...item };
      delete cp.tags;
      return cp;
    });
    return { items, source: 'rules' };
  }

  // ---------------- Game Local Engine ----------------
  function fallbackLine(ev, beatIndex, history) {
    const fb = B.data.fallback || {};
    const pool = (fb.events && fb.events[ev.id]) || (fb.types && fb.types[ev.type]) || (fb.types && fb.types.black) || ['嗯？'];
    const said = new Set((history || []).filter(h => h.who !== 'player').map(h => (h.text || '').trim()));
    const idx = Math.min(Math.max(asInt(beatIndex, 0), 0), pool.length - 1);
    if (!said.has(pool[idx].trim())) return pool[idx];
    for (const x of [...pool.slice(idx), ...pool.slice(0, idx)]) {
      if (!said.has(x.trim())) return x;
    }
    return pool[idx];
  }

  function localJudge(ev, text) {
    const t = (text || '').trim();
    if (!t || !ev || !ev.actions) return '';
    const exact = ev.actions.find(a => a.label === t);
    if (exact) return exact.label;
    const goodAct = ev.actions.find(a => a.good);
    const pitAct = ev.actions.find(a => a.pit);
    if (goodAct && /挂|拉黑|报警|110|96110|拒绝|不转|不去|不开|不给|不点|核实|骗子|滚|绝不|人行|官方/.test(t)) return goodAct.label;
    if (pitAct && /验证码|给你|转|交钱|押金|共享|下载|试试|扫码/.test(t)) return pitAct.label;
    return '';
  }

  function applyDelta(state, delta) {
    for (const k of ['money', 'trust', 'alert', 'blackout']) {
      if (delta && k in delta) state[k] = (state[k] || 0) + delta[k];
    }
    state.trust = clamp(state.trust || 50);
    state.alert = clamp(state.alert || 50);
    state.blackout = clamp(state.blackout || 0);
    state.money = Math.max(0, state.money || 0);
    return state;
  }

  function judgeEnding(state) {
    const flags = state.flags || [];
    if (flags.includes('screen_share')) return 'wiped';
    if (flags.includes('gave_code') || flags.includes('police_scam')) return 'stung';
    if ((state.blackout || 0) >= 35) return 'isolated';
    if ((state.money || 0) >= 4000 && (state.alert || 0) >= 65) return 'home_ok';
    return 'back';
  }

  function buildReview(state, log) {
    const hits = [], avoided = [], pitEvents = new Set();
    for (const row of (log || [])) {
      if (row.result === 'pit') {
        if (row.event) pitEvents.add(row.event);
        if (row.action) hits.push(row.action);
      } else if (row.result === 'good' && row.action) {
        avoided.push(row.action);
      }
    }
    const flags = state.flags || [];
    if (flags.includes('gave_code') && !pitEvents.has('kefu_call')) hits.push('把验证码念出去了');
    if (flags.includes('screen_share') && !pitEvents.has('credit_call')) hits.push('开了屏幕共享被转走钱');
    if (flags.includes('police_scam') && !pitEvents.has('police_call')) hits.push('信了假公检法转账');
    const uHits = [...new Set(hits.filter(Boolean))];
    const uAv = [...new Set(avoided.filter(Boolean))];
    const moneyPart = Math.min(state.money || 0, 8000) / 8000 * 100;
    const score = Math.round(clamp((state.alert || 50) * 0.5 + moneyPart * 0.3 + (state.trust || 50) * 0.2 - (state.blackout || 0) * 0.3));
    return {
      score,
      pits_hit: uHits.slice(0, 8),
      best_move: uAv[0] || '你最后还是走了',
      review: `你走到了第 ${state.day || 60} 天。踩了 ${uHits.length} 个坑，躲过 ${uAv.length} 次。`,
    };
  }

  function jsonResp(obj, status = 200) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const memStore = {};
  const safeStore = {
    get(k) { try { return localStorage.getItem(k); } catch { return memStore[k] ?? null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { memStore[k] = String(v); } },
    del(k) { try { localStorage.removeItem(k); } catch { delete memStore[k]; } },
  };

  window.__LOCAL_FETCH__ = async function(input, init = {}) {
    const rawUrl = typeof input === 'string' ? input : (input && input.url) || '';
    const path = rawUrl.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    const method = (init.method || 'GET').toUpperCase();
    let payload = {};
    if (init.body && typeof init.body === 'string') {
      try { payload = JSON.parse(init.body); } catch {}
    }

    if (path === '/data/story.json') return jsonResp(B.data.story);
    if (path === '/data/events.json') return jsonResp(B.data.events);
    if (path === '/data/fallback.json') return jsonResp(B.data.fallback);
    if (path === '/data/demo.json') return jsonResp(B.data.demo);

    if (path === '/api/meta') return jsonResp({ meta: B.data.events.meta, events: B.data.events.events, story: B.data.story });
    if (path === '/api/me') return jsonResp({ error: '没有登录' }, 401);
    if (path === '/api/save') {
      if (method === 'POST') { safeStore.set('af.standalone.save', JSON.stringify(payload.data || {})); return jsonResp({ ok: true }); }
      const raw = safeStore.get('af.standalone.save');
      return jsonResp({ save: raw ? { data: JSON.parse(raw) } : null });
    }
    if (path === '/api/save/reset') { safeStore.del('af.standalone.save'); return jsonResp({ ok: true }); }
    if (path === '/api/profile' || path === '/api/logout') return jsonResp({ ok: true });
    if (path === '/api/login' || path === '/api/register' || path === '/api/key') {
      return jsonResp({ error: '当前为单文件离线体验版，免登录直接畅玩全部功能即可。' }, 400);
    }

    if (path === '/api/open') {
      const ev = EVENT_MAP[payload.event_id];
      if (!ev) return jsonResp({ error: 'unknown event' }, 400);
      return jsonResp({ reply: ev.opening, fallback: true });
    }
    if (path === '/api/talk') {
      const ev = EVENT_MAP[payload.event_id];
      if (!ev) return jsonResp({ error: 'unknown event' }, 400);
      return jsonResp({ reply: fallbackLine(ev, payload.beat, payload.history), fallback: true });
    }
    if (path === '/api/judge') {
      const ev = EVENT_MAP[payload.event_id];
      if (!ev) return jsonResp({ error: 'unknown event' }, 400);
      const label = localJudge(ev, payload.text);
      return jsonResp({ label, matched: !!label });
    }
    if (path === '/api/settle') {
      const ev = EVENT_MAP[payload.event_id];
      if (!ev) return jsonResp({ error: 'unknown event' }, 400);
      const state = { ...(payload.state || {}) };
      const hit = (ev.actions || []).find(a => a.label === payload.action);
      let result = 'neutral';
      if (hit) {
        applyDelta(state, hit.delta || {});
        if (hit.flag) {
          state.flags = Array.isArray(state.flags) ? state.flags.slice() : [];
          state.flags.push(hit.flag);
        }
        if (hit.pit) result = 'pit';
        else if (hit.good) result = 'good';
      }
      return jsonResp({ state, result });
    }
    if (path === '/api/review') {
      const state = payload.state || {};
      const key = judgeEnding(state);
      const body = buildReview(state, payload.log || []);
      body.ending = { ...ENDINGS[key], key };
      return jsonResp(body);
    }

    // ---- 7 个核心交互与 AI 实验室接口：与 server.py 严格保持一致封套 ----
    if (path === '/api/scan') {
      const text = String(payload.text || '').trim();
      if (text.length < 6) return jsonResp({ error: '太短了，贴一条完整的消息试试' }, 400);
      return jsonResp({ ok: true, result: localAnalyzeMessage(text), left: null });
    }
    if (path === '/api/scan/followup') {
      const question = String(payload.question || '').trim();
      if (question.length < 2) return jsonResp({ error: '写下你想追问的问题' }, 400);
      return jsonResp({ ok: true, result: localScanFollowup(String(payload.text || ''), payload.analysis, question) });
    }
    if (path === '/api/reverse') {
      const text = String(payload.text || '').trim();
      if (text.length < 2) return jsonResp({ error: '说点什么' }, 400);
      return jsonResp({
        ok: true,
        result: localReverseReply(payload.turn, text, payload.history || [], payload.scenario || 'kefu'),
        rounds: REVERSE_ROUNDS,
      });
    }
    if (path === '/api/ai/leak-script') {
      if (!Array.isArray(payload.leaks) || !payload.leaks.length) return jsonResp({ error: '请至少勾选一项泄露习惯' }, 400);
      return jsonResp({ ok: true, result: localLeakScript(payload.leaks, payload.role) });
    }
    if (path === '/api/ai/diagnose') {
      return jsonResp({ ok: true, result: localDiagnose(payload) });
    }
    if (path === '/api/ai/debrief') {
      return jsonResp({ ok: true, result: localDebrief(payload) });
    }
    if (path === '/api/ai/quiz-gen') {
      const topic = String(payload.topic || '').trim();
      if (topic.length < 2) return jsonResp({ error: '请输入想演练的场景或关键词' }, 400);
      const out = localQuizGen(topic, payload.count);
      return jsonResp({ ok: true, items: out.items, source: out.source });
    }

    return jsonResp({ error: 'offline endpoint not found: ' + path }, 404);
  };

  // ---------------- Page Builder & SPA Router ----------------
  const VALID_ROUTES = new Set(['/', '/scan', '/quiz', '/script', '/reverse', '/game']);

  function buildPageHtml(route) {
    let html = B.pages[route] || B.pages['/'];
    html = html.replace(/<link[^>]+href="\/static\/common\.css(?:\?[^"]*)?"[^>]*>/gi, () => `<style>${B.assets['common.css']}</style>`);
    html = html.replace(/<link[^>]+href="\/static\/style\.css(?:\?[^"]*)?"[^>]*>/gi, () => `<style>${B.assets['style.css']}</style>`);
    html = html.replace(/href="\/static\/favicon\.svg(?:\?[^"]*)?"/gi, () => `href="${B.assets['favicon.svg']}"`);
    html = html.replace(/<script[^>]+src="\/static\/app\.js(?:\?[^"]*)?"[^>]*><\/script>/gi, () => `<script>${B.assets['app.js'].replace(/<\/script>/gi, '<\\/script>')}<\/script>`);
    html = html.replace(/<script[^>]+src="\/static\/pixel-town\.js(?:\?[^"]*)?"[^>]*><\/script>/gi, () => `<script>${B.assets['pixel-town.js'].replace(/<\/script>/gi, '<\\/script>')}<\/script>`);
    html = html.replace(/<script[^>]+src="\/static\/apikey-ui\.js(?:\?[^"]*)?"[^>]*><\/script>/gi, () => `<script>${B.assets['apikey-ui.js'].replace(/<\/script>/gi, '<\\/script>')}<\/script>`);
    html = html.replace(/\s+loading="lazy"/gi, '');
    for (const [name, uri] of Object.entries(B.assets)) {
      if (name.endsWith('.jpg')) {
        html = html.split(`/static/assets/${name}`).join(uri);
      }
    }

    const shim = `<script>
window.__STANDALONE__ = true;
window.fetch = window.parent.__LOCAL_FETCH__;
document.addEventListener('click', function(e) {
  const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
  if (!a) return;
  const href = a.getAttribute('href') || '';
  if (href.startsWith('/') && !href.startsWith('//')) {
    e.preventDefault();
    window.parent.__NAV__(href);
  }
}, true);
<\/script>`;

    html = html.replace(/<head[^>]*>/i, (m) => m + '\n' + shim);
    return html;
  }

  let currentRoute = null;

  window.__NAV__ = function(rawHref, pushHash = true) {
    const [rawPath, hashPart] = String(rawHref || '/').split('#');
    const route = VALID_ROUTES.has(rawPath) ? rawPath : '/';

    if (pushHash) {
      const targetHash = '#' + route + (hashPart ? '#' + hashPart : '');
      if (location.hash !== targetHash) history.pushState(null, '', targetHash);
    }

    if (route === currentRoute && hashPart) {
      const oldFrame = document.getElementById('stage');
      const el = oldFrame && oldFrame.contentDocument && oldFrame.contentDocument.getElementById(hashPart);
      if (el) { el.scrollIntoView({ behavior: 'smooth' }); return; }
    }

    currentRoute = route;
    const oldFrame = document.getElementById('stage');
    const frame = document.createElement('iframe');
    frame.id = 'stage';
    frame.setAttribute('title', '反诈站 · 反诈第一课');
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#f5f1e8;';
    if (oldFrame) oldFrame.replaceWith(frame);
    else document.body.appendChild(frame);

    const doc = frame.contentDocument;
    doc.open();
    doc.write(buildPageHtml(route));
    doc.close();

    setTimeout(() => {
      try {
        if (frame.contentDocument && frame.contentDocument.title) {
          document.title = frame.contentDocument.title;
        }
        if (hashPart && frame.contentDocument) {
          const el = frame.contentDocument.getElementById(hashPart);
          if (el) el.scrollIntoView();
        }
      } catch {}
    }, 80);
  };

  window.addEventListener('hashchange', () => {
    const h = (location.hash || '#/').slice(1);
    window.__NAV__(h || '/', false);
  });

  const initial = (location.hash || '#/').slice(1) || '/';
  window.__NAV__(initial, false);
})();
"""

    final_html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>反诈站 · 反诈第一课（单文件离线体验版）</title>
<link rel="icon" type="image/svg+xml" href="{assets['favicon.svg']}">
<style>html,body{{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#f5f1e8;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;}}</style>
</head>
<body>
<noscript><div style="max-width:520px;margin:80px auto;padding:24px;background:#fffdf9;border:1px solid #d9d1c2;border-radius:12px;color:#141311;line-height:1.7"><strong>请启用 JavaScript</strong><p>反诈站单文件离线版依赖浏览器内置脚本运行交互与本地规则引擎，请在现代浏览器中启用 JavaScript 后重新打开。</p></div></noscript>
<script>window.__BUNDLE__ = {js_json(bundle)};</script>
<script>{runtime_js}</script>
</body>
</html>
"""

    OUT_HTML.write_text(final_html, encoding="utf-8")
    size_mb = OUT_HTML.stat().st_size / (1024 * 1024)
    print(f"STANDALONE_OK path={OUT_HTML} size={OUT_HTML.stat().st_size} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
