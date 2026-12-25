/* 反诈站 · 全站通用 API Key 配置浮窗与请求拦截器 */
(function () {
  if (window.__AF_API_UI_LOADED__) return;
  window.__AF_API_UI_LOADED__ = true;

  const LS_KEY = 'af.byok.key';
  const LS_BASE = 'af.byok.base';
  const LS_MODEL = 'af.byok.model';

  const PRESETS = {
    deepseek: {
      label: 'DeepSeek',
      base: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
    },
    openai: {
      label: 'OpenAI',
      base: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
    },
    siliconflow: {
      label: '硅基流动',
      base: 'https://api.siliconflow.cn/v1',
      model: 'Qwen/Qwen2.5-7B-Instruct',
    },
    custom: {
      label: '自定义兼容接口',
      base: '',
      model: '',
    },
  };

  function getConfig() {
    try {
      return {
        key: (localStorage.getItem(LS_KEY) || '').trim(),
        base: (localStorage.getItem(LS_BASE) || '').trim(),
        model: (localStorage.getItem(LS_MODEL) || '').trim(),
      };
    } catch (e) {
      return { key: '', base: '', model: '' };
    }
  }

  function saveConfig(cfg) {
    try {
      const k = (cfg.key || '').trim();
      const b = (cfg.base || '').trim();
      const m = (cfg.model || '').trim();
      if (k) localStorage.setItem(LS_KEY, k); else localStorage.removeItem(LS_KEY);
      if (b) localStorage.setItem(LS_BASE, b); else localStorage.removeItem(LS_BASE);
      if (m) localStorage.setItem(LS_MODEL, m); else localStorage.removeItem(LS_MODEL);
    } catch (e) {}
    updateButtons();
  }

  window.__AF_API__ = { getConfig, saveConfig, openModal };

  // 拦截发往本站 /api/ 的 fetch 请求，自动附带用户自带的 API Key 头
  const origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const isSameApi = url.startsWith('/api/') || (location.origin && url.startsWith(location.origin + '/api/'));
      if (isSameApi) {
        const cfg = getConfig();
        if (cfg.key) {
          const nextInit = Object.assign({}, init || {});
          const headers = new Headers(nextInit.headers || (typeof input !== 'string' && input && input.headers) || undefined);
          if (!headers.has('X-AF-Api-Key')) headers.set('X-AF-Api-Key', cfg.key);
          if (cfg.base && !headers.has('X-AF-Api-Base')) headers.set('X-AF-Api-Base', cfg.base);
          if (cfg.model && !headers.has('X-AF-Api-Model')) headers.set('X-AF-Api-Model', cfg.model);
          nextInit.headers = headers;
          return origFetch(input, nextInit);
        }
      }
    } catch (e) {}
    return origFetch(input, init);
  };

  function injectStyles() {
    if (document.getElementById('afApiUiStyle')) return;
    const st = document.createElement('style');
    st.id = 'afApiUiStyle';
    st.textContent = `
      .af-api-trigger {
        all: unset;
        box-sizing: border-box;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 11px;
        border-radius: 999px;
        border: 1.5px solid rgba(20, 19, 17, .22);
        background: #fffdf9;
        color: #141311;
        font-size: 12.5px;
        font-weight: 600;
        line-height: 1.4;
        white-space: nowrap;
        transition: .16s;
      }
      .af-api-trigger:hover {
        border-color: #0b6e4f;
        color: #0b6e4f;
        background: rgba(11, 110, 79, .06);
      }
      .af-api-trigger .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #b8b1a4;
        flex: none;
      }
      .af-api-trigger.on {
        border-color: rgba(11, 110, 79, .48);
        color: #0b6e4f;
        background: rgba(11, 110, 79, .08);
      }
      .af-api-trigger.on .dot {
        background: #0b6e4f;
        box-shadow: 0 0 0 3px rgba(11, 110, 79, .18);
      }
      body.scam-ops .af-api-trigger {
        background: rgba(255, 255, 255, .06);
        border-color: rgba(255, 255, 255, .24);
        color: #e6eaef;
      }
      .af-api-mask {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(20, 19, 17, .55);
        backdrop-filter: blur(6px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
      }
      .af-api-mask.on { display: flex; }
      .af-api-card {
        width: min(480px, 100%);
        background: #fffdf9;
        color: #141311;
        border: 1.5px solid rgba(20, 19, 17, .2);
        border-top: 4px solid #0b6e4f;
        border-radius: 16px;
        padding: 22px 22px 18px;
        box-shadow: 0 28px 64px -20px rgba(20, 19, 17, .42);
        font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
      }
      .af-api-hd {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .af-api-hd h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 800;
        color: #141311;
      }
      .af-api-hd p {
        margin: 4px 0 0;
        font-size: 12.5px;
        color: #5d584f;
        line-height: 1.55;
      }
      .af-api-x {
        all: unset;
        cursor: pointer;
        width: 28px;
        height: 28px;
        border-radius: 8px;
        display: grid;
        place-items: center;
        font-size: 18px;
        color: #5d584f;
        flex: none;
      }
      .af-api-x:hover { background: rgba(20, 19, 17, .07); color: #141311; }
      .af-api-presets {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 14px;
      }
      .af-api-preset {
        all: unset;
        cursor: pointer;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        border: 1px solid rgba(20, 19, 17, .18);
        background: #f5f1e8;
        color: #3c3a35;
        transition: .14s;
      }
      .af-api-preset:hover { border-color: #0b6e4f; color: #0b6e4f; }
      .af-api-field { margin-bottom: 11px; }
      .af-api-field label {
        display: block;
        font-size: 12.5px;
        font-weight: 700;
        color: #3c3a35;
        margin-bottom: 5px;
      }
      .af-api-inwrap {
        display: flex;
        gap: 6px;
        align-items: center;
      }
      .af-api-input {
        width: 100%;
        box-sizing: border-box;
        padding: 9px 11px;
        border-radius: 10px;
        border: 1.5px solid rgba(20, 19, 17, .18);
        background: #faf7f0;
        color: #141311;
        font-size: 13.5px;
        font-family: ui-monospace, "SFMono-Regular", Consolas, monospace;
        outline: none;
      }
      .af-api-input:focus { border-color: #0b6e4f; background: #fff; }
      .af-api-eye {
        all: unset;
        cursor: pointer;
        padding: 8px 10px;
        border-radius: 9px;
        border: 1px solid rgba(20, 19, 17, .18);
        background: #f5f1e8;
        font-size: 12px;
        color: #3c3a35;
        white-space: nowrap;
      }
      .af-api-msg {
        min-height: 20px;
        font-size: 12.5px;
        margin: 8px 0 12px;
        color: #5d584f;
        line-height: 1.5;
      }
      .af-api-msg.ok { color: #0b6e4f; font-weight: 600; }
      .af-api-msg.err { color: #d92b2b; font-weight: 600; }
      .af-api-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .af-api-btn {
        all: unset;
        box-sizing: border-box;
        cursor: pointer;
        padding: 9px 14px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        border: 1.5px solid rgba(20, 19, 17, .2);
        background: #fffdf9;
        color: #141311;
        transition: .14s;
      }
      .af-api-btn:hover { background: #ede7da; }
      .af-api-btn.pri {
        background: #0b6e4f;
        border-color: #0b6e4f;
        color: #fffdf9;
      }
      .af-api-btn.pri:hover { filter: brightness(1.08); }
      .af-api-btn.clr {
        color: #d92b2b;
        border-color: rgba(217, 43, 43, .35);
        margin-right: auto;
      }
      .af-api-note {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px dashed rgba(20, 19, 17, .14);
        font-size: 11.5px;
        color: #817a6e;
        line-height: 1.65;
      }
    `;
    document.head.appendChild(st);
  }

  let modalEl = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    const mask = document.createElement('div');
    mask.className = 'af-api-mask';
    mask.id = 'afApiMask';
    mask.innerHTML = `
      <div class="af-api-card" role="dialog" aria-modal="true" aria-label="配置大模型 API Key">
        <div class="af-api-hd">
          <div>
            <h3>配置大模型 API Key</h3>
            <p>填入后，全站「扫一条 / 演一次 / 骗一次 / AI 诊断 / AI 出题」将自动启用实时大模型推理。</p>
          </div>
          <button type="button" class="af-api-x" id="afApiClose" aria-label="关闭">×</button>
        </div>
        <div class="af-api-presets">
          <button type="button" class="af-api-preset" data-p="deepseek">DeepSeek</button>
          <button type="button" class="af-api-preset" data-p="openai">OpenAI</button>
          <button type="button" class="af-api-preset" data-p="siliconflow">硅基流动</button>
          <button type="button" class="af-api-preset" data-p="custom">清空预设</button>
        </div>
        <div class="af-api-field">
          <label for="afApiKeyIn">API Key</label>
          <div class="af-api-inwrap">
            <input class="af-api-input" id="afApiKeyIn" type="password" autocomplete="off" spellcheck="false" placeholder="sk-xxxxxxxxxxxxxxxx">
            <button type="button" class="af-api-eye" id="afApiEye">显示</button>
          </div>
        </div>
        <div class="af-api-field">
          <label for="afApiBaseIn">API Base URL（可选，默认 DeepSeek）</label>
          <input class="af-api-input" id="afApiBaseIn" type="text" autocomplete="off" spellcheck="false" placeholder="https://api.deepseek.com/v1">
        </div>
        <div class="af-api-field">
          <label for="afApiModelIn">模型名称 Model（可选）</label>
          <input class="af-api-input" id="afApiModelIn" type="text" autocomplete="off" spellcheck="false" placeholder="deepseek-chat">
        </div>
        <div class="af-api-msg" id="afApiMsg"></div>
        <div class="af-api-actions">
          <button type="button" class="af-api-btn clr" id="afApiClear">清除 Key</button>
          <button type="button" class="af-api-btn" id="afApiTest">测试连通</button>
          <button type="button" class="af-api-btn pri" id="afApiSave">保存并启用</button>
        </div>
        <div class="af-api-note">
          🔒 Key 仅保存在当前浏览器本地（localStorage），不会写入服务器数据库；留空时全站自动使用内置离线反诈规则引擎，所有模块均可完整体验。
        </div>
      </div>
    `;
    document.body.appendChild(mask);
    modalEl = mask;

    const keyIn = mask.querySelector('#afApiKeyIn');
    const baseIn = mask.querySelector('#afApiBaseIn');
    const modelIn = mask.querySelector('#afApiModelIn');
    const msgEl = mask.querySelector('#afApiMsg');
    const eyeBtn = mask.querySelector('#afApiEye');

    function setMsg(text, cls) {
      msgEl.textContent = text || '';
      msgEl.className = 'af-api-msg' + (cls ? ' ' + cls : '');
    }

    mask.querySelector('#afApiClose').onclick = () => mask.classList.remove('on');
    mask.addEventListener('click', (e) => { if (e.target === mask) mask.classList.remove('on'); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mask.classList.contains('on')) mask.classList.remove('on');
    });

    eyeBtn.onclick = () => {
      const show = keyIn.type === 'password';
      keyIn.type = show ? 'text' : 'password';
      eyeBtn.textContent = show ? '隐藏' : '显示';
    };

    mask.querySelectorAll('.af-api-preset').forEach((btn) => {
      btn.onclick = () => {
        const p = PRESETS[btn.dataset.p];
        if (!p) return;
        baseIn.value = p.base;
        modelIn.value = p.model;
        setMsg(p.base ? ('已套用 ' + p.label + ' 接口地址与默认模型') : '已清空接口地址与模型名，可自由填写', '');
      };
    });

    mask.querySelector('#afApiClear').onclick = () => {
      keyIn.value = '';
      baseIn.value = '';
      modelIn.value = '';
      saveConfig({ key: '', base: '', model: '' });
      setMsg('已清除本地 API Key，当前使用内置离线引擎或服务端默认配置。', 'ok');
    };

    mask.querySelector('#afApiSave').onclick = () => {
      const cfg = { key: keyIn.value, base: baseIn.value, model: modelIn.value };
      saveConfig(cfg);
      if (cfg.key.trim()) {
        setMsg('已保存！当前浏览器内的 AI 功能将自动使用你的 API Key。', 'ok');
      } else {
        setMsg('API Key 为空，已切换回内置离线引擎 / 默认配置。', '');
      }
    };

    mask.querySelector('#afApiTest').onclick = async () => {
      const k = keyIn.value.trim();
      const b = baseIn.value.trim();
      const m = modelIn.value.trim();
      if (!k) {
        setMsg('请先输入 API Key 再测试。', 'err');
        return;
      }
      setMsg('正在测试接口连通性…', '');
      try {
        if (window.__STANDALONE__) {
          const endpoint = ((b || 'https://api.deepseek.com/v1').replace(/\/+$/, '')) +
            (b && /\/chat\/completions\/?$/.test(b) ? '' : '/chat/completions');
          const r = await origFetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + k },
            body: JSON.stringify({
              model: m || 'deepseek-chat',
              messages: [{ role: 'user', content: '回复OK' }],
              max_tokens: 6,
            }),
          });
          if (r.ok) {
            saveConfig({ key: k, base: b, model: m });
            setMsg('测试通过并已保存！离线版也可直接调用你的大模型。', 'ok');
          } else {
            setMsg('接口返回状态码 ' + r.status + '，请检查 Key、余额或模型名称。', 'err');
          }
        } else {
          const r = await origFetch('/api/key/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ api_key: k, api_base: b, api_model: m }),
          });
          const d = await r.json().catch(() => ({}));
          if (r.ok && d.ok) {
            saveConfig({ key: k, base: b, model: m });
            setMsg(d.message || '连接成功并已保存！', 'ok');
          } else {
            setMsg(d.message || d.error || '连通测试失败，请检查 Key 或地址', 'err');
          }
        }
      } catch (e) {
        setMsg('网络请求失败（单文件版若目标接口不支持浏览器跨域，建议通过「启动.bat」本地服务端使用）。', 'err');
      }
    };

    return mask;
  }

  function openModal() {
    injectStyles();
    const mask = ensureModal();
    const cfg = getConfig();
    mask.querySelector('#afApiKeyIn').value = cfg.key;
    mask.querySelector('#afApiBaseIn').value = cfg.base;
    mask.querySelector('#afApiModelIn').value = cfg.model;
    const msgEl = mask.querySelector('#afApiMsg');
    msgEl.textContent = cfg.key ? ('当前已启用自带 Key（尾号 …' + cfg.key.slice(-4) + '）') : '尚未配置 Key，当前使用内置离线引擎或服务器默认配置。';
    msgEl.className = 'af-api-msg' + (cfg.key ? ' ok' : '');
    mask.classList.add('on');
  }

  function makeButton() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'af-api-trigger';
    btn.setAttribute('data-af-api-btn', '1');
    btn.title = '配置自定义大模型 API Key';
    btn.innerHTML = '<span class="dot" aria-hidden="true"></span><span class="tx">API Key</span>';
    btn.onclick = openModal;
    return btn;
  }

  function updateButtons() {
    const has = !!getConfig().key;
    document.querySelectorAll('[data-af-api-btn]').forEach((btn) => {
      btn.classList.toggle('on', has);
      const tx = btn.querySelector('.tx');
      if (tx) tx.textContent = has ? 'API 已配' : 'API Key';
    });
  }

  function mountTrigger() {
    injectStyles();
    const elder = document.getElementById('elderBtn');
    if (elder && elder.parentNode && !elder.parentNode.querySelector('[data-af-api-btn]')) {
      elder.parentNode.insertBefore(makeButton(), elder);
    }
    const elderM = document.getElementById('elderBtnM');
    if (elderM && elderM.parentNode && !elderM.parentNode.querySelector('[data-af-api-btn]')) {
      elderM.parentNode.insertBefore(makeButton(), elderM);
    }
    updateButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTrigger);
  } else {
    mountTrigger();
  }
})();
