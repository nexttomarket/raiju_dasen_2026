/* 打線メーカー — フレームワークなしの軽量実装 */
(() => {
  'use strict';
  const MAX = 9;
  const STORE = 'dasen:v1';
  const BEST10_STORE = 'best10:v2'; // ベスト10メーカーの保存先（同じ github.io で公開していれば読みこめる）
  const HASHTAG = '雷獣動画打線2026シーズン';
  const HEADING = '2026年の雷獣の動画で打線組んだ';
  const SHARE_TITLE = '今年投稿された雷獣の動画で打線を組みました！';
  const FILE_NAME = 'raiju-dasen-2026.png';
  // 守備位置: [1文字, 名前, 野球を知らない人向けの説明, 図の中の位置（左から%, 上から%）]
  const POS = [
    ['投', 'ピッチャー', 'ボールを投げる人。試合の中心で、いちばん目立つ。', 50, 62],
    ['捕', 'キャッチャー', 'ピッチャーの球を受ける人。全体を見て指示を出す司令塔。', 50, 88],
    ['一', 'ファースト', '一塁を守る人。仲間からの送球を受けてアウトにする。', 83, 62],
    ['二', 'セカンド', '一塁と二塁の間を守る人。動きが細かい器用なタイプ。', 67, 36],
    ['三', 'サード', '三塁を守る人。強い打球が飛んでくるので度胸がいる。', 17, 62],
    ['遊', 'ショート', '二塁と三塁の間を守る人。うまい人が入る守備の花形。', 33, 36],
    ['左', 'レフト', '外野の左を守る人。打つのが得意な選手も多い。', 17, 11],
    ['中', 'センター', '外野のまんなかを守る人。足が速く、広い範囲を走りまわる。', 50, 11],
    ['右', 'ライト', '外野の右を守る人。遠くまで投げられる強い肩が見せ場。', 83, 11]
  ];
  const posInfo = (k) => POS.find((p) => p[0] === k);
  const POS_KEYS = POS.map((p) => p[0]);
  // 何もさわらなかったときの、1番〜9番の守備位置
  const DEFAULT_POS = ['中', '二', '右', '一', '左', '三', '遊', '捕', '投'];
  // 打順ごとの役どころ
  const ROLES = ['切りこみ隊長', 'つなぎ役', '好打者', '主砲', 'ポイントゲッター', '意外性の男', 'いぶし銀', '伏兵', 'しめくくり'];
  const $ = (id) => document.getElementById(id);
  const TONES = ['#F6C9A8', '#CFE3C1', '#BFD6EA', '#E9C7DE', '#F3DFA2', '#D9D0F0'];

  let data = { channel: {}, videos: [] };
  const byId = new Map();
  const cards = new Map();
  const state = Object.assign(
    { sel: [], layout: 'wide', heading: HEADING, author: '', step: 'pick' } /* sel は打順どおりの [{ id, pos }] */,
    load()
  );
  if (state.heading === '雷獣の動画2026で打線組んだ') state.heading = HEADING; // 前のタイトルが保存されていたら新しくする
  let month = 'all';
  let query = '';

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* 保存できなくても動く */ }
  }
  const thumbUrl = (id) => 'thumbs/' + id + '.jpg';
  const fmtDur = (s) => {
    if (!s) return '';
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
  };
  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------- 1. えらぶ ---------- */
  function buildPick() {
    const ch = data.channel || {};
    $('ch-name').textContent = ch.title || '';
    $('ch-meta').textContent = '2026年の動画 ' + data.videos.length + '本' + (data.sample ? '（サンプル表示中）' : '');
    if (ch.icon) $('ch-icon').src = ch.icon; else $('ch-icon').removeAttribute('src');
    if (data.updatedAt) $('updated').textContent = '動画リスト更新日: ' + data.updatedAt.slice(0, 10);

    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const mf = document.createDocumentFragment();
    ['all', ...months].forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (k === 'all' ? ' on' : '');
      b.dataset.month = k;
      b.textContent = k === 'all' ? 'すべて' : k + '月';
      mf.appendChild(b);
    });
    $('months').replaceChildren(mf);

    const gf = document.createDocumentFragment();
    data.videos.forEach((v, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'card';
      b.dataset.id = v.id;
      b.setAttribute('aria-pressed', 'false');
      const th = document.createElement('span');
      th.className = 'thumb';
      th.style.background = TONES[i % TONES.length];
      const img = document.createElement('img');
      img.loading = 'lazy'; img.decoding = 'async'; img.alt = '';
      img.width = 320; img.height = 180;
      img.src = thumbUrl(v.id);
      img.onerror = () => img.remove();
      th.appendChild(img);
      if (v.duration) {
        const d = document.createElement('span');
        d.className = 'dur'; d.textContent = fmtDur(v.duration);
        th.appendChild(d);
      }
      const bd = document.createElement('span');
      bd.className = 'badge';
      th.appendChild(bd);
      const t = document.createElement('span');
      t.className = 'c-title'; t.textContent = v.title;
      const dt = document.createElement('span');
      dt.className = 'c-date'; dt.textContent = v.date.replace(/-/g, '.');
      b.append(th, t, dt);
      cards.set(v.id, { el: b, badge: bd, v, lower: v.title.toLowerCase() });
      gf.appendChild(b);
    });
    $('grid').replaceChildren(gf);

    // 打順の枠（1〜9番）
    for (let i = 0; i < MAX; i++) {
      const slot = document.createElement('span'), n = document.createElement('b');
      n.textContent = i + 1;
      slot.appendChild(n);
      $('dots').appendChild(slot);
    }
  }

  const orderOf = (id) => state.sel.findIndex((p) => p.id === id);
  // 打順の標準の守備位置が空いていればそこへ、なければ空いている所へ
  function freePos(sel) {
    const used = new Set(sel.map((p) => p.pos));
    const std = DEFAULT_POS[sel.length];
    return used.has(std) ? DEFAULT_POS.find((k) => !used.has(k)) : std;
  }
  function toggle(id) {
    const i = orderOf(id);
    setUndo(null);
    if (i >= 0) state.sel.splice(i, 1);
    else if (state.sel.length >= MAX) return toast('スタメンは' + MAX + '本までです');
    else state.sel.push({ id, pos: freePos(state.sel) });
    save();
    paintSelection();
  }
  function best10Ids() {
    try {
      const sel = (JSON.parse(localStorage.getItem(BEST10_STORE)) || {}).sel;
      return Array.isArray(sel) ? sel.filter((id) => byId.has(id)).slice(0, MAX) : [];
    } catch { return []; }
  }
  function importBest10() {
    const sel = [];
    best10Ids().forEach((id) => sel.push({ id, pos: freePos(sel) }));
    state.sel = sel;
    save();
    paintSelection();
    toast('ベスト10から' + sel.length + '本を読みこみました');
  }

  function paintSelection() {
    cards.forEach((c, id) => {
      const idx = orderOf(id);
      const on = idx >= 0;
      if (on !== c.el.classList.contains('on')) {
        c.el.classList.toggle('on', on);
        c.el.setAttribute('aria-pressed', String(on));
      }
      if (on) c.badge.textContent = idx + 1;
    });
    const n = state.sel.length;
    $('count-n').textContent = n;
    $('next-role').textContent = n < MAX ? 'つぎのバッターは ' + (n + 1) + '番・' + ROLES[n] : 'スタメンがそろいました！';
    [...$('dots').children].forEach((d, i) => {
      d.classList.toggle('on', i < n);
      d.classList.toggle('next', i === n);
      d.style.backgroundImage = i < n ? 'url("' + thumbUrl(state.sel[i].id) + '")' : '';
    });
    $('import').hidden = n > 0 || !best10Ids().length;
    paintNav();
  }

  function applyFilter() {
    let shown = 0;
    cards.forEach((c) => {
      const ok = (month === 'all' || c.v.month === month) && (!query || c.lower.includes(query));
      c.el.hidden = !ok;
      if (ok) shown++;
    });
    $('empty').hidden = shown > 0;
  }

  /* ---------- 2. ならべる ---------- */
  const ICON_UP = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  const ICON_DOWN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const ICON_X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function renderRank() {
    const f = document.createDocumentFragment();
    state.sel.forEach((p, i) => {
      const v = byId.get(p.id), no = (i + 1) + '番';
      const li = document.createElement('li');
      li.className = 'row lineup';
      const n = document.createElement('span');
      n.className = 'r-n'; n.textContent = i + 1;
      const img = document.createElement('img');
      img.className = 'r-thumb'; img.alt = ''; img.width = 80; img.height = 45; img.src = thumbUrl(p.id);
      img.onerror = () => { img.style.visibility = 'hidden'; };
      const main = document.createElement('span');
      main.className = 'r-main';
      const role = document.createElement('span');
      role.className = 'r-role'; role.textContent = ROLES[i];
      const t = document.createElement('span');
      t.className = 'r-title'; t.textContent = v.title;
      main.append(role, t);
      const sel = document.createElement('button');
      sel.type = 'button'; sel.className = 'r-pos'; sel.dataset.i = i;
      const name = posInfo(p.pos)[1];
      sel.setAttribute('aria-label', no + 'のポジションを変える（いまは' + name + '）');
      const k = document.createElement('b');
      k.textContent = p.pos;
      const nm = document.createElement('span');
      nm.textContent = name;
      sel.append(k, nm);
      const btns = document.createElement('span');
      btns.className = 'r-btns';
      btns.innerHTML =
        '<button type="button" class="icon-btn" data-act="up" data-i="' + i + '" aria-label="' + no + 'をひとつ上へ"' + (i === 0 ? ' disabled' : '') + '>' + ICON_UP + '</button>' +
        '<button type="button" class="icon-btn" data-act="down" data-i="' + i + '" aria-label="' + no + 'をひとつ下へ"' + (i === state.sel.length - 1 ? ' disabled' : '') + '>' + ICON_DOWN + '</button>' +
        '<button type="button" class="icon-btn" data-act="del" data-i="' + i + '" aria-label="' + no + 'をはずす">' + ICON_X + '</button>';
      li.append(n, img, main, sel, btns);
      f.appendChild(li);
    });
    $('ranklist').replaceChildren(f);
  }

  // 作り直したあとも、キーボード操作の位置を保つ
  function refocus(selector) {
    const el = $('ranklist').querySelector(selector);
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }
  function onRankClick(e) {
    const pb = e.target.closest('.r-pos');
    if (pb) return openPos(Number(pb.dataset.i));
    const b = e.target.closest('button[data-act]');
    if (!b || b.disabled) return;
    const i = Number(b.dataset.i), s = state.sel, act = b.dataset.act;
    setUndo(null);
    const to = act === 'up' ? i - 1 : i + 1;
    if (act === 'del') s.splice(i, 1);
    else [s[to], s[i]] = [s[i], s[to]]; // 守備位置は動画についたまま、打順だけ入れかえる
    save();
    paintSelection();
    if (!s.length) return go('pick');
    renderRank();
    if (act !== 'del') refocus('button[data-act="' + act + '"][data-i="' + to + '"]');
  }
  /* ポジションをえらぶ（グラウンドの図） */
  let posI = 0, posKey = '';
  function openPos(i) {
    posI = i;
    posKey = state.sel[i].pos;
    $('pos-title').textContent = (i + 1) + '番のポジション';
    $('pos-video').textContent = byId.get(state.sel[i].id).title;
    paintPos();
    $('pos-dialog').showModal();
  }
  function paintPos() {
    const f = document.createDocumentFragment();
    POS.forEach(([k, name, , x, y]) => {
      const who = state.sel.findIndex((p) => p.pos === k);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'spot' + (k === posKey ? ' on' : ''); b.dataset.pos = k;
      b.setAttribute('aria-pressed', String(k === posKey));
      b.style.left = x + '%'; b.style.top = y + '%';
      const nm = document.createElement('b');
      nm.textContent = name;
      const w = document.createElement('span');
      w.textContent = who < 0 ? 'あき' : 'いま' + (who + 1) + '番';
      b.append(nm, w);
      f.appendChild(b);
    });
    $('pos-field').replaceChildren(f);
    const [, name, desc] = posInfo(posKey), who = state.sel.findIndex((p) => p.pos === posKey);
    $('pos-name').textContent = name + '（' + posKey + '）';
    $('pos-desc').textContent = desc;
    $('pos-ok').textContent = who === posI ? 'このままにする' : who < 0 ? name + 'にする' : name + 'にする（' + (who + 1) + '番と交代）';
  }
  function onSpot(e) {
    const b = e.target.closest('.spot');
    if (!b) return;
    posKey = b.dataset.pos;
    paintPos();
    $('pos-field').querySelector('.spot.on').focus({ preventScroll: true });
  }
  // 同じ守備位置がかぶらないように、もとの人と交代する
  function applyPos() {
    const me = state.sel[posI], other = state.sel.find((p) => p.pos === posKey);
    $('pos-dialog').close();
    if (other === me) return;
    if (other) other.pos = me.pos;
    me.pos = posKey;
    setUndo(null);
    save();
    renderRank();
    refocus('.r-pos[data-i="' + posI + '"]');
  }

  /* おまかせ: 打順とポジションをまとめてシャッフル（ピッチャーは野球の定番どおり最後） */
  let undoSel = null;
  function setUndo(sel) {
    undoSel = sel;
    $('btn-undo').hidden = !sel;
  }
  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function autoLineup() {
    const before = state.sel;
    const pos = [...shuffle(POS_KEYS.filter((k) => k !== '投')), '投'];
    state.sel = shuffle(before).map((p, i) => ({ id: p.id, pos: pos[i] }));
    setUndo(undoSel || before); // 何回押しても、最初の並びにもどせる
    save();
    paintSelection();
    renderRank();
    toast('おまかせで決めました');
  }
  function undoAuto() {
    if (!undoSel) return;
    state.sel = undoSel;
    setUndo(null);
    save();
    paintSelection();
    renderRank();
    $('btn-auto').focus({ preventScroll: true });
  }

  /* ---------- 3. 画像 ---------- */
  const THEME = { bg: '#143A2C', headFg: '#FFF8E7', headSub: '#B9D3C4', card: '#0C261D', cardFg: '#FFF8E7', posBg: '#24523F', posFg: '#FFF8E7' };
  const ROUND = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';
  const SANS = '"Hiragino Sans","Yu Gothic UI","Noto Sans JP",system-ui,sans-serif';
  const imgCache = new Map();
  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    if (!imgCache.has(src)) {
      imgCache.set(src, new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = src;
      }));
    }
    return imgCache.get(src);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
  }
  function cover(ctx, im, x, y, w, h, r, tone) {
    ctx.save();
    rr(ctx, x, y, w, h, r); ctx.clip();
    ctx.fillStyle = tone; ctx.fillRect(x, y, w, h);
    if (im) {
      const s = Math.max(w / im.width, h / im.height);
      const dw = im.width * s, dh = im.height * s;
      ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }
    ctx.restore();
  }
  function wrap(ctx, text, maxW, maxLines) {
    const lines = [];
    let line = '';
    const chars = [...text];
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (line && ctx.measureText(line + ch).width > maxW) {
        if (lines.length === maxLines - 1) {
          while (line && ctx.measureText(line + '…').width > maxW) line = [...line].slice(0, -1).join('');
          lines.push(line + '…');
          return lines;
        }
        lines.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }
  function text(ctx, lines, x, y, lh) {
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  }
  function badge(ctx, t, cx, cy, r, label, fontPx, ringColor) {
    ctx.beginPath(); ctx.arc(cx, cy, r + (ringColor ? 5 : 0), 0, Math.PI * 2);
    ctx.fillStyle = ringColor || t.badgeBg; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = t.badgeBg; ctx.fill();
    ctx.fillStyle = t.badgeFg; ctx.font = '900 ' + fontPx + 'px ' + ROUND;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(label), cx, cy + fontPx * 0.04);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  function center(ctx, label, cx, cy, font, color) {
    ctx.font = font; ctx.fillStyle = color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  // スタメン表
  function drawList(ctx, t, items, P, CW) {
    const rh = 104, gap = 10;
    items.forEach((it, i) => {
      const y = 236 + i * (rh + gap), mid = y + rh / 2, light = i % 2 === 1, fg = light ? STRIPES[1][1] : t.cardFg;
      rr(ctx, P, y, CW, rh, 24); ctx.fillStyle = light ? STRIPES[1][0] : t.card; ctx.fill();
      center(ctx, String(i + 1), P + 48, mid + 2, '900 50px ' + ROUND, fg);
      rr(ctx, P + 90, mid - 31, 62, 62, 16); ctx.fillStyle = t.posBg; ctx.fill();
      center(ctx, it.pos, P + 121, mid + 2, '900 34px ' + ROUND, t.posFg);
      cover(ctx, it.im, P + 166, y + 5, 167, 94, 12, it.tone);
      ctx.fillStyle = fg; ctx.font = '700 28px ' + SANS;
      const ls = wrap(ctx, it.v.title, CW - 352 - 22, 2);
      text(ctx, ls, P + 352, mid + 10 - (ls.length - 1) * 19, 38);
    });
  }

  // 横長の右側: 電光掲示板
  // 動画名の行: 緑と薄緑を交互に [背景, 文字]
  const STRIPES = [['#143A2C', '#FFFFFF'], ['#86B565', '#10291F']];
  const LED = { panel: '#050807', tile: '#131A17', on: '#FFC72E', white: '#F4F6EE', dim: '#8FA39A', off: '#4C5752' };
  // 文字の上に細かい格子をかぶせて、電球の粒が並んでいるように見せる
  function ledGrid(ctx, x, y, w, h, color, columnsOnly) {
    ctx.save();
    ctx.globalAlpha = 0.5; ctx.fillStyle = color;
    for (let gx = x; gx < x + w; gx += 5) ctx.fillRect(gx, y, 1.5, h);
    if (!columnsOnly) for (let gy = y; gy < y + h; gy += 5) ctx.fillRect(x, gy, w, 1.5);
    ctx.restore();
  }
  function ledTile(ctx, x, y, w, h, label, px, color, bg, columnsOnly) {
    ctx.fillStyle = bg || LED.tile; ctx.fillRect(x, y, w, h);
    center(ctx, label, x + w / 2, y + h / 2 + 2, '900 ' + px + 'px ' + SANS, color);
    ledGrid(ctx, x, y, w, h, bg || LED.tile, columnsOnly);
  }
  function drawBoard(ctx, t, items, heading, X, W) {
    const panel = (y, h) => {
      rr(ctx, X, y, W, h, 12); ctx.fillStyle = LED.panel; ctx.fill();
      ctx.strokeStyle = '#59655F'; ctx.lineWidth = 3; ctx.stroke();
    };
    // 見出し
    panel(37, 122);
    ctx.fillStyle = LED.dim; ctx.font = '700 22px ' + SANS;
    ctx.fillText('STARTING LINEUP 2026', X + 22, 72);
    ctx.textAlign = 'right';
    ctx.fillText(wrap(ctx, (data.channel || {}).title || '', 400, 1)[0] || '', X + W - 22, 72);
    ctx.textAlign = 'left';
    let hs = 56;
    do { ctx.font = '900 ' + hs + 'px ' + SANS; hs -= 2; } while (hs > 30 && ctx.measureText(heading).width > W - 44);
    ctx.fillStyle = LED.on; ctx.fillText(heading, X + 22, 134);
    ledGrid(ctx, X + 10, 82, W - 20, 68, LED.panel);

    // 打順
    const top = 173, rh = 73, gap = 4;
    panel(top, 9 * (rh + gap) + 12);
    items.forEach((it, i) => {
      const y = top + 8 + i * (rh + gap);
      ledTile(ctx, X + 8, y, 66, rh, String(i + 1), 50, LED.on);
      ledTile(ctx, X + 78, y, 66, rh, it.pos, 42, LED.white, LED.tile, true); // 「一」「二」が消えないように縦の線だけ
      const [bg, fg] = STRIPES[i % 2];
      ctx.fillStyle = bg; ctx.fillRect(X + 148, y, W - 156, rh);
      ctx.fillStyle = fg; ctx.font = '700 27px ' + SANS;
      const ls = wrap(ctx, it.v.title, W - 156 - 28, 2);
      text(ctx, ls, X + 162, y + rh / 2 + 10 - (ls.length - 1) * 16.5, 33);
    });

    // 得点表: 何月の動画を何本えらんだか
    const sy = 892, n = 13, cw = (W - 16 - (n - 1) * 3) / n;
    panel(sy, 106);
    for (let m = 1; m <= n; m++) {
      const x = X + 8 + (m - 1) * (cw + 3), total = m === n;
      const c = total ? items.length : items.filter((it) => it.v.month === m).length;
      center(ctx, total ? '計' : m + '月', x + cw / 2, sy + 22, '700 20px ' + SANS, total ? LED.white : LED.dim);
      ledTile(ctx, x, sy + 38, cw, 60, String(c), 42, total ? '#17130A' : c ? LED.on : LED.off, total && LED.on);
    }

    // いちばん下: ニックネーム・ランプ・ツール名
    ctx.fillStyle = t.headSub; ctx.font = '700 24px ' + SANS;
    if (state.author) ctx.fillText(wrap(ctx, '監督：' + state.author, 340, 1)[0], X, 1034);
    ctx.textAlign = 'right'; ctx.fillText('打線メーカー', X + W, 1034); ctx.textAlign = 'left';
    const lx = X + 358;
    rr(ctx, lx, 1007, 254, 38, 8); ctx.fillStyle = LED.panel; ctx.fill();
    let px = lx + 20;
    [['B', 3, '#3DDC6B'], ['S', 2, '#FFD233'], ['O', 2, '#FF4B3E']].forEach(([k, cnt, color]) => {
      center(ctx, k, px, 1027, '900 20px ' + SANS, LED.white);
      px += 21;
      for (let q = 0; q < cnt; q++) {
        ctx.beginPath(); ctx.arc(px, 1026, 8, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
        px += 21;
      }
      px += 7;
    });
  }

  // グラウンド図（names が false のときは動画名なしで、サムネイルを大きく）
  const SPOTS = { 左: [186, 384], 中: [540, 350], 右: [894, 384], 遊: [416, 594], 二: [664, 594], 三: [174, 814], 一: [906, 814], 投: [540, 830], 捕: [540, 1118] };
  // 横長用（サムネイルが大きいので間隔を広めに）
  const BIG_SPOTS = { 左: [212, 366], 中: [540, 342], 右: [868, 366], 遊: [372, 572], 二: [708, 572], 三: [212, 786], 一: [868, 786], 投: [540, 806], 捕: [540, 1112] };
  function drawField(ctx, t, items, names) {
    const X = 28, Y = 236, FW = 1024, FH = 1010, hx = 540, hy = 1190, d = 330;
    const diamond = (cy, r) => {
      ctx.beginPath(); ctx.moveTo(hx, cy + r); ctx.lineTo(hx + r, cy); ctx.lineTo(hx, cy - r); ctx.lineTo(hx - r, cy); ctx.closePath();
    };
    ctx.save();
    rr(ctx, X, Y, FW, FH, names ? 40 : 14); ctx.clip();
    ctx.fillStyle = '#2F7A4D'; ctx.fillRect(X, Y, FW, FH);
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 1100, hy - 1100); ctx.lineTo(hx - 1100, hy - 1100); ctx.closePath();
    ctx.fillStyle = '#3F9460'; ctx.fill();
    ctx.fillStyle = '#C98F5A';
    diamond(hy - d, d + 34); ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3F9460'; diamond(hy - d, d - 60); ctx.fill();
    ctx.fillStyle = '#C98F5A'; ctx.beginPath(); ctx.arc(hx, hy - d, 60, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(hx - 1100, hy - 1100); ctx.lineTo(hx, hy); ctx.lineTo(hx + 1100, hy - 1100); ctx.stroke();
    ctx.restore();
    if (!names) { // 大型ビジョンの枠
      rr(ctx, X, Y, FW, FH, 14); ctx.strokeStyle = LED.panel; ctx.lineWidth = 14; ctx.stroke();
      rr(ctx, X - 7, Y - 7, FW + 14, FH + 14, 18); ctx.strokeStyle = '#59655F'; ctx.lineWidth = 3; ctx.stroke();
    }

    const w = names ? 236 : 300, th = names ? 133 : 169, h = names ? 200 : 175;
    const spots = names ? SPOTS : BIG_SPOTS;
    items.forEach((it, i) => {
      const [cx, cy] = spots[it.pos], x = cx - w / 2, y = cy - h / 2;
      rr(ctx, x, y, w, h, 18); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      cover(ctx, it.im, x + 7, y + 7, w - 14, th - 8, 12, it.tone);
      rr(ctx, x + w - 53, y + th - 48, 42, 42, 10); ctx.fillStyle = '#2B2414'; ctx.fill();
      center(ctx, it.pos, x + w - 32, y + th - 26, '900 25px ' + ROUND, '#FFFFFF');
      badge(ctx, { badgeBg: '#2B2414', badgeFg: '#FFD233' }, x + 25, y + 25, 23, i + 1, 27, '#FFFFFF');
      if (!names) return;
      ctx.fillStyle = '#2B2414'; ctx.font = '700 19px ' + SANS;
      const ls = wrap(ctx, it.v.title, w - 22, 2);
      text(ctx, ls, x + 11, y + th + 24 + (ls.length === 1 ? 12 : 0), 26);
    });
  }

  let drawToken = 0;
  let blobCache = null;
  async function draw() {
    const token = ++drawToken;
    blobCache = null;
    const cv = $('canvas'), ctx = cv.getContext('2d');
    const t = THEME;
    const items = state.sel.map((p, i) => ({ v: byId.get(p.id), pos: p.pos, tone: TONES[i % TONES.length] }));
    const heading = state.heading || '打線組んだ';
    const [imgs, icon] = await Promise.all([
      Promise.all(items.map((it) => loadImg(thumbUrl(it.v.id)))),
      loadImg((data.channel || {}).icon ? data.channel.icon : ''),
      fontReady(heading)
    ]);
    if (token !== drawToken) return; // あとから来た描画を優先
    items.forEach((it, i) => { it.im = imgs[i]; });
    const wide = state.layout === 'wide';
    const W = wide ? 1920 : 1080, H = wide ? 1080 : 1350;
    const P = 56, X = wide ? 40 : P, CW = wide ? 776 : W - P * 2; // X と CW: 文字のかたまりの左端と幅
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    cv.classList.toggle('wide', wide);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);

    if (wide) {
      ctx.save(); ctx.translate(828, -199); drawField(ctx, t, items, false); ctx.restore();
      drawBoard(ctx, t, items, heading, X, CW);
      return finish(cv, token);
    }

    // 見出し
    ctx.fillStyle = t.headSub; ctx.font = '700 24px ' + ROUND;
    ctx.fillText('STARTING LINEUP · 2026', X, P + 24);
    ctx.fillStyle = t.headFg;
    let hs = 60;
    ctx.font = '900 ' + hs + 'px ' + ROUND;
    while (hs > 34 && ctx.measureText(heading).width > CW) { hs -= 2; ctx.font = '900 ' + hs + 'px ' + ROUND; }
    ctx.fillText(heading, X, P + 100);
    const chY = P + 126;
    let chX = X;
    if (icon) { ctx.save(); ctx.beginPath(); ctx.arc(X + 18, chY + 18, 18, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(icon, X, chY, 36, 36); ctx.restore(); chX = X + 48; }
    ctx.fillStyle = t.headSub; ctx.font = '700 26px ' + SANS;
    ctx.fillText(wrap(ctx, (data.channel || {}).title || '', CW - 60, 1)[0] || '', chX, chY + 28);

    if (state.layout === 'field') drawField(ctx, t, items, true);
    else drawList(ctx, t, items, P, CW);

    // フッター
    ctx.fillStyle = t.headSub; ctx.font = '700 24px ' + SANS;
    if (state.author) ctx.fillText('監督：' + state.author, X, H - 48);
    ctx.font = '700 24px ' + ROUND; ctx.textAlign = 'right';
    ctx.fillText('打線メーカー', X + CW, H - 48);
    ctx.textAlign = 'left';
    return finish(cv, token);
  }
  // シェア用の画像を先に作っておく（押した瞬間に共有メニューを出すため）
  function finish(cv, token) {
    return new Promise((res) => cv.toBlob((b) => { if (token === drawToken) blobCache = b; res(); }, 'image/png'));
  }
  function fontReady(sample) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const s = sample + 'STARTINGLINEUP·0123456789打線メーカー' + POS_KEYS.join('');
    const p = Promise.all([document.fonts.load('900 60px "Zen Maru Gothic"', s), document.fonts.load('700 24px "Zen Maru Gothic"', s)]);
    return Promise.race([p, new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  }
  let raf = 0;
  function scheduleDraw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { draw(); });
  }
  function paintControls() {
    $('heading').value = state.heading;
    $('author').value = state.author;
    [...$('layouts').children].forEach((b) => { const on = b.dataset.layout === state.layout; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  }

  async function getBlob() {
    if (blobCache) return blobCache;
    await draw();
    return blobCache;
  }
  function download(blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = FILE_NAME;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const siteUrl = () => location.origin + location.pathname;
  const shareText = () => SHARE_TITLE + '\n#' + HASHTAG;
  const intentUrl = () => 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(shareText()) + '&url=' + encodeURIComponent(siteUrl());
  async function onSave() {
    const blob = await getBlob();
    if (blob) { download(blob); toast('画像を保存しました'); }
  }
  // スマホ: 画像と投稿文をそのまま共有メニューへ
  function shareFiles(blob) {
    if (!blob || !navigator.share || !navigator.canShare) return false;
    const file = new File([blob], FILE_NAME, { type: 'image/png' });
    if (!navigator.canShare({ files: [file] })) return false;
    const text = shareText() + '\n' + siteUrl();
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); // 文が消えたとき用の控え
    navigator.share({ files: [file], text }).catch(() => {});
    return true;
  }
  async function shareNative() {
    if (!shareFiles(blobCache)) {
      const blob = await getBlob();
      if (!shareFiles(blob)) try { await navigator.share({ text: shareText() + '\n' + siteUrl() }); } catch { /* キャンセル */ }
    }
  }
  // PC: 画像をコピー → 投稿画面を開くボタンを出す
  async function openXDialog() {
    const blob = await getBlob();
    let copied = false;
    if (blob && navigator.clipboard && window.ClipboardItem) {
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); copied = true; } catch { /* 下で保存に切りかえ */ }
    }
    if (!copied && blob) download(blob);
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    $('x-step1').textContent = copied ? '画像をコピーしました' : '画像を保存しました';
    $('x-step2').innerHTML = copied
      ? '投稿画面がひらいたら <kbd>' + (mac ? '⌘' : 'Ctrl') + '</kbd> + <kbd>V</kbd> で画像を貼りつけ'
      : '投稿画面がひらいたら、保存した画像を添付';
    $('x-text').textContent = shareText() + '\n' + siteUrl();
    $('x-open').href = intentUrl();
    const d = $('x-dialog');
    if (d.showModal) d.showModal(); else window.open(intentUrl(), '_blank', 'noopener');
  }
  function onX() {
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (coarse && shareFiles(blobCache)) return;
    if (coarse && navigator.share && !blobCache) return void shareNative();
    openXDialog();
  }
  async function onCopy() {
    try { await navigator.clipboard.writeText(siteUrl()); toast('リンクをコピーしました'); }
    catch { toast('コピーできませんでした'); }
  }

  // 「1（中）タイトル」の形のテキスト
  const lineupText = () => (state.heading || '打線組んだ') + '\n\n' +
    state.sel.map((p, i) => (i + 1) + '（' + p.pos + '）' + byId.get(p.id).title).join('\n');
  async function onCopyText() {
    try { await navigator.clipboard.writeText(lineupText()); toast('打線をテキストでコピーしました'); }
    catch { toast('コピーできませんでした'); }
  }

  /* ---------- 画面の切りかえ ---------- */
  function paintNav() {
    const n = state.sel.length, full = n === MAX, step = state.step;
    const can = { pick: true, rank: n > 0, image: full };
    document.querySelectorAll('.step').forEach((b) => {
      b.classList.toggle('on', b.dataset.step === step);
      b.disabled = !can[b.dataset.step];
      if (b.dataset.step === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    const next = $('btn-next'), back = $('btn-back');
    document.querySelector('.count').hidden = step !== 'pick';
    $('dots').hidden = step !== 'pick';
    back.hidden = step === 'pick';
    next.hidden = step === 'image';
    next.disabled = !full;
    next.textContent = !full ? 'あと' + (MAX - n) + '本' : step === 'pick' ? '打順をきめる' : '画像をつくる';
    back.textContent = step === 'image' ? '打順をなおす' : '動画をえらびなおす';
    $('bar').hidden = false;
  }
  function go(step) {
    if (!state.sel.length || (step === 'image' && state.sel.length < MAX)) step = 'pick';
    state.step = step;
    save();
    ['pick', 'rank', 'image'].forEach((s) => { $('view-' + s).hidden = s !== step; });
    if (step === 'rank') renderRank();
    if (step === 'image') { paintControls(); scheduleDraw(); }
    paintNav();
    window.scrollTo(0, 0);
  }

  /* ---------- 起動 ---------- */
  function bind() {
    $('grid').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) toggle(c.dataset.id); });
    $('months').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      month = b.dataset.month === 'all' ? 'all' : Number(b.dataset.month);
      [...$('months').children].forEach((x) => x.classList.toggle('on', x === b));
      applyFilter();
    });
    let qt;
    $('q').addEventListener('input', (e) => { clearTimeout(qt); qt = setTimeout(() => { query = e.target.value.trim().toLowerCase(); applyFilter(); }, 120); });
    $('ranklist').addEventListener('click', onRankClick);
    $('btn-auto').addEventListener('click', autoLineup);
    $('btn-undo').addEventListener('click', undoAuto);
    $('pos-field').addEventListener('click', onSpot);
    $('pos-ok').addEventListener('click', applyPos);
    $('pos-close').addEventListener('click', () => $('pos-dialog').close());
    $('pos-dialog').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
    $('import').addEventListener('click', importBest10);
    document.querySelector('.steps').addEventListener('click', (e) => { const b = e.target.closest('.step'); if (b && !b.disabled) go(b.dataset.step); });
    $('btn-next').addEventListener('click', () => go(state.step === 'pick' ? 'rank' : 'image'));
    $('btn-back').addEventListener('click', () => go(state.step === 'image' ? 'rank' : 'pick'));
    $('heading').addEventListener('input', (e) => { state.heading = e.target.value; save(); scheduleDraw(); });
    $('author').addEventListener('input', (e) => { state.author = e.target.value; save(); scheduleDraw(); });
    $('layouts').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; state.layout = b.dataset.layout; save(); paintControls(); scheduleDraw(); });
    $('btn-save').addEventListener('click', onSave);
    $('btn-x').addEventListener('click', onX);
    $('btn-copy').addEventListener('click', onCopy);
    $('btn-text').addEventListener('click', onCopyText);
    $('x-open').addEventListener('click', () => $('x-dialog').close());
    $('x-close').addEventListener('click', () => $('x-dialog').close());
    $('x-dialog').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
    if (navigator.share) { $('btn-share').hidden = false; $('btn-share').addEventListener('click', shareNative); }
  }

  async function init() {
    bind();
    try {
      const res = await fetch('data/videos.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
    } catch (err) {
      $('ch-name').textContent = '動画リストをよみこめませんでした';
      $('ch-meta').textContent = '時間をおいて、もう一度ひらいてみてください。';
      return;
    }
    data.videos.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)); // 1月から順に
    data.videos.forEach((v) => byId.set(v.id, v));
    state.sel = (state.sel || []).filter((p) => p && byId.has(p.id) && POS_KEYS.includes(p.pos)).slice(0, MAX); // 消えた動画は外す
    buildPick();
    paintSelection();
    go(state.step);
  }
  init();
})();
