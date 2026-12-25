/* 反诈站 · AI 小镇启发 传统 16-bit 像素风反诈社区（纯原生 Canvas 2D，零依赖）
   采用 320×216 整数像素画布 + 逐像素点阵精灵（Sprite Matrix）+ 16×16 Tilemap 瓦片地面 + 坡顶瓦片建筑 + 手机双向联动。
*/
(function () {
  const LW = 320;
  const LH = 216;
  const SCALE = 2; // 2x 锐利整数倍放大 -> 640×432

  // ---------------- 经典 16-bit 逐像素点阵精灵绘制器 ----------------
  function drawSprite(c, rows, pal, x, y, flipX) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const w = rows[0].length;
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < w; i++) {
        const ch = row[i];
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (!col) continue;
        c.fillStyle = col;
        const px = flipX ? rx + (w - 1 - i) : rx + i;
        c.fillRect(px, ry + j, 1, 1);
      }
    }
  }

  // 16×20 经典 RPG 像素小人（2 帧步态 + 圆润头型 + 轮廓描边 + 高光阴影）
  const CHAR_F0 = [
    '....oooooooo....',
    '...oHHHHHHHHo...',
    '..oHHhhhhhhHHo..',
    '..oHhhhhhhhhHo..',
    '..oHSSSSSSSSHo..',
    '..oSSoSSSSoSSo..',
    '..oSSSSSSSSSSo..',
    '...oSSssssSSo...',
    '....oooooooo....',
    '...oCCCCCCCCo...',
    '..oSCccccccCSo..',
    '..oSCccWWccCSo..',
    '..oSSccccccSSo..',
    '...oCccccccCo...',
    '...oPPPPPPPPo...',
    '...oPPpooppPo...',
    '...oPPo..oPPo...',
    '...oBBo..oBBo...',
    '....oo....oo....',
  ];
  const CHAR_F1 = [
    '....oooooooo....',
    '...oHHHHHHHHo...',
    '..oHHhhhhhhHHo..',
    '..oHhhhhhhhhHo..',
    '..oHSSSSSSSSHo..',
    '..oSSoSSSSoSSo..',
    '..oSSSSSSSSSSo..',
    '...oSSssssSSo...',
    '....oooooooo....',
    '..oCCCCCCCCCCo..',
    '.oSSCccccccCSSo.',
    '..o.oCccWWccCo..',
    '....oCccccccCo..',
    '...oPPPPPPPPo...',
    '..oPPpo..oppPo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
  ];

  // 带警帽/鸭舌帽的 16×20 像素精灵
  const HAT_F0 = [
    '....oooooooo....',
    '...oTTTTTTTTTo..',
    '..oTTttttttTTo..',
    '.oTTTTTTTTTTTT..',
    '..oHSSSSSSSSHo..',
    '..oSSoSSSSoSSo..',
    '..oSSSSSSSSSSo..',
    '...oSSssssSSo...',
    '....oooooooo....',
    '...oCCCCCCCCo...',
    '..oSCccccccCSo..',
    '..oSCccWWccCSo..',
    '..oSSccccccSSo..',
    '...oCccccccCo...',
    '...oPPPPPPPPo...',
    '...oPPpooppPo...',
    '...oPPo..oPPo...',
    '...oBBo..oBBo...',
    '....oo....oo....',
  ];
  const HAT_F1 = [
    '....oooooooo....',
    '...oTTTTTTTTTo..',
    '..oTTttttttTTo..',
    '.oTTTTTTTTTTTT..',
    '..oHSSSSSSSSHo..',
    '..oSSoSSSSoSSo..',
    '..oSSSSSSSSSSo..',
    '...oSSssssSSo...',
    '....oooooooo....',
    '..oCCCCCCCCCCo..',
    '.oSSCccccccCSSo.',
    '..o.oCccWWccCo..',
    '....oCccccccCo..',
    '...oPPPPPPPPo...',
    '..oPPpo..oppPo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
  ];

  // 16×20 传统星露谷/GBA 像素树（三层簇状树叶 + 高光 + 阴影 + 树干）
  const TREE_SPRITE = [
    '.....oooooo.....',
    '...ooLLLLLLoo...',
    '..oLLllllllLLo..',
    '.oLLllMMMMllLLo.',
    '.oLllMMMMMMllLo.',
    'oLLlMMllllMMlLLo',
    'oLllMMMMMMMMllLo',
    'oLMMMDMMMMDMMMLo',
    'oDMMDDDDDDDDMMDo',
    '.oDDDDDDDDDDDDo.',
    '..oDDddddddDDo..',
    '...ooDDDDDDoo...',
    '.....oTTTTTo....',
    '.....oTtttTo....',
    '.....oTtddTo....',
    '.....oTtttTo....',
    '....ooTtttToo...',
    '....oTTTTTTTo...',
    '.....ooooooo....',
  ];
  const TREE_PAL = {
    o: '#1f3322', L: '#7ec468', l: '#62ad53', M: '#458f43',
    D: '#2d6934', d: '#23522b', T: '#5c3c24', t: '#825736',
  };

  // 12×9 像素灌木丛
  const BUSH_SPRITE = [
    '...oooooo...',
    '.ooLLllLLoo.',
    'oLLlMMMMlLLo',
    'oLllMMMMllLo',
    'oDMMDDDDMMDo',
    'oDDddDDddDDo',
    '.ooDDDDDDoo.',
    '...oooooo...',
  ];

  // 12×8 像素木长椅
  const BENCH_SPRITE = [
    'oooooooooooo',
    'oLLLLLLLLLLo',
    'oMMMMMMMMMMo',
    'oooooooooooo',
    'oDDDDDDDDDDo',
    '.oDo....oDo.',
    '.ooo....ooo.',
  ];
  const BENCH_PAL = { o: '#362316', L: '#c98e55', M: '#a66d3b', D: '#784b26' };

  // ---------------- 5 座可互动建筑（绑定 60 天剧情与手机联动） ----------------
  const BUILDINGS = [
    {
      id: 'home', name: '出租屋',
      x: 16, y: 12, w: 74, h: 52,
      roofHi: '#c9684b', roofMid: '#a84f37', roofSh: '#733020',
      wall: '#f5ebd6', wallLn: '#e2d3b5', trim: '#7a5233', door: '#6b4226',
      spot: { x: 53, y: 72 }, chimney: true,
      desc: '你的温馨出租屋。深夜独自刷手机时，往往是骗子最爱打来的时段。',
      actions: [
        { label: '查看手机备忘录', kind: 'pri', run: () => {
          bridge('openApp', 'notes');
          say('出租屋', '已经在右侧手机打开了「备忘录」，可以核对最近记下的提醒和防骗清单。');
        }},
        { label: '整理心态 · 稳住警觉', kind: 'sec', run: () => {
          bridge('receiveSms', '日常提醒', '【心态自检】遇事别急，给自己留 30 秒冷静核实，骗子最怕你不慌。', 2);
          addFloat(state.player.x, state.player.y - 18, '冷静 +2 警觉', '#0b6e4f');
          addBurst(state.player.x, state.player.y - 8, '#0b6e4f', 12);
          say('出租屋', '深呼吸一口气！右侧手机已收到一条冷静提醒，警觉值 +2。');
        }},
      ],
    },
    {
      id: 'express', name: '快递驿站',
      x: 122, y: 10, w: 76, h: 54,
      roofHi: '#e38a3b', roofMid: '#c46a23', roofSh: '#874210',
      wall: '#f7eedb', wallLn: '#e3d3b6', trim: '#824d23', door: '#6e4522',
      spot: { x: 160, y: 72 }, awning: ['#d94e3b', '#fffdf5'],
      desc: '小区快递驿站。任何“快递丢件理赔”都在官方购物 App 内完成，绝不会要验证码！',
      actions: [
        { label: '核实快递单号（发短信到手机）', kind: 'pri', run: () => {
          bridge('receiveSms', '官方物流', '【物流核实】您的快递状态正常，官方理赔无需跳出 App，更不会索要 6 位短信验证码！', 3);
          addFloat(state.player.x, state.player.y - 18, '已核实 +3 警觉', '#0b6e4f');
          addBurst(state.player.x, state.player.y - 8, '#0b6e4f', 14);
          say('快递驿站', '驿站小哥查了单号，一切正常！已同步发送官方核实短信到你右侧手机。');
        }},
        { label: '演练：假客服退款', kind: 'warn', run: () => { closeDialog(); bridge('triggerEvent', 'kefu_call'); }},
        { label: '演练：二手钓鱼外链', kind: 'sec', run: () => { closeDialog(); bridge('triggerEvent', 'secondhand'); }},
      ],
    },
    {
      id: 'police', name: '反诈警务站',
      x: 228, y: 12, w: 76, h: 52,
      roofHi: '#4571a8', roofMid: '#2d5385', roofSh: '#1a3559',
      wall: '#f0f5fa', wallLn: '#d5e0ec', trim: '#254269', door: '#1e3554',
      spot: { x: 266, y: 72 }, siren: true,
      desc: '社区反诈警务站（96110）。拿不准是不是骗局？进站或打 96110 一秒核实！',
      actions: [
        { label: '向 96110 核实当前情况', kind: 'pri', run: () => {
          const st = bridge('getState') || {};
          const tipMap = {
            kefu_call: '【96110 预警】当前「客服退款」索要验证码属于典型冒充客服诈骗，立刻挂断！',
            shuadan: '【96110 预警】「刷单返利」前几单小额返利都是诱饵，切勿垫资做组合单！',
            credit_call: '【96110 预警】征信无法由陌生客服注销，绝对不要开启「屏幕共享」！',
            police_call: '【96110 预警】公安机关绝无所谓「安全账户」，也不会要求你保密转账！',
            secondhand: '【96110 预警】二手交易跳出官方平台点陌生链接，99% 是钓鱼盗刷！',
            pig_butcher: '【96110 预警】网恋奔现前带你投资/理财/找漏洞的，属于典型杀猪盘！',
          };
          const sms = tipMap[st.eventId] || '【96110 核实】记住「十个凡是」：凡是要验证码、屏幕共享、转安全账户的，全是诈骗！';
          bridge('receiveSms', '96110 反诈中心', sms, 5);
          state.policeFlash = 260;
          addFloat(state.player.x, state.player.y - 18, '96110 护盾 +5', '#0b6e4f');
          addBurst(state.player.x, state.player.y - 8, '#2979ff', 16);
          say('反诈警务站', '值班民警已为你核实完毕，并向你的右侧手机发送了 96110 权威预警短信！');
        }},
        { label: '演练：冒充刑侦来电', kind: 'warn', run: () => { closeDialog(); bridge('triggerEvent', 'police_call'); }},
      ],
    },
    {
      id: 'cafe', name: '兼职咖啡角',
      x: 16, y: 142, w: 78, h: 52,
      roofHi: '#249971', roofMid: '#137554', roofSh: '#0a4c36',
      wall: '#f7efe0', wallLn: '#e2d5bc', trim: '#5c4129', door: '#523823',
      spot: { x: 55, y: 134 }, awning: ['#137554', '#fffdf5'],
      desc: '年轻人常来找兼职和社交的咖啡角，也是「刷单返利」和「交友理财」高发区。',
      actions: [
        { label: '演练：刷单返利群', kind: 'warn', run: () => { closeDialog(); bridge('triggerEvent', 'shuadan'); }},
        { label: '演练：交友杀猪盘', kind: 'warn', run: () => { closeDialog(); bridge('triggerEvent', 'pig_butcher'); }},
        { label: '打开手机微信', kind: 'sec', run: () => {
          bridge('openApp', 'wechat');
          say('兼职咖啡角', '已在右侧手机打开微信列表，注意分辨陌生兼职群里的“托儿”截图！');
        }},
      ],
    },
    {
      id: 'bank', name: '社区银行',
      x: 224, y: 142, w: 80, h: 52,
      roofHi: '#c4983f', roofMid: '#9c7528', roofSh: '#6b4e16',
      wall: '#f4ecd9', wallLn: '#ded1b6', trim: '#594a34', door: '#364440',
      spot: { x: 264, y: 134 }, pillars: true,
      desc: '社区银行与 ATM。转账前多看一眼余额流水，绝不轻信“注销征信”或“资金核查”。',
      actions: [
        { label: '打开手机钱包查账', kind: 'pri', run: () => {
          bridge('openApp', 'wallet');
          say('社区银行', '已在右侧手机打开「钱包」，可以随时核对真实余额与每一笔账单明细。');
        }},
        { label: '核实征信真伪（发短信）', kind: 'sec', run: () => {
          bridge('receiveSms', '社区银行', '【银行提醒】个人征信由央行统一管理，任何自称客服帮你消除征信记录的都是诈骗！', 3);
          addFloat(state.player.x, state.player.y - 18, '征信核实 +3', '#0b6e4f');
          say('社区银行', '银行大堂经理确认：征信不能私人注销！已发官方防骗短信到你手机。');
        }},
        { label: '演练：征信屏幕共享', kind: 'warn', run: () => { closeDialog(); bridge('triggerEvent', 'credit_call'); }},
      ],
    },
  ];

  const EVENT_SPOT = {
    mom_call:     { b: 'home',    label: '出租屋 · 刚落地新城市，给家里报平安' },
    job_ad:       { b: 'cafe',    label: '兼职咖啡角 · 招聘群陌生人发来高薪邀约' },
    normal_hr:    { b: 'cafe',    label: '兼职咖啡角 · 收到正规小公司面试通知' },
    kefu_call:    { b: 'express', label: '快递驿站外 · 接到自称平台客服来电' },
    shuadan:      { b: 'cafe',    label: '兼职咖啡角 · 被拉进刷单返利群' },
    roommate_ask: { b: 'home',    label: '出租屋客厅 · 合租室友阿哲聊起近况' },
    credit_call:  { b: 'bank',    label: '社区银行旁 · 收到征信异常恐吓电话' },
    mom_money:    { b: 'home',    label: '出租屋 · 晚上八点收到妈妈关于钱的来电' },
    police_call:  { b: 'police',  label: '十字路口 · 遭遇冒充刑侦来电' },
    secondhand:   { b: 'express', label: '快递驿站旁 · 二手买家发来钓鱼外链' },
    pig_butcher:  { b: 'cafe',    label: '社区广场 · 陌生网友深夜嘘寒问暖' },
    mom_home:     { b: 'home',    label: '出租屋 · 腊月将至，妈妈来电问回家' },
  };

  // 全 12 个任务 100% 深度双向联动：每个任务都有专属金色 [!] 像素地标指引与手机解锁回应！
  const EVENT_VERIFY = {
    mom_call: {
      targets: ['home', 'mom'],
      placeLabel: '出租屋 / 妈妈',
      kind: 'life',
      killer: '妈，我刚安顿进出租屋了，附近有警务站和快递驿站，放心吧！',
      smsSender: '安顿确认',
      sms: '【已安顿报平安】熟悉了社区周边环境！已解锁右侧手机「小镇互动回应」按钮。',
    },
    job_ad: {
      targets: ['police', 'cop'],
      placeLabel: '反诈警务站 / 社区民警',
      kind: 'scam',
      killer: '刚在警务站核实过，零门槛高薪、先交押金或帮刷流水就是招工诈骗，我不去了！',
      smsSender: '96110 招工预警',
      sms: '【实证已同步】高薪零门槛且要求先交费/走账的招工均为诈骗！已解锁手机反杀按钮。',
    },
    normal_hr: {
      targets: ['cafe', 'cop'],
      placeLabel: '兼职咖啡角 / 社区民警',
      kind: 'life',
      killer: '我核实过贵司是正规企业、不收押金和培训费，明天按时来面试！',
      smsSender: '求职核实',
      sms: '【企业核实通过】正规招聘绝不收取报名费/培训贷！已解锁右侧手机互动回应按钮。',
    },
    kefu_call: {
      targets: ['express', 'courier'],
      placeLabel: '快递驿站 / 驿站小哥',
      kind: 'scam',
      killer: '我刚在快递驿站当面查了单号，包裹好好的根本没丢件，你是假客服！',
      smsSender: '官方物流核实',
      sms: '【实证已同步】包裹状态正常，未丢失！已解锁右侧手机「实地核实反杀」按钮。',
    },
    shuadan: {
      targets: ['police', 'cop'],
      placeLabel: '反诈警务站 / 社区民警',
      kind: 'scam',
      killer: '刚在反诈警务站核实过，先返小利再让垫资就是刷单诈骗，我不做了！',
      smsSender: '96110 实证',
      sms: '【实证已同步】刷单返利均为诈骗！已解锁右侧手机「实地核实反杀」按钮。',
    },
    roommate_ask: {
      targets: ['bank', 'home'],
      placeLabel: '社区银行 / 出租屋',
      kind: 'life',
      killer: '刚去银行核对完余额账单，心里踏实着呢，陌生垫资和来电我绝不碰！',
      smsSender: '账单核对',
      sms: '【收支清晰】定期核对银行流水能第一时间发现异常！已解锁右侧手机互动回应按钮。',
    },
    credit_call: {
      targets: ['bank', 'police'],
      placeLabel: '社区银行 / 反诈警务站',
      kind: 'scam',
      killer: '我刚在社区银行当面问了经理，征信根本不能私人注销，更不会开屏幕共享！',
      smsSender: '社区银行实证',
      sms: '【实证已同步】征信无异常且不可私人消除！已解锁右侧手机「实地核实反杀」按钮。',
    },
    mom_money: {
      targets: ['mom', 'bank'],
      placeLabel: '妈妈 / 社区银行',
      kind: 'life',
      killer: '妈，当面对上咱家暗号确认是你本人了！我刚查完钱包，这就放心安排！',
      smsSender: '亲情暗号核实',
      sms: '【暗号核实通过】遇亲友谈钱先回拨旧号对暗号，防 AI 换脸拟声！已解锁手机回应按钮。',
    },
    police_call: {
      targets: ['police', 'cop'],
      placeLabel: '反诈警务站 / 社区民警',
      kind: 'scam',
      killer: '我人就在反诈警务站门口，真民警说公安绝无安全账户，别演了！',
      smsSender: '96110 实证',
      sms: '【实证已同步】并无此涉案通告，公检法无安全账户！已解锁右侧手机「实地核实反杀」按钮。',
    },
    secondhand: {
      targets: ['express', 'cop'],
      placeLabel: '快递驿站 / 社区民警',
      kind: 'scam',
      killer: '刚在驿站和民警那核实过，脱离官方平台点陌生外链就是钓鱼盗刷！',
      smsSender: '反诈站实证',
      sms: '【实证已同步】陌生二手链接系钓鱼站点！已解锁右侧手机「实地核实反杀」按钮。',
    },
    pig_butcher: {
      targets: ['mom', 'police'],
      placeLabel: '妈妈 / 反诈警务站',
      kind: 'scam',
      killer: '刚跟家里人和警务站核实过，网恋带你投资理财就是杀猪盘，拉黑了！',
      smsSender: '亲情+反诈实证',
      sms: '【实证已同步】家人与民警联合提醒：切勿向网友投资！已解锁右侧手机「实地核实反杀」按钮。',
    },
    mom_home: {
      targets: ['home', 'mom'],
      placeLabel: '出租屋 / 妈妈',
      kind: 'life',
      killer: '妈，这六十天平平安安一分钱没被骗！行李在出租屋收拾好了，这就回家！',
      smsSender: '平安归途',
      sms: '【六十天圆满守卫】带着满满反诈经验平安回家！已解锁右侧手机温馨回应按钮。',
    },
  };

  const TREES = [
    { x: 96, y: 14 }, { x: 204, y: 14 },
    { x: 98, y: 158 }, { x: 202, y: 158 },
    { x: 112, y: 184 }, { x: 188, y: 184 },
  ];
  const BUSHES = [
    { x: 4, y: 52 }, { x: 100, y: 54 }, { x: 206, y: 54 }, { x: 306, y: 52 },
    { x: 4, y: 182 }, { x: 306, y: 182 },
  ];
  const BENCHES = [
    { x: 122, y: 98 }, { x: 186, y: 98 },
  ];
  const LAMPS = [
    { x: 108, y: 74 }, { x: 212, y: 74 },
    { x: 108, y: 134 }, { x: 212, y: 134 },
  ];

  // 预生成确定性的像素草地装饰点与鹅卵石坐标（避免闪烁）
  const GRASS_TUFTS = [];
  for (let i = 0; i < 65; i++) {
    const gx = (i * 53 + 17) % (LW - 12) + 6;
    const gy = (i * 37 + 11) % (LH - 12) + 6;
    const kind = i % 5 === 0 ? 'flowerY' : i % 7 === 0 ? 'flowerR' : i % 9 === 0 ? 'flowerW' : 'tuft';
    GRASS_TUFTS.push({ x: gx, y: gy, kind });
  }
  const COBBLES = [];
  for (let i = 0; i < 95; i++) {
    COBBLES.push({
      x: (i * 41 + 9) % (LW - 10) + 4,
      y: 79 + ((i * 23) % 48),
      w: 4 + (i % 4),
      h: 2 + (i % 2),
      shade: i % 3,
    });
  }

  const state = {
    canvas: null, ctx: null, buf: null, bctx: null,
    running: false, tick: 0,
    day: 1, time: '06:40', money: 8000, alert: 50,
    sceneTitle: '像素社区 · 自由探索',
    subLog: '点击建筑或居民可直接互动，WASD / 方向键移动，按 E 键交互',
    shake: 0, policeFlash: 0, activeEventId: '', activeEventType: '', activeScene: '',
    replyStage: '', beat: 0, verified: false, callRinging: false, scammerFlee: 0,
    hoverTarget: null, nearbyTarget: null, dialogOpen: false,
    smoke: [],
    player: {
      x: 54, y: 86, tx: 54, ty: 86, speed: 1.05, walk: 0, flip: false,
      hat: false,
      pal: { o: '#1f1a16', H: '#30251d', h: '#4a3a2e', S: '#f7d3b2', s: '#dca982', C: '#19946b', c: '#0d6e4e', W: '#fffdf5', P: '#36465c', p: '#253142', B: '#4a3122' },
      bubble: '点击建筑或小人试试互动！', bubbleT: 220, bubbleKind: 'normal',
    },
    npcs: [
      {
        id: 'mom', name: '妈妈', x: 78, y: 94, tx: 94, ty: 94, homeX: 68, homeY: 92, range: 30, speed: 0.3, walk: 0, wait: 90, flip: false, hat: false,
        pal: { o: '#261b16', H: '#4a3228', h: '#6b493b', S: '#f7d5b5', s: '#dca982', C: '#e07a5f', c: '#bd5940', W: '#fff5e6', P: '#59423d', p: '#3d2c28', B: '#4a2e25' },
        lines: ['记得按时吃饭', '遇急事转钱先对暗号', '陌生电话别乱接'],
        bubble: '', bubbleT: 0,
        interact() {
          openDialog('妈妈（社区居民）', '“出门在外凡事多留个心眼！要是有人视频找你借钱，先挂断打咱家旧号码对暗号。”', [
            { label: '发一条微信给妈妈报平安', kind: 'pri', run: () => {
              bridge('receiveWechat', 'mom', '收到啦！记住咱家暗号，遇到急事转钱先给妈回电话，别自己硬扛。');
              addFloat(state.player.x, state.player.y - 18, '亲情守护 +3', '#0b6e4f');
              addBurst(state.player.x, state.player.y - 8, '#e07a5f', 12);
              say('妈妈', '妈妈在右侧手机微信里回你消息了，点开看看吧！');
            }},
            { label: '打开手机微信', kind: 'sec', run: () => { bridge('openApp', 'wechat'); closeDialog(); }},
          ]);
        },
      },
      {
        id: 'cop', name: '社区民警', x: 254, y: 94, tx: 226, ty: 94, homeX: 244, homeY: 94, range: 44, speed: 0.34, walk: 0, wait: 60, flip: true, hat: true,
        pal: { o: '#161b24', T: '#274c7d', t: '#4472ad', H: '#22262e', S: '#f6d2b0', s: '#d9a77e', C: '#35629c', c: '#234573', W: '#ffd966', P: '#1f2e45', p: '#141e2e', B: '#1e1e22' },
        lines: ['公检法无安全账户', '96110 来电记得接', '不点陌生短链接'],
        bubble: '社区反诈巡逻中', bubbleT: 180,
        interact() {
          const st = bridge('getState') || {};
          const advice = st.eventId
            ? '“我看你手机里正在处理「' + (st.scene || '陌生事件') + '」？记住：不给验证码、不开屏幕共享、不转陌生账户！”'
            : '“今天社区很太平！但骗子专挑你最忙或最困的 30 秒下手，有拿不准的随时来警务站问我。”';
          openDialog('社区民警（反诈巡逻）', advice, [
            { label: '推送 96110 防骗锦囊到手机', kind: 'pri', run: () => {
              bridge('receiveSms', '96110 反诈中心', '【社区民警锦囊】任何要求「保密、别告诉家人、开屏幕共享、转安全账户」的电话，直接挂断！', 4);
              state.policeFlash = 220;
              addFloat(state.player.x, state.player.y - 18, '民警锦囊 +4', '#0b6e4f');
              say('社区民警', '已把防骗锦囊发到你右侧手机短信里，警觉值 +4！');
            }},
            { label: '去演练：冒充刑侦骗局', kind: 'warn', run: () => { closeDialog(); bridge('triggerEvent', 'police_call'); }},
          ]);
        },
      },
      {
        id: 'courier', name: '驿站小哥', x: 160, y: 86, tx: 178, ty: 86, homeX: 160, homeY: 88, range: 32, speed: 0.32, walk: 0, wait: 110, flip: false, hat: true,
        pal: { o: '#261a12', T: '#d97b29', t: '#f09b4a', H: '#30231a', S: '#f6d1ae', s: '#d9a47c', C: '#eb8d36', c: '#c46a1d', W: '#fffdf5', P: '#47423c', p: '#302c28', B: '#3b2b20' },
        lines: ['官方退款不用验证码', '快递面单记得涂掉'],
        bubble: '', bubbleT: 0,
        interact() {
          openDialog('驿站小哥', '“最近冒充快递丢件双倍赔付的电话特别多！真丢件我们都在购物软件里原路退，绝不加微信要验证码。”', [
            { label: '发一条官方物流核实短信', kind: 'pri', run: () => {
              bridge('receiveSms', '官方物流', '【驿站核实】您的包裹均在正常派送中，请勿轻信陌生 400 客服的“理赔验证码”要求。', 3);
              addFloat(state.player.x, state.player.y - 18, '单号核实 +3', '#0b6e4f');
              say('驿站小哥', '查过了，没丢件！核实短信已经发到你的右侧手机了。');
            }},
            { label: '演练：假客服退款', kind: 'warn', run: () => { closeDialog(); bridge('triggerEvent', 'kefu_call'); }},
          ]);
        },
      },
      {
        id: 'scammer', name: '可疑来电', x: 158, y: 126, tx: 142, ty: 126, homeX: 160, homeY: 126, range: 46, speed: 0.34, walk: 0, wait: 80, flip: true, hat: true,
        pal: { o: '#141018', T: '#3d2a3d', t: '#593d59', H: '#1c1621', S: '#e8c4a6', s: '#c79b79', C: '#4d3247', c: '#331f2f', W: '#d92b2b', P: '#241e29', p: '#16121a', B: '#141016' },
        lines: ['盯紧目标 30 秒…', '制造紧迫感…'],
        bubble: '', bubbleT: 0,
        interact() {
          openDialog('可疑来电（诈骗话术源头）', '“嘿，别挂啊！今晚 12 点前不处理理赔就要失效了……敢不敢在手机里跟我过两招？”', [
            { label: '正面迎战：假客服来电', kind: 'warn', run: () => { closeDialog(); bridge('triggerEvent', 'kefu_call'); }},
            { label: '当面拆穿并拉黑', kind: 'pri', run: () => {
              addFloat(state.player.x, state.player.y - 18, '当面识破 +3', '#0b6e4f');
              addBurst(state.player.x, state.player.y - 8, '#0b6e4f', 16);
              bridge('receiveSms', '反诈站提示', '【干得漂亮】面对制造紧迫感的陌生人，不听、不信、不转账就是最强反制！', 3);
              say('反诈站提示', '你当面拆穿了他的话术套路！警觉值 +3。');
            }},
          ]);
        },
      },
    ],
    keys: {}, floats: [], particles: [],
  };

  function bridge(fn, ...args) {
    try {
      if (window.PhoneBridge && typeof window.PhoneBridge[fn] === 'function') {
        return window.PhoneBridge[fn](...args);
      }
    } catch (e) {}
    return null;
  }

  function openDialog(title, text, actions) {
    const box = document.getElementById('ptDialog');
    const tEl = document.getElementById('ptDlgTitle');
    const bEl = document.getElementById('ptDlgText');
    const aEl = document.getElementById('ptDlgActs');
    if (!box || !tEl || !bEl || !aEl) return;
    tEl.textContent = title;
    bEl.textContent = text;
    aEl.innerHTML = '';
    (actions || []).forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pt-act ' + (act.kind || 'sec');
      btn.textContent = act.label;
      btn.onclick = () => act.run && act.run();
      aEl.appendChild(btn);
    });
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'pt-act close';
    closeBtn.textContent = '关闭';
    closeBtn.onclick = closeDialog;
    aEl.appendChild(closeBtn);
    box.classList.add('on');
    state.dialogOpen = true;
  }

  function say(title, text) {
    const tEl = document.getElementById('ptDlgTitle');
    const bEl = document.getElementById('ptDlgText');
    if (tEl) tEl.textContent = title;
    if (bEl) bEl.textContent = text;
    state.subLog = '【' + title + '】' + text;
    updateHudDom();
  }

  function closeDialog() {
    const box = document.getElementById('ptDialog');
    if (box) box.classList.remove('on');
    state.dialogOpen = false;
  }

  function parseHour(t) {
    const m = String(t || '12:00').match(/(\d{1,2}):(\d{2})/);
    return m ? (parseInt(m[1], 10) + parseInt(m[2], 10) / 60) : 12;
  }
  function timePhase(t) {
    const h = parseHour(t);
    if (h < 8.5) return 'dawn';
    if (h < 17.5) return 'day';
    if (h < 20.5) return 'dusk';
    return 'night';
  }

  function clampPlayer(x, y) {
    let nx = Math.max(12, Math.min(LW - 12, x));
    let ny = Math.max(68, Math.min(LH - 12, y));
    for (const b of BUILDINGS) {
      if (nx > b.x - 5 && nx < b.x + b.w + 5 && ny > b.y - 3 && ny < b.y + b.h + 4) {
        if (b.y > 100) ny = Math.min(ny, b.y - 5);
        else ny = Math.max(ny, b.y + b.h + 5);
      }
    }
    return { x: nx, y: ny };
  }

  function movePlayerToBuilding(bid) {
    const b = BUILDINGS.find((x) => x.id === bid);
    if (!b) return;
    state.player.tx = b.spot.x;
    state.player.ty = b.spot.y;
  }

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color: color || '#0b6e4f', life: 95 });
  }
  function addBurst(x, y, color, count) {
    for (let i = 0; i < (count || 14); i++) {
      const a = (Math.PI * 2 * i) / (count || 14) + Math.random() * 0.3;
      const sp = 0.4 + Math.random() * 1.1;
      state.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.3,
        color, size: 1 + (i % 2), life: 36 + Math.floor(Math.random() * 20),
      });
    }
  }
  function setPlayerBubble(text, kind, dur) {
    state.player.bubble = text;
    state.player.bubbleKind = kind || 'normal';
    state.player.bubbleT = dur || 220;
  }
  function updateHudDom() {
    const dEl = document.getElementById('ptDay');
    const mEl = document.getElementById('ptMoney');
    const aEl = document.getElementById('ptAlert');
    const sEl = document.getElementById('ptScene');
    const lEl = document.getElementById('ptLog');
    if (dEl) dEl.textContent = '第 ' + state.day + ' 天 · ' + state.time;
    if (mEl) mEl.textContent = '¥' + Number(state.money || 0).toLocaleString('zh-CN');
    if (aEl) aEl.textContent = '警觉 ' + Number(state.alert || 0);
    if (sEl) sEl.textContent = state.sceneTitle;
    if (lEl) lEl.textContent = state.subLog;
    const mBox = document.getElementById('ptMission');
    if (mBox) {
      const v = EVENT_VERIFY[state.activeEventId];
      const inScam = v && (state.replyStage === 'act' || state.callRinging);
      if (inScam && !state.verified) {
        mBox.className = 'town-mission';
        mBox.textContent = v.kind === 'life'
          ? ('✨ 联动指引：当前日程「' + (state.activeScene || '社区日常') + '」→ 点左图金色 [!] 【' + v.placeLabel + '】互动，解锁手机专属回应！')
          : ('⚡ 联动破局：手机正遭遇「' + (state.activeScene || '高发骗局') + '」→ 快点左图金色 [!] 【' + v.placeLabel + '】实地核实，解锁手机反杀选项！');
      } else if (inScam && state.verified) {
        mBox.className = 'town-mission ready';
        mBox.textContent = v.kind === 'life'
          ? '✅ 小镇互动完成！快点击右侧手机里的绿色【✨ 小镇现场回应】按钮推进剧情！'
          : '✅ 已拿到实地证据！快点击右侧手机里的绿色【🛡️ 小镇实证反杀】按钮，一击拆穿骗子！';
      } else if (state.replyStage === 'settle') {
        mBox.className = 'town-mission ready';
        mBox.textContent = '★ 本场已结算！可点右侧手机「继续」，或点左图【出租屋】直接开启下一天。';
      } else {
        mBox.className = 'town-mission idle';
        mBox.textContent = '💡 双向联动：右侧手机触发骗局时，左图对应地标会亮起金色 [!]，去实地核实即可解锁手机反杀选项！';
      }
    }
  }

  function findNearbyInteractive() {
    const p = state.player;
    let best = null, bestD = 24;
    for (const n of state.npcs) {
      const d = Math.hypot(p.x - n.x, p.y - n.y);
      if (d < bestD) { bestD = d; best = { kind: 'npc', obj: n, label: '与 ' + n.name + ' 对话' }; }
    }
    for (const b of BUILDINGS) {
      const d = Math.hypot(p.x - b.spot.x, p.y - b.spot.y);
      if (d < bestD) { bestD = d; best = { kind: 'building', obj: b, label: '进入 ' + b.name }; }
    }
    return best;
  }

  function buildDynamicActions(targetId, targetName, baseActions) {
    const acts = [];
    const v = EVENT_VERIFY[state.activeEventId];
    if (v && (state.replyStage === 'act' || state.callRinging) && !state.verified && v.targets.includes(targetId)) {
      acts.push({
        label: v.kind === 'life' ? '✨ 完成现场互动并同步到手机' : '🛡️ 实地核实并解锁手机反杀证据',
        kind: 'pri',
        run: () => {
          state.verified = true;
          state.policeFlash = v.kind === 'life' ? 80 : 220;
          bridge('receiveSms', v.smsSender, v.sms, v.kind === 'life' ? 2 : 3);
          bridge('unlockEvidence', state.activeEventId, v.killer, targetName, v.kind);
          addFloat(state.player.x, state.player.y - 18, v.kind === 'life' ? '解锁专属回应 ✨' : '解锁反杀证据 !', '#0b6e4f');
          addBurst(state.player.x, state.player.y - 8, '#f5a524', 18);
          say(targetName + ' · 互动完成', v.kind === 'life'
            ? '已同步现场状态到右侧手机！现在点右侧手机里的绿色【✨ 小镇现场回应】按钮即可回应并推进剧情！'
            : '已拿到确凿证据并同步到右侧手机！现在点右侧手机里的绿色【🛡️ 小镇实证反杀】按钮即可一击拆穿骗子！');
          updateHudDom();
        },
      });
    }
    if (targetId === 'home' && state.replyStage === 'settle') {
      acts.push({
        label: '★ 休息并开启下一天剧情',
        kind: 'pri',
        run: () => {
          closeDialog();
          bridge('advanceDay');
        },
      });
    }
    return acts.concat(baseActions || []);
  }

  function triggerInteraction(target) {
    if (!target) return;
    if (target.kind === 'npc') {
      const n = target.obj;
      const v = EVENT_VERIFY[state.activeEventId];
      if (v && (state.replyStage === 'act' || state.callRinging) && !state.verified && v.targets.includes(n.id)) {
        openDialog(n.name + '（关键核实人）', '“听说你手机里正碰到「' + (state.activeScene || '可疑骗局') + '」？我帮你当面核实清楚，马上把证据同步到你手机里！”', buildDynamicActions(n.id, n.name, []));
        return;
      }
      n.interact();
    } else if (target.kind === 'building') {
      const b = target.obj;
      openDialog(b.name, b.desc, buildDynamicActions(b.id, b.name, b.actions));
    }
  }

  let pendingInteract = null;

  function update() {
    state.tick++;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 0.5);
    if (state.policeFlash > 0) state.policeFlash--;

    // 出租屋烟囱像素炊烟
    if (state.tick % 24 === 0) {
      state.smoke.push({ x: 76, y: 10, life: 44 });
    }
    for (let i = state.smoke.length - 1; i >= 0; i--) {
      state.smoke[i].y -= 0.16;
      state.smoke[i].x += Math.sin(state.tick * 0.08 + i) * 0.08;
      state.smoke[i].life--;
      if (state.smoke[i].life <= 0) state.smoke.splice(i, 1);
    }

    const p = state.player;
    let dx = 0, dy = 0;
    if (state.keys.ArrowUp || state.keys.KeyW) dy -= 1;
    if (state.keys.ArrowDown || state.keys.KeyS) dy += 1;
    if (state.keys.ArrowLeft || state.keys.KeyA) dx -= 1;
    if (state.keys.ArrowRight || state.keys.KeyD) dx += 1;

    if (dx || dy) {
      pendingInteract = null;
      if (dx < 0) p.flip = true; else if (dx > 0) p.flip = false;
      const len = Math.hypot(dx, dy) || 1;
      const next = clampPlayer(p.x + (dx / len) * p.speed, p.y + (dy / len) * p.speed);
      p.x = next.x; p.y = next.y; p.tx = p.x; p.ty = p.y;
      p.walk += 0.24;
    } else {
      const dist = Math.hypot(p.tx - p.x, p.ty - p.y);
      if (dist > 1.5) {
        if (p.tx < p.x - 0.5) p.flip = true; else if (p.tx > p.x + 0.5) p.flip = false;
        const next = clampPlayer(p.x + ((p.tx - p.x) / dist) * p.speed, p.y + ((p.ty - p.y) / dist) * p.speed);
        p.x = next.x; p.y = next.y;
        p.walk += 0.22;
      } else {
        p.walk = 0;
        if (pendingInteract) {
          const tgt = pendingInteract;
          pendingInteract = null;
          triggerInteraction(tgt);
        }
      }
    }
    if (p.bubbleT > 0) p.bubbleT--;
    state.nearbyTarget = findNearbyInteractive();

    for (const n of state.npcs) {
      if (n.bubbleT > 0) n.bubbleT--;
      if (n.id === 'scammer' && state.scammerFlee > 0) {
        state.scammerFlee--;
        n.flip = true;
        n.x = Math.max(12, n.x - 1.25);
        n.walk += 0.35;
        continue;
      }
      if (n.id === 'scammer' && (state.callRinging || (state.replyStage === 'act' && state.beat >= 1 && EVENT_VERIFY[state.activeEventId]))) {
        const ang = Math.atan2(p.y - n.y, p.x - n.x);
        const d = Math.hypot(p.x - n.x, p.y - n.y);
        n.flip = p.x < n.x;
        if (d > 24) { n.x += Math.cos(ang) * 0.52; n.y += Math.sin(ang) * 0.52; n.walk += 0.2; }
        if (state.tick % 130 === 0) { n.bubble = n.lines[Math.floor(Math.random() * n.lines.length)]; n.bubbleT = 100; }
        continue;
      }
      const d = Math.hypot(n.tx - n.x, n.ty - n.y);
      if (d > 1.2) {
        n.flip = n.tx < n.x;
        n.x += ((n.tx - n.x) / d) * n.speed;
        n.y += ((n.ty - n.y) / d) * n.speed;
        n.walk += 0.14;
      } else {
        n.walk = 0;
        n.wait--;
        if (n.wait <= 0) {
          n.tx = Math.max(20, Math.min(LW - 20, n.homeX + (Math.random() * 2 - 1) * n.range));
          n.ty = Math.max(76, Math.min(134, n.homeY + (Math.random() * 2 - 1) * 16));
          n.wait = 90 + Math.floor(Math.random() * 140);
          if (Math.random() < 0.35 && n.id !== 'scammer') {
            n.bubble = n.lines[Math.floor(Math.random() * n.lines.length)];
            n.bubbleT = 135;
          }
        }
      }
    }

    for (let i = state.floats.length - 1; i >= 0; i--) {
      state.floats[i].y -= 0.24;
      state.floats[i].life--;
      if (state.floats[i].life <= 0) state.floats.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.02; pt.life--;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  function px(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawRoofHouse(c, b, isNight, hl) {
    const x = b.x, y = b.y, w = b.w, h = b.h;
    const roofH = 18;
    const wallY = y + roofH;
    const wallH = h - roofH;

    // 地面像素投影
    px(c, x + 2, y + h, w + 1, 3, 'rgba(20,24,18,0.28)');

    // 墙体与水平木板/砖缝质感
    px(c, x, wallY, w, wallH, b.wall);
    for (let wy = wallY + 5; wy < y + h - 4; wy += 6) {
      px(c, x + 1, wy, w - 2, 1, b.wallLn);
    }
    // 墙脚深色石基
    px(c, x, y + h - 5, w, 5, '#b8ae99');
    px(c, x, y + h - 5, w, 1, '#7d7463');
    for (let sx = x + 4; sx < x + w - 2; sx += 8) px(c, sx, y + h - 4, 1, 4, '#8f8572');
    // 墙体左右柱梁 + 屋檐深阴影
    px(c, x, wallY, 3, wallH, b.trim);
    px(c, x + w - 3, wallY, 3, wallH, b.trim);
    px(c, x + 3, wallY, w - 6, 2, 'rgba(30,22,16,0.28)');
    // 墙体外描边
    px(c, x - 1, wallY, 1, wallH, '#261d16');
    px(c, x + w, wallY, 1, wallH, '#261d16');
    px(c, x - 1, y + h, w + 2, 1, '#261d16');

    // 传统像素梯形坡屋顶（逐行阶梯收窄 + 交错鱼鳞瓦片）
    for (let ry = 0; ry < roofH; ry++) {
      const inset = Math.max(0, Math.floor((roofH - 1 - ry) / 3) - 1);
      const rx = x - 3 + inset;
      const rw = w + 6 - inset * 2;
      px(c, rx, y + ry, rw, 1, ry < 3 ? b.roofHi : ry > roofH - 3 ? b.roofSh : b.roofMid);
      px(c, rx - 1, y + ry, 1, 1, '#261d16');
      px(c, rx + rw, y + ry, 1, 1, '#261d16');
      // 交错瓦片像素纹
      if (ry >= 3 && ry < roofH - 2 && ry % 3 === 0) {
        const off = (ry % 6 === 0) ? 0 : 3;
        for (let tx = rx + 2 + off; tx < rx + rw - 3; tx += 6) {
          px(c, tx, y + ry, 4, 1, b.roofHi);
          px(c, tx, y + ry + 1, 4, 1, b.roofSh);
        }
      }
    }
    px(c, x - 3 + 4, y - 1, w + 6 - 8, 1, '#261d16');
    px(c, x - 3, y + roofH, w + 6, 1, '#261d16');

    // 烟囱（出租屋）
    if (b.chimney) {
      px(c, x + w - 16, y - 2, 8, 11, '#7a4536');
      px(c, x + w - 17, y - 3, 10, 2, '#542c20');
      px(c, x + w - 16, y - 2, 1, 10, '#261d16');
      px(c, x + w - 9, y - 2, 1, 10, '#261d16');
    }

    // 警灯（反诈警务站）
    if (b.siren) {
      const flash = state.policeFlash > 0 || state.callRinging;
      const alt = Math.floor(state.tick / 8) % 2 === 0;
      px(c, x + w / 2 - 8, y - 4, 16, 4, '#261d16');
      px(c, x + w / 2 - 7, y - 3, 6, 2, flash && alt ? '#ff3b30' : '#8f2525');
      px(c, x + w / 2 + 1, y - 3, 6, 2, flash && !alt ? '#3b8cff' : '#1f3f70');
    }

    // 条纹遮阳雨棚（驿站 / 咖啡角）
    if (b.awning) {
      for (let ax = x + 3; ax < x + w - 4; ax += 4) {
        const col = (((ax - x) / 4) % 2 === 0) ? b.awning[0] : b.awning[1];
        px(c, ax, wallY + 1, 4, 5, col);
        px(c, ax, wallY + 6, 4, 1, 'rgba(30,22,16,0.28)');
      }
    }

    // 古典立柱（银行）
    if (b.pillars) {
      [x + 6, x + w - 10].forEach((px0) => {
        px(c, px0, wallY + 2, 4, wallH - 7, '#fffdf5');
        px(c, px0 + 3, wallY + 2, 1, wallH - 7, '#c7baa0');
      });
    }

    // 木门 + 门廊石阶
    const dx = Math.round(x + w / 2 - 7);
    px(c, dx - 1, y + h - 20, 16, 20, '#261d16');
    px(c, dx, y + h - 19, 14, 19, b.door);
    px(c, dx + 2, y + h - 17, 10, 6, 'rgba(255,255,255,0.1)');
    px(c, dx + 10, y + h - 9, 2, 2, '#f5d26b');
    px(c, dx - 2, y + h, 18, 3, '#cfc3ab');
    px(c, dx - 2, y + h + 2, 18, 1, '#7d7463');

    // 精致像素窗 + 窗台小花盆
    const wc = isNight ? '#ffd975' : '#85b9c9';
    const wHi = isNight ? '#fff5c4' : '#c7e9f2';
    [x + 7, x + w - 21].forEach((wx) => {
      const wy = wallY + (b.awning ? 9 : 7);
      px(c, wx - 1, wy - 1, 16, 13, '#3b281c');
      px(c, wx, wy, 14, 11, wc);
      px(c, wx + 1, wy + 1, 4, 3, wHi);
      px(c, wx + 6, wy, 2, 11, '#5c3c27');
      px(c, wx, wy + 5, 14, 1, '#5c3c27');
      // 窗台小花盒
      px(c, wx - 1, wy + 11, 16, 3, '#8c4c32');
      px(c, wx + 2, wy + 9, 3, 2, '#4ea34b');
      px(c, wx + 6, wy + 9, 3, 2, '#4ea34b');
      px(c, wx + 10, wy + 9, 3, 2, '#4ea34b');
      px(c, wx + 3, wy + 9, 1, 1, '#f26b7a');
      px(c, wx + 10, wy + 9, 1, 1, '#f7d154');
    });

    // 驿站包裹 / 银行 ATM
    if (b.id === 'express') {
      px(c, x + 5, y + h - 9, 9, 9, '#261d16');
      px(c, x + 6, y + h - 8, 7, 7, '#d49553');
      px(c, x + 6, y + h - 5, 7, 1, '#9c662e');
    } else if (b.id === 'bank') {
      px(c, x + 11, y + h - 14, 10, 12, '#1f2926');
      px(c, x + 12, y + h - 13, 8, 10, '#0b6e4f');
      px(c, x + 13, y + h - 12, 6, 4, '#8ff7d1');
    }

    // 门口像素互动光垫
    const pulse = Math.floor(state.tick / 16) % 2 === 0;
    if (hl) {
      px(c, b.spot.x - 8, b.spot.y - 2, 16, 5, pulse ? '#24b383' : '#0b6e4f');
      px(c, b.spot.x - 7, b.spot.y - 1, 14, 3, '#fffdf5');
    } else {
      px(c, b.spot.x - 4, b.spot.y, 8, 2, 'rgba(11,110,79,0.28)');
    }
  }

  function render() {
    const ctx = state.ctx, bctx = state.bctx;
    if (!ctx || !bctx) return;
    const phase = timePhase(state.time);
    const isNight = phase === 'night' || phase === 'dusk';

    // 1. 鲜活传统 16-bit 像素草坪 + 碎草簇与野花
    const grassBase = phase === 'night' ? '#4c754d' : phase === 'dusk' ? '#6d9152' : '#78b058';
    const grassPatch = phase === 'night' ? '#426944' : phase === 'dusk' ? '#618248' : '#6ba34d';
    px(bctx, 0, 0, LW, LH, grassBase);
    for (let gx = 0; gx < LW; gx += 16) {
      for (let gy = 0; gy < LH; gy += 16) {
        if (((gx + gy) / 16) % 2 === 0) px(bctx, gx + 2, gy + 2, 10, 8, grassPatch);
      }
    }
    for (const gt of GRASS_TUFTS) {
      if (gt.kind === 'tuft') {
        px(bctx, gt.x, gt.y, 1, 2, '#4d823b');
        px(bctx, gt.x + 2, gt.y + 1, 1, 1, '#98cc6e');
      } else {
        const fc = gt.kind === 'flowerY' ? '#fae06b' : gt.kind === 'flowerR' ? '#eb6c79' : '#fffdf5';
        px(bctx, gt.x, gt.y, 2, 2, fc);
        px(bctx, gt.x, gt.y + 2, 1, 1, '#3f7332');
      }
    }

    // 2. 传统 RPG 鹅卵石与泥土镶边十字道路
    px(bctx, 0, 74, LW, 60, '#a68c65');     // 泥土路肩
    px(bctx, 0, 76, LW, 56, '#dfd2b5');     // 主石板路面
    px(bctx, 128, 62, 64, 154, '#a68c65');
    px(bctx, 130, 62, 60, 154, '#dfd2b5');
    // 鹅卵石纹理点缀
    for (const cb of COBBLES) {
      const col = cb.shade === 0 ? '#cfc0a1' : cb.shade === 1 ? '#ebe0c7' : '#bfa986';
      px(bctx, cb.x, cb.y, cb.w, cb.h, col);
    }

    // 3. 中心像素喷泉广场（砖砌花坛 + 动态水花）
    px(bctx, 137, 83, 46, 42, '#8c7d66');
    px(bctx, 138, 84, 44, 40, '#cfc2a7');
    px(bctx, 149, 93, 22, 18, '#544f47');
    px(bctx, 150, 94, 20, 16, '#8f887d');
    px(bctx, 152, 96, 16, 12, '#3d99bd');
    px(bctx, 153, 97, 14, 9, '#5bbbe0');
    const wf = Math.floor(state.tick / 9) % 3;
    px(bctx, 159, 98 - wf, 2, 5 + wf, '#e3f9ff');
    px(bctx, 156, 100 + (wf === 1 ? 1 : 0), 2, 1, '#ffffff');
    px(bctx, 162, 101 + (wf === 2 ? 1 : 0), 2, 1, '#ffffff');

    // 4. 像素长椅 & 灌木
    for (const bn of BENCHES) drawSprite(bctx, BENCH_SPRITE, BENCH_PAL, bn.x, bn.y, false);
    for (const bs of BUSHES) drawSprite(bctx, BUSH_SPRITE, TREE_PAL, bs.x, bs.y, false);

    // 5. 5 座传统坡顶像素房屋
    for (const b of BUILDINGS) {
      const hl = (state.hoverTarget && state.hoverTarget.obj === b) ||
                 (state.nearbyTarget && state.nearbyTarget.obj === b);
      drawRoofHouse(bctx, b, isNight, hl);
    }

    // 烟囱像素炊烟
    for (const sm of state.smoke) {
      bctx.globalAlpha = Math.max(0, sm.life / 44) * 0.7;
      px(bctx, sm.x, sm.y, 3, 2, '#fffdf5');
    }
    bctx.globalAlpha = 1;

    // 6. 像素树
    for (const t of TREES) drawSprite(bctx, TREE_SPRITE, TREE_PAL, t.x, t.y, false);

    // 7. 像素角色（16×20 点阵精灵 + 脚底阴影 + 按 y 排序）
    const actors = state.npcs.map((n) => ({ c: n, isPlayer: false }))
      .concat([{ c: state.player, isPlayer: true }])
      .sort((a, b) => a.c.y - b.c.y);

    for (const a of actors) {
      const ch = a.c;
      const moving = ch.walk > 0 && (Math.floor(ch.walk) % 2 === 1);
      const rows = ch.hat ? (moving ? HAT_F1 : HAT_F0) : (moving ? CHAR_F1 : CHAR_F0);
      const sx = Math.round(ch.x - 8);
      const sy = Math.round(ch.y - 18);
      // 脚底椭圆像素影
      px(bctx, ch.x - 5, ch.y - 1, 10, 3, 'rgba(20,24,18,0.32)');
      const hl = !a.isPlayer && (
        (state.hoverTarget && state.hoverTarget.obj === ch) ||
        (state.nearbyTarget && state.nearbyTarget.obj === ch)
      );
      if (hl) px(bctx, ch.x - 7, ch.y - 2, 14, 4, 'rgba(255,253,245,0.6)');
      drawSprite(bctx, rows, ch.pal, sx, sy, ch.flip);

      if (a.isPlayer) {
        const col = state.callRinging ? '#e63946' : '#0b6e4f';
        const ay = sy - 4 + (Math.floor(state.tick / 14) % 2);
        px(bctx, ch.x - 3, ay - 2, 6, 1, '#fffdf5');
        px(bctx, ch.x - 2, ay - 1, 4, 1, col);
        px(bctx, ch.x - 1, ay, 2, 1, col);
      }
    }

    // 8. 复古像素路灯
    for (const lp of LAMPS) {
      px(bctx, lp.x - 1, lp.y - 14, 2, 14, '#2f2b26');
      px(bctx, lp.x - 2, lp.y - 16, 4, 3, '#261d16');
      px(bctx, lp.x - 1, lp.y - 15, 2, 2, isNight ? '#ffe37a' : '#e6dfd0');
      if (isNight) px(bctx, lp.x - 6, lp.y - 18, 12, 10, 'rgba(255,220,110,0.24)');
    }

    // 9. 像素粒子
    for (const pt of state.particles) {
      bctx.globalAlpha = Math.max(0, pt.life / 45);
      px(bctx, pt.x, pt.y, pt.size, pt.size, pt.color);
    }
    bctx.globalAlpha = 1;

    // 10. 昼夜色调
    if (phase === 'night') px(bctx, 0, 0, LW, LH, 'rgba(15,24,48,0.32)');
    else if (phase === 'dusk') px(bctx, 0, 0, LW, LH, 'rgba(190,98,38,0.14)');
    else if (phase === 'dawn') px(bctx, 0, 0, LW, LH, 'rgba(255,228,175,0.08)');

    // 11. 2x 锐利贴到主画布
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 2, (Math.random() - 0.5) * state.shake * 2);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, LW * SCALE, LH * SCALE);
    ctx.drawImage(state.buf, 0, 0, LW, LH, 0, 0, LW * SCALE, LH * SCALE);

    // 12. 像素风门牌、名字、联动线索 [!] 与 RPG 气泡
    const activeV = EVENT_VERIFY[state.activeEventId];
    const needVerify = activeV && (state.replyStage === 'act' || state.callRinging) && !state.verified;
    if (needVerify) {
      // 画一条从主角指向第一个核实地标的动态金色像素虚线
      const firstId = activeV.targets[0];
      const tb = BUILDINGS.find((x) => x.id === firstId);
      const tn = state.npcs.find((x) => x.id === firstId);
      const gx = tb ? tb.spot.x * SCALE : tn ? tn.x * SCALE : 0;
      const gy = tb ? tb.spot.y * SCALE : tn ? tn.y * SCALE : 0;
      if (gx && gy) {
        ctx.save();
        ctx.strokeStyle = '#d9822b';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -(state.tick * 0.5);
        ctx.beginPath();
        ctx.moveTo(state.player.x * SCALE, state.player.y * SCALE);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",monospace';
    ctx.textAlign = 'center';
    for (const b of BUILDINGS) {
      const bx = (b.x + b.w / 2) * SCALE;
      const by = (b.y + 3) * SCALE;
      const hl = (state.hoverTarget && state.hoverTarget.obj === b) ||
                 (state.nearbyTarget && state.nearbyTarget.obj === b);
      ctx.fillStyle = hl ? '#0b6e4f' : '#fffdf5';
      ctx.fillRect(bx - 36, by, 72, 17);
      ctx.strokeStyle = '#261d16';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx - 36, by, 72, 17);
      ctx.fillStyle = hl ? '#fffdf5' : '#141311';
      ctx.fillText(b.name, bx, by + 12.5);

      // 金色 [!] 核实线索徽标 或 蓝色 [★ 下一天]
      const bounce = Math.round(Math.sin(state.tick * 0.14) * 3);
      if (needVerify && activeV.targets.includes(b.id)) {
        drawQuestMarker(ctx, bx + 44, by + 2 + bounce, '!', '#f5a524', '#261d16');
      } else if (state.replyStage === 'settle' && b.id === 'home') {
        drawQuestMarker(ctx, bx + 44, by + 2 + bounce, '★', '#0b6e4f', '#fffdf5');
      }
    }

    for (const n of state.npcs) {
      const nx = n.x * SCALE, ny = n.y * SCALE;
      ctx.font = 'bold 10.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillStyle = '#fffdf5';
      ctx.fillText(n.name, nx + 1, ny + 15);
      ctx.fillStyle = '#261d16';
      ctx.fillText(n.name, nx, ny + 14);
      if (needVerify && activeV.targets.includes(n.id)) {
        const bounce = Math.round(Math.sin(state.tick * 0.14) * 3);
        drawQuestMarker(ctx, nx, ny - 54 + bounce, '!', '#f5a524', '#261d16');
      }
      if (n.bubble && n.bubbleT > 0) drawPixelBubble(ctx, nx, ny - 48, n.bubble, n.id === 'scammer' ? 'pit' : 'normal');
    }

    const px2 = state.player.x * SCALE, py2 = state.player.y * SCALE;
    if (state.callRinging) {
      const rr = 14 + (state.tick % 22);
      ctx.strokeStyle = '#d92b2b';
      ctx.lineWidth = 2;
      ctx.strokeRect(px2 - rr, py2 - 18 - rr, rr * 2, rr * 2);
    }
    if (state.player.bubble && state.player.bubbleT > 0) {
      drawPixelBubble(ctx, px2, py2 - 52, state.player.bubble, state.player.bubbleKind);
    }

    const tipTgt = state.hoverTarget || state.nearbyTarget;
    if (tipTgt && !state.dialogOpen) {
      const tx = (tipTgt.kind === 'npc' ? tipTgt.obj.x : tipTgt.obj.spot.x) * SCALE;
      const ty = (tipTgt.kind === 'npc' ? tipTgt.obj.y - 26 : tipTgt.obj.spot.y - 16) * SCALE;
      drawPixelBubble(ctx, tx, ty, '[E / 点击] ' + tipTgt.label, 'good');
    }

    for (const f of state.floats) {
      ctx.globalAlpha = Math.min(1, f.life / 28);
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fffdf5';
      ctx.fillText(f.text, f.x * SCALE + 1, f.y * SCALE + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x * SCALE, f.y * SCALE);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawQuestMarker(ctx, cx, cy, sym, bg, fg) {
    ctx.fillStyle = bg;
    ctx.fillRect(cx - 9, cy - 9, 18, 18);
    ctx.strokeStyle = '#261d16';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 9, cy - 9, 18, 18);
    ctx.fillStyle = fg;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(sym, cx, cy + 5);
  }

  function drawPixelBubble(ctx, cx, cy, text, kind) {
    ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
    const tw = ctx.measureText(text).width;
    const bw = Math.min(220, Math.round(tw + 16));
    const bh = 22;
    const bx = Math.max(8, Math.min(LW * SCALE - bw - 8, Math.round(cx - bw / 2)));
    const by = Math.max(8, Math.round(cy - bh / 2));
    const isDanger = kind === 'pit' || kind === 'call';
    const isGood = kind === 'good';
    ctx.fillStyle = isDanger ? '#fff1ef' : isGood ? '#0b6e4f' : '#fffdf5';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = isDanger ? '#d92b2b' : '#261d16';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = isDanger ? '#b81f1f' : isGood ? '#fffdf5' : '#141311';
    ctx.textAlign = 'center';
    ctx.fillText(text, bx + bw / 2, by + 15, bw - 10);
  }

  function hitTest(lx, ly) {
    for (const n of state.npcs) {
      if (Math.hypot(lx - n.x, ly - (n.y - 8)) < 14) return { kind: 'npc', obj: n, label: '与 ' + n.name + ' 对话' };
    }
    for (const b of BUILDINGS) {
      if (lx >= b.x - 2 && lx <= b.x + b.w + 2 && ly >= b.y - 2 && ly <= b.y + b.h + 10) return { kind: 'building', obj: b, label: '进入 ' + b.name };
    }
    return null;
  }

  function loop() {
    if (!state.running) return;
    update();
    render();
    requestAnimationFrame(loop);
  }

  function init() {
    const cv = document.getElementById('pixelTownCanvas');
    if (!cv) return;
    state.canvas = cv;
    cv.width = LW * SCALE;
    cv.height = LH * SCALE;
    state.ctx = cv.getContext('2d');
    state.buf = document.createElement('canvas');
    state.buf.width = LW;
    state.buf.height = LH;
    state.bctx = state.buf.getContext('2d');
    state.bctx.imageSmoothingEnabled = false;

    function toLogical(e) {
      const r = cv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * LW, y: ((e.clientY - r.top) / r.height) * LH };
    }

    cv.addEventListener('mousemove', (e) => {
      const pt = toLogical(e);
      state.hoverTarget = hitTest(pt.x, pt.y);
      cv.style.cursor = state.hoverTarget ? 'pointer' : 'crosshair';
    });
    cv.addEventListener('mouseleave', () => { state.hoverTarget = null; });

    cv.addEventListener('click', (e) => {
      const pt = toLogical(e);
      const hit = hitTest(pt.x, pt.y);
      if (hit) {
        const dest = hit.kind === 'npc' ? clampPlayer(hit.obj.x, hit.obj.y + 8) : hit.obj.spot;
        state.player.tx = dest.x; state.player.ty = dest.y;
        if (Math.hypot(state.player.x - dest.x, state.player.y - dest.y) < 24) triggerInteraction(hit);
        else { pendingInteract = hit; setPlayerBubble('前往 ' + hit.obj.name + '…', 'normal', 100); }
        addBurst(dest.x, dest.y, '#0b6e4f', 8);
      } else {
        pendingInteract = null;
        closeDialog();
        const target = clampPlayer(pt.x, pt.y);
        state.player.tx = target.x; state.player.ty = target.y;
        addBurst(target.x, target.y, '#0b6e4f', 5);
      }
    });

    window.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) state.keys[e.code] = true;
      else if ((e.code === 'KeyE' || e.code === 'Space') && state.nearbyTarget) { e.preventDefault(); triggerInteraction(state.nearbyTarget); }
      else if (e.code === 'Escape' && state.dialogOpen) closeDialog();
    });
    window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });

    state.running = true;
    updateHudDom();
    loop();
  }

  window.PixelTown = {
    sync(info) {
      if (!info) return;
      if (info.day != null) state.day = info.day;
      if (info.time) state.time = info.time;
      if (info.money != null) state.money = info.money;
      if (info.alert != null) state.alert = info.alert;
      if (info.replyStage != null) state.replyStage = info.replyStage;
      if (info.eventType != null) state.activeEventType = info.eventType;
      if (info.scene != null) state.activeScene = info.scene;
      if (info.beat != null) state.beat = info.beat;
      if (info.verified != null) state.verified = !!info.verified;
      if (info.eventId && info.eventId !== state.activeEventId) {
        state.activeEventId = info.eventId;
        const sp = EVENT_SPOT[info.eventId];
        if (sp) {
          movePlayerToBuilding(sp.b);
          state.sceneTitle = sp.label;
          state.subLog = '剧情触发：' + sp.label + '（快去左图金色 [!] 地标实地核实，解锁手机反杀！）';
        }
      }
      updateHudDom();
    },
    onCall(name) {
      state.callRinging = true;
      state.policeFlash = 260;
      setPlayerBubble('📞 来电：' + (name || '陌生号码'), 'call', 280);
      state.subLog = '警报：右侧手机响起「' + (name || '陌生号码') + '」来电！也可点左图「反诈警务站」向 96110 核实。';
      updateHudDom();
    },
    onCallEnd(answered) {
      state.callRinging = false;
      if (!answered) { setPlayerBubble('直接挂断，稳妥！', 'good', 180); addBurst(state.player.x, state.player.y - 10, '#0b6e4f', 14); }
    },
    onSettle(result, deltaMoney, sceneName, byVerify) {
      state.callRinging = false;
      const scammer = state.npcs.find((n) => n.id === 'scammer');
      const cop = state.npcs.find((n) => n.id === 'cop');
      if (result === 'pit') {
        state.shake = 6;
        setPlayerBubble('糟糕，中圈套了…', 'pit', 240);
        addBurst(state.player.x, state.player.y - 10, '#d92b2b', 20);
        addFloat(state.player.x, state.player.y - 20, deltaMoney < 0 ? ('-¥' + Math.abs(deltaMoney).toLocaleString('zh-CN')) : '防线受损 !', '#d92b2b');
        if (scammer) { scammer.bubble = '嘿嘿，得手了！'; scammer.bubbleT = 160; }
        if (cop) { cop.tx = state.player.x + 14; cop.ty = state.player.y; cop.bubble = '快去银行查账止付！'; cop.bubbleT = 200; }
        state.subLog = '【踩坑复盘】在「' + (sceneName || '本场事件') + '」中落入圈套，可点击银行查账或看右侧 AI 复盘。';
      } else if (result === 'good') {
        state.policeFlash = 220;
        state.scammerFlee = 120;
        setPlayerBubble(byVerify ? '实地核实，一击反杀！' : '识破套路，守住钱包！', 'good', 260);
        addBurst(state.player.x, state.player.y - 10, '#0b6e4f', 24);
        addFloat(state.player.x, state.player.y - 20, byVerify ? '实证反杀 +12' : '识破骗局 +警觉', '#0b6e4f');
        if (scammer) { scammer.bubble = '糟了，露馅了快溜！'; scammer.bubbleT = 160; }
        if (cop) { cop.bubble = '干得漂亮，完美识破！'; cop.bubbleT = 180; }
        state.subLog = '【成功避坑】顺利识破「' + (sceneName || '本场事件') + '」，可点「继续」或点左图【出租屋】开启下一天！';
      }
      updateHudDom();
    },
    onEnding(title) {
      state.callRinging = false;
      state.sceneTitle = '60 天生活结局 · ' + (title || '通关');
      setPlayerBubble('60 天完结：' + (title || ''), 'good', 360);
      addBurst(160, 100, '#0b6e4f', 22);
      addBurst(110, 90, '#b8650a', 16);
      addBurst(210, 90, '#254a7c', 16);
      state.subLog = '60 天反诈模拟完结！可点击小镇任意建筑随时重演对应骗局。';
      updateHudDom();
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
