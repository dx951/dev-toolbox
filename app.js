/**
 * 开发者工具箱 DevToolbox — app.js
 * 全部交互逻辑，原生 JavaScript（ES2019），零依赖、零框架。
 * 兼容 file:// 直接打开与 GitHub Pages 托管。
 * 安全约定：任何用户输入在写入 innerHTML 之前必须先经过 escapeHtml() 转义。
 */
(function () {
  'use strict';

  /* ================= 通用工具 ================= */

  // 防抖：输入事件约 150–250ms 后才执行，避免高频触发
  function debounce(fn, delay) {
    let timer = null;
    return function () {
      const self = this;
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(self, args);
      }, delay);
    };
  }

  // HTML 转义：任何进入 innerHTML 的用户内容必须先行转义
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return map[ch];
    });
  }

  // 数字补零为两位
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  /* ================= Toast 提示 ================= */

  const toast = document.getElementById('toast');
  let toastTimer = null;

  // 右上角提示，2 秒后自动消失
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('toast-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('toast-show');
    }, 2000);
  }

  /* ================= 复制（含 file:// 降级方案） ================= */

  // 降级方案：临时 textarea + execCommand('copy')
  function fallbackCopy(text, onSuccess) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    if (ok) {
      onSuccess();
    } else {
      showToast('复制失败，请手动复制');
    }
  }

  // 复制文本：优先 Clipboard API，失败或不可用时降级
  function copyText(text) {
    if (text === '') {
      showToast('没有可复制的内容');
      return;
    }
    const onSuccess = function () {
      showToast('已复制');
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(onSuccess, function () {
        fallbackCopy(text, onSuccess);
      });
    } else {
      fallbackCopy(text, onSuccess);
    }
  }

  /* ================= 主题切换 ================= */

  const THEME_KEY = 'devtoolbox-theme';
  const themeToggle = document.getElementById('theme-toggle');
  const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

  // 读取持久化的主题设置
  function applyStoredTheme() {
    let stored = null;
    try {
      stored = localStorage.getItem(THEME_KEY);
    } catch (e) {
      // 隐私模式等场景下 localStorage 可能不可用，忽略即可
    }
    if (stored === 'dark' || stored === 'light') {
      document.documentElement.setAttribute('data-theme', stored);
    }
  }

  // 当前是否处于深色模式（显式设置优先，否则跟随系统）
  function isDarkNow() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark') return true;
    if (attr === 'light') return false;
    return darkMedia.matches;
  }

  // 更新主题按钮图标与可访问名称
  function updateThemeButton() {
    const dark = isDarkNow();
    themeToggle.textContent = dark ? '☀️' : '🌙';
    const label = dark ? '切换到浅色模式' : '切换到深色模式';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
  }

  // 点击切换：在明 / 暗之间切换并持久化
  function onThemeToggle() {
    const next = isDarkNow() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {
      // 忽略存储失败
    }
    updateThemeButton();
  }

  // 系统主题变化时（仅在未手动指定主题时）同步按钮图标
  function onSystemThemeChange() {
    if (!document.documentElement.hasAttribute('data-theme')) {
      updateThemeButton();
    }
  }

  if (typeof darkMedia.addEventListener === 'function') {
    darkMedia.addEventListener('change', onSystemThemeChange);
  } else if (typeof darkMedia.addListener === 'function') {
    darkMedia.addListener(onSystemThemeChange);
  }

  /* ================= 工具 1：时间戳转换 ================= */

  const tsInput = document.getElementById('ts-input');
  const tsNowBtn = document.getElementById('ts-now');
  const tsMessage = document.getElementById('ts-message');
  const tsLocal = document.getElementById('ts-local');
  const tsUtc = document.getElementById('ts-utc');
  const tsRelative = document.getElementById('ts-relative');
  const dtInput = document.getElementById('dt-input');
  const dtMessage = document.getElementById('dt-message');
  const dtSeconds = document.getElementById('dt-seconds');
  const dtMillis = document.getElementById('dt-millis');

  function showTsMessage(el, text) {
    el.textContent = text;
    el.hidden = false;
  }

  function hideTsMessage(el) {
    el.hidden = true;
    el.textContent = '';
  }

  // 本地时间（含秒）
  function formatLocal(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  // 相对时间：如“3 天前”“2 小时后”
  function relativeTime(ms) {
    const diff = ms - Date.now();
    const abs = Math.abs(diff);
    const future = diff > 0;
    const MINUTE = 60 * 1000;
    const HOUR = 60 * MINUTE;
    const DAY = 24 * HOUR;
    let text;
    if (abs < MINUTE) return '刚刚';
    if (abs < HOUR) text = Math.floor(abs / MINUTE) + ' 分钟';
    else if (abs < DAY) text = Math.floor(abs / HOUR) + ' 小时';
    else if (abs < 30 * DAY) text = Math.floor(abs / DAY) + ' 天';
    else if (abs < 365 * DAY) text = Math.floor(abs / (30 * DAY)) + ' 个月';
    else text = Math.floor(abs / (365 * DAY)) + ' 年';
    return future ? text + ' 后' : text + ' 前';
  }

  // 时间戳 → 日期时间（实时）
  function updateTimestamp() {
    const raw = tsInput.value.trim();
    if (raw === '') {
      hideTsMessage(tsMessage);
      tsLocal.textContent = '—';
      tsUtc.textContent = '—';
      tsRelative.textContent = '—';
      return;
    }
    const n = Number(raw);
    if (!isFinite(n)) {
      showTsMessage(tsMessage, '请输入有效的数字时间戳');
      return;
    }
    if (n < 0) {
      showTsMessage(tsMessage, '时间戳不能为负数');
      return;
    }
    hideTsMessage(tsMessage);
    // ≥ 1e12 视为毫秒，否则视为秒
    const ms = n >= 1e12 ? n : n * 1000;
    const d = new Date(ms);
    // 超出 Date 可表示范围时 d 为 Invalid Date，toISOString() 会抛 RangeError
    if (isNaN(d.getTime())) {
      tsLocal.textContent = '—';
      tsUtc.textContent = '—';
      tsRelative.textContent = '—';
      showTsMessage(tsMessage, '时间戳超出可表示的日期范围');
      return;
    }
    tsLocal.textContent = formatLocal(d);
    tsUtc.textContent = d.toISOString();
    tsRelative.textContent = relativeTime(ms);
  }

  // 常见日期时间格式 → Date（失败返回 null）
  function parseDateTime(str) {
    let s = String(str).trim();
    if (s === '') return null;
    // 仅日期 → 补上当天 00:00:00
    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(s)) s += 'T00:00:00';
    // 空格分隔 → T 分隔（只替换第一个空格）
    s = s.replace(' ', 'T');
    // 斜杠日期与单位数日期 → 规范化为 YYYY-MM-DD
    s = s.replace(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/, function (m, y, mo, d) {
      return y + '-' + pad2(Number(mo)) + '-' + pad2(Number(d));
    });
    // “HH:mm”结尾 → 补零并补上秒
    s = s.replace(/T(\d{1,2}):(\d{1,2})$/, function (m, h, mi) {
      return 'T' + pad2(Number(h)) + ':' + pad2(Number(mi)) + ':00';
    });
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  // 日期时间 → 秒 / 毫秒（实时）
  function updateDateTime() {
    const raw = dtInput.value;
    if (raw.trim() === '') {
      hideTsMessage(dtMessage);
      dtSeconds.textContent = '—';
      dtMillis.textContent = '—';
      return;
    }
    const d = parseDateTime(raw);
    if (d === null) {
      showTsMessage(dtMessage, '无法识别的日期时间，支持如 2026-12-08 12:00、2026-12-08T12:00:00');
      return;
    }
    hideTsMessage(dtMessage);
    dtSeconds.textContent = String(Math.floor(d.getTime() / 1000));
    dtMillis.textContent = String(d.getTime());
  }

  tsInput.addEventListener('input', debounce(updateTimestamp, 200));
  dtInput.addEventListener('input', debounce(updateDateTime, 200));

  // “现在”按钮：填入当前时间戳（毫秒）
  tsNowBtn.addEventListener('click', function () {
    tsInput.value = String(Date.now());
    updateTimestamp();
  });

  // 相对时间每分钟刷新一次，避免“x 分钟前”过时
  setInterval(function () {
    if (tsInput.value.trim() !== '') updateTimestamp();
  }, 60 * 1000);

  /* ================= 工具 2：JSON 格式化 ================= */

  const jsonInput = document.getElementById('json-input');
  const jsonOutput = document.getElementById('json-output');
  const jsonError = document.getElementById('json-error');
  const jsonChars = document.getElementById('json-chars');
  const jsonBytes = document.getElementById('json-bytes');
  const jsonLines = document.getElementById('json-lines');

  // 解析失败哨兵值（避免与合法的 null 值混淆）
  const PARSE_FAILED = {};

  function showJsonError(msg) {
    jsonError.textContent = msg;
    jsonError.hidden = false;
  }

  function hideJsonError() {
    jsonError.hidden = true;
    jsonError.textContent = '';
  }

  // 实时统计：字符数、UTF-8 字节数、行数
  function updateJsonStats() {
    const text = jsonInput.value;
    jsonChars.textContent = String(text.length);
    if (typeof TextEncoder !== 'undefined') {
      jsonBytes.textContent = String(new TextEncoder().encode(text).length);
    } else {
      jsonBytes.textContent = '不支持';
    }
    jsonLines.textContent = text === '' ? '0' : String(text.split('\n').length);
  }

  // 极简 JSON 扫描器：当 JSON.parse 的错误信息不含位置时，
  // 用“扫描到哪里出错”来估算出错位置（0 基字符索引）。只用于提示，不参与真正解析。
  function locateJsonError(src) {
    const len = src.length;
    let i = 0;
    function skipWs() {
      while (i < len && (src[i] === ' ' || src[i] === '\t' || src[i] === '\n' || src[i] === '\r')) i++;
    }
    function parseObject() {
      i++; // 跳过 {
      skipWs();
      if (src[i] === '}') { i++; return true; }
      while (i < len) {
        skipWs();
        if (src[i] !== '"') return false; // 键必须是字符串
        if (!parseString()) return false;
        skipWs();
        if (src[i] !== ':') return false;
        i++;
        if (!parseValue()) return false;
        skipWs();
        if (src[i] === ',') { i++; continue; }
        if (src[i] === '}') { i++; return true; }
        return false;
      }
      return false;
    }
    function parseArray() {
      i++; // 跳过 [
      skipWs();
      if (src[i] === ']') { i++; return true; }
      while (i < len) {
        if (!parseValue()) return false;
        skipWs();
        if (src[i] === ',') { i++; continue; }
        if (src[i] === ']') { i++; return true; }
        return false;
      }
      return false;
    }
    function parseString() {
      i++; // 跳过开头的 "
      while (i < len) {
        const c = src[i];
        if (c === '\\') { i += 2; continue; } // 跳过转义（\uXXXX 为近似处理）
        if (c === '"') { i++; return true; }
        if (c === '\n' || c === '\r') return false; // 字符串内不能直接换行
        i++;
      }
      return false;
    }
    function parseLiteral() {
      const rest = src.slice(i);
      if (rest.slice(0, 4) === 'true') { i += 4; return true; }
      if (rest.slice(0, 5) === 'false') { i += 5; return true; }
      if (rest.slice(0, 4) === 'null') { i += 4; return true; }
      return false;
    }
    function parseNumber() {
      const m = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(src.slice(i));
      if (!m) return false;
      i += m[0].length;
      return true;
    }
    function parseValue() {
      skipWs();
      if (i >= len) return false;
      const c = src[i];
      if (c === '{') return parseObject();
      if (c === '[') return parseArray();
      if (c === '"') return parseString();
      if (c === 't' || c === 'f' || c === 'n') return parseLiteral();
      return parseNumber();
    }
    skipWs();
    if (!parseValue()) return i >= len ? len - 1 : i;
    skipWs();
    if (i < len) return i; // 解析结束后还有多余内容
    return -1; // 未发现错误
  }

  // 尽量给出解析错误的位置：优先用错误信息自带的 line/column 或 position，
  // 都没有时（新版 V8 的 Unexpected token 类错误）用扫描器估算。
  function describeJsonError(e, source) {
    let hint = '';
    const lineColMatch = e.message.match(/line (\d+) column (\d+)/);
    const posMatch = e.message.match(/position (\d+)/);
    if (lineColMatch) {
      // V8 / Firefox 均可能带 “line L column C”
      hint = '（第 ' + lineColMatch[1] + ' 行、第 ' + lineColMatch[2] + ' 列附近）';
    } else if (posMatch) {
      // 旧版 V8：“... in JSON at position N”
      const pos = parseInt(posMatch[1], 10);
      const before = source.slice(0, pos);
      const line = (before.match(/\n/g) || []).length + 1;
      const col = pos - before.lastIndexOf('\n');
      hint = '（第 ' + line + ' 行、第 ' + col + ' 列附近）';
    } else {
      const pos = locateJsonError(source);
      if (pos >= 0) {
        const before = source.slice(0, pos);
        const line = (before.match(/\n/g) || []).length + 1;
        const col = pos - before.lastIndexOf('\n');
        hint = '（第 ' + line + ' 行、第 ' + col + ' 列附近）';
      }
    }
    return 'JSON 解析失败' + hint + '：' + e.message;
  }

  // 解析输入框中的 JSON，失败时给出中文提示
  function parseJsonInput() {
    const text = jsonInput.value;
    if (text.trim() === '') {
      showJsonError('请输入 JSON 内容');
      return PARSE_FAILED;
    }
    try {
      return JSON.parse(text);
    } catch (e) {
      showJsonError(describeJsonError(e, text));
      return PARSE_FAILED;
    }
  }

  // 格式化：2 空格缩进
  document.getElementById('json-format').addEventListener('click', function () {
    hideJsonError();
    const obj = parseJsonInput();
    if (obj === PARSE_FAILED) return;
    jsonOutput.value = JSON.stringify(obj, null, 2);
  });

  // 压缩：单行输出
  document.getElementById('json-minify').addEventListener('click', function () {
    hideJsonError();
    const obj = parseJsonInput();
    if (obj === PARSE_FAILED) return;
    jsonOutput.value = JSON.stringify(obj);
  });

  // 复制：优先复制结果，结果为空时复制输入
  document.getElementById('json-copy').addEventListener('click', function () {
    copyText(jsonOutput.value !== '' ? jsonOutput.value : jsonInput.value);
  });

  // 清空
  document.getElementById('json-clear').addEventListener('click', function () {
    jsonInput.value = '';
    jsonOutput.value = '';
    hideJsonError();
    updateJsonStats();
  });

  jsonInput.addEventListener('input', debounce(updateJsonStats, 200));

  /* ================= 工具 3：正则测试 ================= */

  const regexPattern = document.getElementById('regex-pattern');
  const regexText = document.getElementById('regex-text');
  const regexError = document.getElementById('regex-error');
  const regexCount = document.getElementById('regex-count');
  const regexResult = document.getElementById('regex-result');
  const regexList = document.getElementById('regex-list');
  const flagBoxes = {
    g: document.getElementById('flag-g'),
    i: document.getElementById('flag-i'),
    m: document.getElementById('flag-m'),
    s: document.getElementById('flag-s'),
    u: document.getElementById('flag-u')
  };

  const MAX_COLLECT = 2000; // 最多统计的匹配数，防止极端输入卡死页面
  const MAX_LIST = 100;     // 列表最多展示条数

  function showRegexError(msg) {
    regexError.textContent = msg;
    regexError.hidden = false;
  }

  function hideRegexError() {
    regexError.hidden = true;
    regexError.textContent = '';
  }

  // 根据复选框拼接标志位字符串
  function getRegexFlags() {
    let flags = '';
    for (const name in flagBoxes) {
      if (flagBoxes[name].checked) flags += name;
    }
    return flags;
  }

  function renderRegex() {
    hideRegexError();
    regexCount.textContent = '';
    regexResult.textContent = '';
    regexList.innerHTML = '';
    const pattern = regexPattern.value;
    const text = regexText.value;
    if (pattern === '') {
      regexCount.textContent = '请输入正则表达式';
      return;
    }
    let re;
    try {
      re = new RegExp(pattern, getRegexFlags());
    } catch (e) {
      showRegexError('正则表达式无效：' + e.message);
      return;
    }
    // 收集匹配；空匹配需手动推进 lastIndex，防止死循环
    const matches = [];
    let truncated = false;
    if (re.global) {
      let m;
      while ((m = re.exec(text)) !== null) {
        matches.push({ index: m.index, text: m[0] });
        if (m[0] === '') re.lastIndex++;
        if (matches.length >= MAX_COLLECT) {
          truncated = true;
          break;
        }
      }
    } else {
      const m = re.exec(text);
      if (m) matches.push({ index: m.index, text: m[0] });
    }
    if (matches.length === 0) {
      regexCount.textContent = '共 0 个匹配';
      regexResult.textContent = text; // 无匹配时原样展示测试文本（textContent 天然安全）
      return;
    }
    // 高亮所有匹配：先整体转义再插入 <mark>
    let html = '';
    let last = 0;
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      if (m.text === '') continue;  // 空匹配无法可视化，跳过（数量已计入）
      if (m.index < last) continue; // 防御性处理
      html += escapeHtml(text.slice(last, m.index));
      html += '<mark>' + escapeHtml(m.text) + '</mark>';
      last = m.index + m.text.length;
    }
    html += escapeHtml(text.slice(last));
    regexResult.innerHTML = html;
    // 匹配数量与列表（最多展示前 100 个）
    const total = truncated ? '2000+' : String(matches.length);
    let countText = '共 ' + total + ' 个匹配';
    if (matches.length > MAX_LIST) countText += '（列表仅显示前 ' + MAX_LIST + ' 个）';
    regexCount.textContent = countText;
    const frag = document.createDocumentFragment();
    const shown = Math.min(matches.length, MAX_LIST);
    for (let i = 0; i < shown; i++) {
      const m = matches[i];
      const li = document.createElement('li');
      const meta = document.createElement('span');
      meta.className = 'match-meta';
      meta.textContent = '匹配 ' + (i + 1) + ' · 位置 ' + m.index + '：';
      li.appendChild(meta);
      const code = document.createElement('code');
      code.textContent = m.text === '' ? '（空匹配）' : m.text;
      li.appendChild(code);
      frag.appendChild(li);
    }
    regexList.appendChild(frag);
  }

  const runRegexDebounced = debounce(renderRegex, 150);
  regexPattern.addEventListener('input', runRegexDebounced);
  regexText.addEventListener('input', runRegexDebounced);
  for (const name in flagBoxes) {
    flagBoxes[name].addEventListener('change', runRegexDebounced);
  }

  /* ================= 工具 4：二维码生成 ================= */

  const qrText = document.getElementById('qr-text');
  const qrType = document.getElementById('qr-type');
  const qrGenerateBtn = document.getElementById('qr-generate');
  const qrImage = document.getElementById('qr-image');
  const qrDownload = document.getElementById('qr-download');
  const qrError = document.getElementById('qr-error');

  function showQrError(msg) {
    qrError.textContent = msg;
    qrError.hidden = false;
  }

  function hideQrError() {
    qrError.hidden = true;
    qrError.textContent = '';
  }

  function generateQr() {
    if (typeof window.qrcode !== 'function') {
      showQrError('二维码库加载失败，请检查网络后刷新');
      return;
    }
    let text = qrText.value.trim();
    if (text === '') {
      showQrError('请输入要生成二维码的内容');
      return;
    }
    // 类型为“网址”时自动补全协议
    if (qrType.value === 'url' && !/^https?:\/\//i.test(text)) {
      text = 'https://' + text;
    }
    try {
      const qr = window.qrcode(0, 'M'); // typeNumber 0 = 自动选择版本
      qr.addData(text);
      qr.make();
      const dataUrl = qr.createDataURL(8, 2); // cellSize 8、margin 2 → PNG
      qrImage.src = dataUrl;
      qrImage.hidden = false;
      qrDownload.href = dataUrl;
      qrDownload.hidden = false;
      hideQrError();
    } catch (e) {
      qrImage.hidden = true;
      qrDownload.hidden = true;
      showQrError('内容过长，请缩短后再试');
    }
  }

  qrGenerateBtn.addEventListener('click', generateQr);
  // 输入框按回车直接生成
  qrText.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      generateQr();
    }
  });

  // 初始化：库加载成功则用默认内容自动生成一次；失败则禁用并提示
  if (typeof window.qrcode === 'function') {
    generateQr();
  } else {
    qrGenerateBtn.disabled = true;
    showQrError('二维码库加载失败，请检查网络后刷新');
  }

  /* ================= 工具 5：Base64 编解码 ================= */

  const base64Input = document.getElementById('base64-input');
  const base64Output = document.getElementById('base64-output');
  const base64Error = document.getElementById('base64-error');

  function showBase64Error(msg) {
    base64Error.textContent = msg;
    base64Error.hidden = false;
  }

  function hideBase64Error() {
    base64Error.hidden = true;
    base64Error.textContent = '';
  }

  function supportsTextCodec() {
    return typeof TextEncoder !== 'undefined' && typeof TextDecoder !== 'undefined';
  }

  // UTF-8 字符串 → Base64（分块转换，避免大文本超出函数参数上限）
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    const CHUNK = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += CHUNK) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return btoa(binary);
  }

  // Base64 → UTF-8 字符串；失败返回 null
  function base64ToUtf8(b64) {
    const cleaned = String(b64).replace(/\s+/g, ''); // 容忍换行与空格
    let binary;
    try {
      binary = atob(cleaned);
    } catch (e) {
      return null;
    }
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    try {
      // fatal: true —— 字节不是合法 UTF-8 时视为解码失败
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (e) {
      return null;
    }
  }

  // 编码
  document.getElementById('b64-encode').addEventListener('click', function () {
    if (!supportsTextCodec()) {
      showBase64Error('浏览器版本过旧，无法使用 Base64 编解码');
      return;
    }
    if (base64Input.value === '') {
      showBase64Error('请输入要编码的内容');
      return;
    }
    hideBase64Error();
    base64Output.value = utf8ToBase64(base64Input.value);
  });

  // 解码
  document.getElementById('b64-decode').addEventListener('click', function () {
    if (!supportsTextCodec()) {
      showBase64Error('浏览器版本过旧，无法使用 Base64 编解码');
      return;
    }
    if (base64Input.value.trim() === '') {
      showBase64Error('请输入要解码的内容');
      return;
    }
    const result = base64ToUtf8(base64Input.value);
    if (result === null) {
      showBase64Error('无效的 Base64 字符串');
      return;
    }
    hideBase64Error();
    base64Output.value = result;
  });

  // 复制结果
  document.getElementById('b64-copy').addEventListener('click', function () {
    if (base64Output.value === '') {
      showToast('请先编码或解码');
      return;
    }
    copyText(base64Output.value);
  });

  // 清空
  document.getElementById('b64-clear').addEventListener('click', function () {
    base64Input.value = '';
    base64Output.value = '';
    hideBase64Error();
  });

  /* ================= 工具 6：URL 编解码 ================= */

  const urlInput = document.getElementById('url-input');
  const urlOutput = document.getElementById('url-output');
  const urlError = document.getElementById('url-error');
  const urlParamsBox = document.getElementById('url-params');

  function showUrlError(msg) {
    urlError.textContent = msg;
    urlError.hidden = false;
  }

  function hideUrlError() {
    urlError.hidden = true;
    urlError.textContent = '';
  }

  // 编码
  document.getElementById('url-encode').addEventListener('click', function () {
    if (urlInput.value === '') {
      showUrlError('请输入要编码的内容');
      return;
    }
    hideUrlError();
    urlOutput.value = encodeURIComponent(urlInput.value);
  });

  // 解码（捕获 URIError）
  document.getElementById('url-decode').addEventListener('click', function () {
    if (urlInput.value === '') {
      showUrlError('请输入要解码的内容');
      return;
    }
    try {
      urlOutput.value = decodeURIComponent(urlInput.value);
      hideUrlError();
    } catch (e) {
      showUrlError('解码失败：内容包含无效的 URL 编码（如不完整的 %XX）');
    }
  });

  // 复制：优先复制结果，结果为空时复制输入
  document.getElementById('url-copy').addEventListener('click', function () {
    copyText(urlOutput.value !== '' ? urlOutput.value : urlInput.value);
  });

  // 清空
  document.getElementById('url-clear').addEventListener('click', function () {
    urlInput.value = '';
    urlOutput.value = '';
    urlParamsBox.innerHTML = '';
    hideUrlError();
  });

  // 解码单个组件；失败时原样返回并标记
  function tryDecodeComponent(s) {
    if (s === '') return { value: '', failed: false };
    try {
      return { value: decodeURIComponent(s), failed: false };
    } catch (e) {
      return { value: s, failed: true };
    }
  }

  // 解析参数：把完整 URL（或查询串）解析为 key / value 表格
  document.getElementById('url-parse').addEventListener('click', function () {
    const raw = urlInput.value.trim();
    urlParamsBox.innerHTML = '';
    hideUrlError();
    if (raw === '') {
      showUrlError('请先粘贴完整的 URL 或查询字符串');
      return;
    }
    // 提取查询串：支持完整 URL（含 ?）或裸查询串
    let query = raw;
    const qIdx = raw.indexOf('?');
    if (qIdx !== -1) query = raw.slice(qIdx + 1);
    const hashIdx = query.indexOf('#');
    if (hashIdx !== -1) query = query.slice(0, hashIdx);
    if (query === '') {
      const emptyMsg = document.createElement('p');
      emptyMsg.className = 'stats';
      emptyMsg.textContent = '未找到查询参数';
      urlParamsBox.appendChild(emptyMsg);
      return;
    }
    const pairs = query.split('&').filter(function (part) {
      return part !== '';
    });
    const countMsg = document.createElement('p');
    countMsg.className = 'stats';
    countMsg.textContent = '共 ' + pairs.length + ' 个参数';
    urlParamsBox.appendChild(countMsg);
    const table = document.createElement('table');
    table.className = 'param-table';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['参数', '值', '备注'].forEach(function (head) {
      const th = document.createElement('th');
      th.textContent = head;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    pairs.forEach(function (part) {
      const eq = part.indexOf('=');
      const rawKey = eq === -1 ? part : part.slice(0, eq);
      const rawVal = eq === -1 ? '' : part.slice(eq + 1);
      const keyRes = tryDecodeComponent(rawKey);
      const valRes = tryDecodeComponent(rawVal);
      const tr = document.createElement('tr');
      // 参数列
      const tdKey = document.createElement('td');
      tdKey.textContent = keyRes.value === '' ? '（空）' : keyRes.value;
      if (keyRes.failed) tdKey.className = 'param-failed';
      tr.appendChild(tdKey);
      // 值列
      const tdVal = document.createElement('td');
      tdVal.textContent = valRes.value === '' ? '（空）' : valRes.value;
      if (valRes.failed) tdVal.className = 'param-failed';
      tr.appendChild(tdVal);
      // 备注列
      const tdNote = document.createElement('td');
      if (keyRes.failed || valRes.failed) {
        tdNote.textContent = '解码失败，原样显示';
      } else if (keyRes.value !== rawKey || valRes.value !== rawVal) {
        tdNote.textContent = '已解码';
      }
      tr.appendChild(tdNote);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    urlParamsBox.appendChild(table);
  });

  /* ================= 初始化 ================= */

  applyStoredTheme();
  updateThemeButton();
  themeToggle.addEventListener('click', onThemeToggle);

  // 初始渲染各工具的默认状态
  renderRegex();
  updateJsonStats();
})();
