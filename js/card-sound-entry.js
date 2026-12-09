/* ===== 进入作品页的声音（2026-12-09 定）=====
 *
 * 首页不响：翻页、滚轮、方向键、点下层卡片置顶、悬停都不出声。
 * 只有「从首页点顶层卡片进入作品页」时，首页把作品 id 写进 sessionStorage，
 * 作品页加载后由本文件播放该作品的一段进入声（Spectral Dissector 7.2s，其余 2.5s）。
 *
 * 自动播放：新文档不继承上一个文档的 user activation，但同源点击导航后 Chrome
 * 实测可以正常 resume；若被拦，退回到页面第一次 pointerdown/keydown/touchend 补播。
 * 播完/离开页面立刻 close AudioContext，避免连看几件后上下文累积被浏览器卡住。
 *
 * 正式作品页由 scripts/gen-projects.mjs 从 project-template.html 生成；
 * 旧地址 project-template.html?project=<id> 也走同一份脚本，id 从 query 兜底读取。
 */
(function(){
  'use strict';

  let raw;
  try { raw = sessionStorage.getItem('cardEntrySound'); } catch(e){ return; }
  if (!raw) return;
  try { sessionStorage.removeItem('cardEntrySound'); } catch(e){}
  let data;
  try { data = JSON.parse(raw); } catch(e){ return; }
  if (!data || !data.id || !data.ts || Date.now() - data.ts > 8000) return;

  let id = document.documentElement.dataset.project;
  if (!id) {
    try { id = new URLSearchParams(location.search).get('project') || ''; } catch(e){ id = ''; }
  }
  if (id !== data.id) return;

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  const debug = { id: id, started: false, state: '', dur: 0, source: '' };
  const ctx = new AC();
  const src = '/audio/cards/' + id + '.mp3?v=2';
  debug.source = src;
  let started = false;
  let closed = false;

  function closeCtx(){
    if (closed) return;
    closed = true;
    try { ctx.close(); } catch(e){}
  }
  window.addEventListener('pagehide', closeCtx);

  function play(buf){
    if (started || !buf) return;
    started = true;
    const dur = Math.min(8.0, buf.duration);
    debug.dur = +dur.toFixed(3);
    debug.state = ctx.state;
    debug.started = true;
    const t0 = ctx.currentTime + 0.02;
    const g = ctx.createGain();
    const fadeOut = dur > 4 ? 0.60 : 0.30;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.80, t0 + 0.006);
    const hold = Math.max(0.01, dur - fadeOut);
    g.gain.setValueAtTime(0.80, t0 + hold);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(g); g.connect(ctx.destination);
    s.onended = closeCtx;
    s.start(t0, 0, dur);
    window.__entryDebug = { id: id, dur: dur, state: ctx.state, at: Date.now() };
    setTimeout(closeCtx, (dur + 1.2) * 1000);
  }

  function armFallback(buf){
    let armed = false;
    function once(){
      ctx.resume().then(function(){ if (ctx.state === 'running') play(buf); }).catch(function(){});
      window.removeEventListener('pointerdown', once, true);
      window.removeEventListener('keydown', once, true);
      window.removeEventListener('touchend', once, true);
    }
    if (armed) return;
    armed = true;
    window.addEventListener('pointerdown', once, true);
    window.addEventListener('keydown', once, true);
    window.addEventListener('touchend', once, true);
    setTimeout(function(){ if (ctx.state === 'running') play(buf); }, 500);
  }

  fetch(src).then(function(r){ return r.arrayBuffer(); })
    .then(function(ab){ return ctx.decodeAudioData(ab); })
    .then(function(buf){
      if (ctx.state === 'running') { play(buf); return; }
      ctx.resume().then(function(){ play(buf); }).catch(function(){ armFallback(buf); });
    })
    .catch(function(){});

  window.App = window.App || {};
  window.App.CardSoundEntry = { _debug: debug };
})();
