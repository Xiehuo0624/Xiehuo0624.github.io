/* ===== INDEX PAGE ===== */
App.renderIndexNav();
App.I18n.init(App.INDEX_I18N);

/* easter egg */
document.getElementById('name-easter').addEventListener('click', () => alert('我爱你'));

/* ---- card stack interaction ---- */
(function(){
  const stack = document.getElementById('stack');
  let isAnimating = false;
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ANIM_MS = REDUCED_MOTION ? 0 : 300;   // 减少动态偏好下不保留动画计时
  let reindexPending = false;

  /* ---- shuffle card order：每个标签页首次随机，之后同一标签页内固定 ----
     （2026-10-27 改；此前是「每次页面加载都重洗」）

     为什么必须固定：中英切换**不是原地换文案** —— 首页英文在 `/`、中文在 `/zh/`
     （两份页面各自 `data-lang-fixed`，见 js/i18n.js 文件头与 scripts/gen-pages.mjs），
     点语言按钮是一次真正的文档导航。若每次都重洗，切一次语言卡片就重排一次，
     读者会以为点错了什么。

     做法：把这一次洗出的顺序（8 张卡片 data-project 的排列）写进 sessionStorage，
     之后（切语言、刷新、从作品页返回首页）**按这一份顺序重排**，不再随机。
     sessionStorage 的作用域就是「一个标签页」：关掉标签页再进来，顺序重新随机 ——
     保留「每次访问都是新排序」的初衷。**不用 localStorage**：那样随机一辈子只发生一次，
     2026-06-24 定的随机性就名存实亡了（作者 2026-10-27 选的范围）。
     不用「只存种子再算一遍」：增删卡片后同一颗种子会算出不同的排列，
     存排列本身才能把「顺序」这件事说清楚。

     存的排列与当前卡片集合对不上（增删了作品）时**重洗一次并覆盖**：
     不拿新卡片往旧顺序上凑，因为凑出来的位置带有偏置，而且读者看不出这是旧的。 */
  const ORDER_KEY = 'indexCardOrder';

  function randomOrder(n){
    /* Fisher-Yates；洗的是下标，DOM 重排在 applyOrder 里统一做 */
    const idx = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = idx[i]; idx[i] = idx[j]; idx[j] = t;
    }
    return idx;
  }

  /** 按给定的 id 顺序重排 #stack（appendChild 到末尾 = 视觉最上层） */
  function applyOrder(ids){
    const byId = new Map([...stack.children].map(c => [c.dataset.project, c]));
    ids.forEach(id => {
      const card = byId.get(id);
      if (card) stack.appendChild(card);
    });
  }

  /** 读回本标签页已有的顺序；读不到、或与当前卡片对不上，都返回 null */
  function savedOrder(ids){
    let raw = null;
    try { raw = sessionStorage.getItem(ORDER_KEY); } catch(e) { return null; }  // 隐私模式等：静默降级
    if (!raw) return null;
    try {
      const order = JSON.parse(raw);
      /* 必须恰好是当前这批卡片的排列：少一张（删了作品）、多一张/多一个未知 id
         （换了作品）都视为过期。集合比较不看先后，比较的是「有没有覆盖到」 */
      if (!Array.isArray(order) || order.length !== ids.length) return null;
      const given = new Set(order), mine = new Set(ids);
      if (given.size !== order.length) return null;
      return order.every(id => mine.has(id)) ? order : null;
    } catch(e) { return null; }
  }

  (function shuffle(){
    const ids = [...stack.children].map(c => c.dataset.project);
    /* 少于两张不必洗；有卡片没写 data-project（或 id 重复）时**整块跳过**，
       保留 HTML 里的书写顺序 —— 洗了也存不下来、下次也对不回来，宁可不洗 */
    if (ids.length < 2 || ids.some(id => !id) || new Set(ids).size !== ids.length) return;

    const order = savedOrder(ids);
    if (order) { applyOrder(order); return; }      // 本标签页已定过序：照旧

    const shuffled = randomOrder(ids.length).map(i => ids[i]);
    applyOrder(shuffled);
    try { sessionStorage.setItem(ORDER_KEY, JSON.stringify(shuffled)); } catch(e) {}
  })();

  function reindex(){
    const children = [...stack.children];
    const len = children.length;
    const isMobile = window.innerWidth <= 768;
    const maxSpreadX = isMobile ? 40 : 110;
    const maxSpreadY = isMobile ? 10 : 20;
    const maxStepX = isMobile ? 8 : 22;
    const maxStepY = isMobile ? 2 : 4;
    const stepX = len > 1 ? Math.min(maxStepX, maxSpreadX / (len - 1)) : maxStepX;
    const stepY = len > 1 ? Math.min(maxStepY, maxSpreadY / (len - 1)) : maxStepY;
    children.forEach((card, i) => {
      const fromTop = len - 1 - i;
      card.style.zIndex  = String(i + 1);
      card.style.transform = `translate(${fromTop * stepX}px, ${fromTop * stepY}px)`;
    });
  }

  reindex();

  /* 跨过 768px 断点或屏幕旋转后重算卡片间距；
     动画期间收到的事件会在动画收尾后补跑，避免最终布局停留在旧尺寸 */
  function requestReindex(){
    if (isAnimating) { reindexPending = true; return; }
    reindex();
  }
  window.addEventListener('resize', requestReindex);
  window.addEventListener('orientationchange', requestReindex);

  /* ---- 悬停上抬的暂停（作者 2026-12-09 定）----
     桌面端悬停上抬 6px 写在 css/index.css；这里只负责「按下与置顶动画期间先不生效」：
     指针一按下就挂 .is-lift-paused，视觉层先收回 6px；松手后等 click 决定要不要开始置顶，
     动画结束且指针仍停在卡片上时，CSS 的 :hover 会再抬起来。
     为什么延到下一拍：click 与 pointerup 是同一轮里先后到达的。若 pointerup 立刻放开，
     点下层卡片会在 FLIP 真正启动前闪一下「抬起又放下」（60ms 的过渡）。
     不把抬升写进 style.transform：卡片行内的 transform 归扇形排布与 FLIP 所有，
     视觉层 .card-inner 与命中盒 .card 是分开的两个元素（见 css/index.css）。 */
  let liftHeld = false;
  /* 置顶落定后，指针通常落在新顶层卡片之外（点的是露出的右边条／下边条，卡片却移到了左上）。
     此时若立刻恢复 hover，抬起来的会是旁边那张 —— 实测会出现「刚点的那张平着、后面那张翘起来」。
     所以落定后先保持平放，等下一次鼠标移动再恢复；若指针恰好还在新顶层卡片上则立即恢复。 */
  let liftSettling = false;
  let lastPointerX = null;
  let lastPointerY = null;
  function syncLiftPause(){
    stack.classList.toggle('is-lift-paused', liftHeld || liftSettling || isAnimating);
  }

  stack.addEventListener('pointerdown', e => {
    if(e.button !== 0) return;              // 右键不触发置顶，不必收起
    liftHeld = true;
    liftSettling = false;
    syncLiftPause();
  });

  document.addEventListener('pointermove', e => {
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    if(!liftSettling) return;
    liftSettling = false;
    syncLiftPause();
  });

  function releaseLiftHold(){
    liftHeld = false;
    /* click 在本轮事件里晚于 pointerup；延后一拍，让 click 先把 isAnimating 立起来 */
    setTimeout(syncLiftPause, 0);
  }
  document.addEventListener('pointerup', releaseLiftHold);
  document.addEventListener('pointercancel', releaseLiftHold);
  window.addEventListener('blur', () => { liftHeld = false; liftSettling = false; syncLiftPause(); });

  /* ---- 进入作品页的声音（作者 2026-12-09 定）----
     首页自身不响：翻页、滚轮、方向键、点下层卡片置顶、悬停都不出声。
     只有点顶层卡片进作品页时，把作品 id 交给作品页；作品页加载后播该作品的进入声。 */

  /* ---- next / prev ---- */
  function nextCard(){
    if(isAnimating) return;
    if(stack.children.length <= 1) return;
    /* 下一张 = 此刻倒数第二张：动画把它顶上来的就是它 */
    isAnimating = true;

    const top = stack.lastElementChild;
    top.style.transition = `transform ${ANIM_MS}ms ease-out`;
    top.style.transform  = 'translateX(-100vw)';

    setTimeout(() => {
      top.style.transition = 'none';
      stack.prepend(top);
      const children = [...stack.children];
      children.forEach(c => c.style.transition = `transform ${ANIM_MS}ms ease-out`);
      reindex();
      setTimeout(() => {
        children.forEach(c => c.style.transition = 'none');
        isAnimating = false;
        syncLiftPause();
        if (reindexPending) { reindexPending = false; reindex(); }
      }, ANIM_MS);
    }, ANIM_MS);
  }

  function prevCard(){
    if(isAnimating) return;
    if(stack.children.length <= 1) return;
    /* 上一张 = 此刻最底下那张：它会被 append 到末尾成为顶层 */
    isAnimating = true;

    const bottom = stack.firstElementChild;
    bottom.style.transition = 'none';
    bottom.style.transform  = 'translateX(-100vw)';
    stack.append(bottom);
    const children = [...stack.children];
    void bottom.offsetHeight;
    children.forEach(c => c.style.transition = `transform ${ANIM_MS}ms ease-out`);
    reindex();
    setTimeout(() => {
      children.forEach(c => c.style.transition = 'none');
      isAnimating = false;
      syncLiftPause();
      if (reindexPending) { reindexPending = false; reindex(); }
    }, ANIM_MS);
  }

  /* ---- WHEEL ---- */
  let lastScrollTime = 0;
  let previousDelta  = 0;
  const COOLDOWN_MS  = 400;

  document.addEventListener('wheel', e => {
    e.preventDefault();
    if(isAnimating) return;

    const currentDelta = Math.max(Math.abs(e.deltaX), Math.abs(e.deltaY));
    const now = Date.now();

    if(now - lastScrollTime < COOLDOWN_MS){
      previousDelta = currentDelta;
      return;
    }

    const isSpike = currentDelta > 40 && (
      (now - lastScrollTime) >= 1000 ||
      currentDelta >= previousDelta
    );

    if(isSpike){
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX)
        ? e.deltaY : e.deltaX;
      if(delta > 0) nextCard();
      else          prevCard();
      lastScrollTime = now;
    }

    previousDelta = currentDelta;
  }, { passive: false });

  /* ---- SWIPE：触摸与鼠标共用的翻牌判定 ---- */
  const SWIPE_PX = 50;          // 翻牌阈值：主导轴位移不足 50px 一律不翻（防误触）

  function swipeBy(dx, dy){
    if(Math.abs(dx) < SWIPE_PX && Math.abs(dy) < SWIPE_PX) return;

    if(Math.abs(dx) >= Math.abs(dy)){
      if(dx < 0) nextCard();
      else       prevCard();
    } else {
      if(dy < 0) nextCard();
      else       prevCard();
    }
  }

  /* ---- TOUCH ---- */
  let touchStartX = 0;
  let touchStartY = 0;

  document.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    e.preventDefault();
  }, { passive: false });

  document.addEventListener('touchend', e => {
    if(isAnimating) return;
    swipeBy(e.changedTouches[0].clientX - touchStartX,
            e.changedTouches[0].clientY - touchStartY);
  }, { passive: true });

  /* ---- MOUSE DRAG（按住卡片拖动翻牌，与触摸同一套判定）----
     防误触三层：
     ① 只在卡片堆上起手，且只认左键 —— 页面别处的鼠标拖动是选字/拖链接，不该翻牌；
     ② 位移不足 ARM_PX 视为手抖，不进拖拽状态，click 照常派发（正常打开/翻页）；
     ③ 一旦进入拖拽状态，松手位移不足 SWIPE_PX 不翻牌，且紧随其后的一次 click
        一律丢弃 —— 否则「拖了一下但没到阈值」会顺手把顶层作品打开。 */
  const DRAG_ARM_PX = 8;
  let mouseDrag = null;         // {x, y, armed}：按下到松手之间的拖拽状态
  let suppressClick = false;    // 拖拽收尾的那次 click 不当作点击

  function endMouseDrag(){
    mouseDrag = null;
    stack.classList.remove('dragging');
  }

  stack.addEventListener('mousedown', e => {
    suppressClick = false;                    // 每次按下都重新计一次点击资格
    if(e.button !== 0 || isAnimating) return;
    mouseDrag = { x: e.clientX, y: e.clientY, armed: false };
  });

  document.addEventListener('mousemove', e => {
    if(!mouseDrag || mouseDrag.armed) return;
    if(Math.hypot(e.clientX - mouseDrag.x, e.clientY - mouseDrag.y) < DRAG_ARM_PX) return;
    mouseDrag.armed = true;
    stack.classList.add('dragging');          // 手势已识别：光标转抓取态（css/index.css）
  });

  document.addEventListener('mouseup', e => {
    if(!mouseDrag) return;
    const dx = e.clientX - mouseDrag.x;
    const dy = e.clientY - mouseDrag.y;
    const armed = mouseDrag.armed;
    endMouseDrag();
    if(!armed) return;                        // 没进拖拽 → click 走正常逻辑
    suppressClick = true;
    swipeBy(dx, dy);
  });

  /* 鼠标在窗口外松开时收不到 mouseup，兜底复位，避免光标卡在 grabbing */
  window.addEventListener('blur', endMouseDrag);

  /* ---- BRING TO TOP：点下层卡片 → 把它置顶（2026-10-09 立）----
     原先点下层卡片只是 nextCard() 翻一张，读不出「我点的是哪张」；现在把被点的那张
     直接提到顶层（移到 DOM 末尾 = 视觉最上层），其余卡片往后让一格。

     错峰「卡片优先」（作者在 tmp 里逐条比过七个候选后选定）：被点的这张立刻起步，
     其余卡片延后 STAGGER_MS 再让位 —— 点下去那一下的响应感属于你点的那张。

     FLIP 三步不能省：append 之后浏览器不把这次 transform 变化算作同一次过渡，
     直接放开过渡会**瞬移**（实测采样：被点卡片 82ms 还在 x=47.14，151ms 已是 0）。
     nextCard 没这问题，是因为它先把卡片移到屏幕外再重排，本来就该瞬间落位。 */
  const STAGGER_MS = REDUCED_MOTION ? 0 : 120;

  function bringToTop(card){
    if(isAnimating || card === stack.lastElementChild) return;
    isAnimating = true;
    syncLiftPause();

    const old = card.style.transform;                 /* 它此刻的扇形偏移 */
    [...stack.children].forEach(c => {
      if(c !== card) c.style.transition = `transform ${ANIM_MS}ms ease-out ${STAGGER_MS}ms`;
    });

    stack.append(card);                               /* 移到 DOM 末尾 = 视觉最上层 */
    reindex();

    if(old){
      card.style.transition = 'none';
      card.style.transform = old;
      void card.offsetHeight;                         /* 强制重排，让旧位置落定 */
      card.style.transition = `transform ${ANIM_MS}ms ease-out`;
      card.style.transform = 'translate(0px, 0px)';
    }

    setTimeout(() => {
      [...stack.children].forEach(c => c.style.transition = 'none');
      isAnimating = false;
      /* 用指针坐标对**命中盒**判断，不用 :hover：DOM 重排后 hover 链会滞后一拍，
         刚落定时它还可能挂在那张已经移走的卡片上（实测）。 */
      const t = stack.lastElementChild.getBoundingClientRect();
      liftSettling = !(lastPointerX !== null &&
        lastPointerX >= t.left && lastPointerX <= t.right &&
        lastPointerY >= t.top  && lastPointerY <= t.bottom);
      syncLiftPause();
      /* 动画期间跨过 768px 断点或屏幕旋转时补跑一次（与 nextCard 同一套） */
      if (reindexPending) { reindexPending = false; reindex(); }
    }, ANIM_MS + STAGGER_MS);
  }

  /* ---- 输入类型：同一台设备上「手指」与「鼠标」要分开对待（作者 2026-10-09 定）----
     ① 展签只在鼠标悬停时出现：手指按下就把 .touch-input 挂到 <html>（css/index.css 里一条
        规则把展签整块 display:none），鼠标一动再摘掉。**媒体查询做不到这件事** ——
        触屏笔记本的 any-pointer:fine 恒为真（它确实有鼠标），只有 pointerdown 的
        pointerType 分得清「这一下是手指还是鼠标」；DevTools 的手机模拟则靠宽度那道门。
     ② 点下层卡片置顶只给鼠标：触摸点击不再置顶，也**不翻牌** —— 手指划到一半的误触最
        容易被当成点击，不该顺手改动牌堆。点顶层卡片两边都进作品页（触摸端这是唯一的
        进入路径，不能动）。 */
  let lastPointerType = 'mouse';       // 程序化 click() 没有 pointerdown，按鼠标处理
  document.addEventListener('pointerdown', e => {
    lastPointerType = e.pointerType || 'mouse';
    document.documentElement.classList.toggle('touch-input', lastPointerType === 'touch');
  }, true);
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') document.documentElement.classList.remove('touch-input');
  }, true);

  /* ---- CLICK ----
     顶层卡片 → 进作品页；下层卡片 → 把它置顶（不再是「翻一张」，且**只对鼠标**）。
     拖拽收尾的那次 click 在第一行就被 suppressClick 丢弃，所以「拖过一下没到阈值」
     既不会打开作品页、也不会顺手置顶。 */
  stack.addEventListener('click', e => {
    if(suppressClick){ suppressClick = false; return; }   // 拖拽收尾的 click 丢弃
    const card = e.target.closest('.card');
    if(!card || isAnimating) return;
    if(card === stack.lastElementChild){
      /* 优先 data-project：目录式作品页地址，语言由 App.projectHref() 带上。
         data-href 是旧地址的留档 —— HTML 只缓存 600 秒而 JS 要缓存 4 小时，
         新旧混用期间拿到的可能仍是只写了 data-href 的那份 HTML；此时退回旧地址，
         而不是把 undefined 拼进 location（那会跳到字面量 "undefined"）。
         两层判空：函数缺失或两个属性都没有时，宁可不跳，也不跳错
         （新旧 JS 混用的成因见 js/nav.js 顶部注释）。 */
      const id = card.dataset.project;
      const href = (id && typeof App.projectHref === 'function')
        ? App.projectHref(id)
        : (typeof App.langHref === 'function')
          ? App.langHref(card.dataset.href)
          : card.dataset.href;
      /* 交给作品页：作品页加载后读这个标记，播放该作品的进入声。 */
      if (id) {
        try { sessionStorage.setItem('cardEntrySound', JSON.stringify({ id, ts: Date.now() })); } catch(err){}
      }
      if (href) window.location.href = href;
    } else if (lastPointerType !== 'touch') {
      bringToTop(card);                        /* 触摸点击不置顶（作者 2026-10-09 定） */
    }
  });

  /* ---- KEYBOARD ---- */
  document.addEventListener('keydown', e => {
    if(e.key === 'ArrowRight') nextCard();
    if(e.key === 'ArrowLeft')  prevCard();
  });
})();
