/* ==========================================================
   塔罗馆 · 对话式占卜流程
   提问 → 分析回声 → 推荐张数 → 洗牌抽牌 → 思考时间 → 逐段回答 → 追问
   思考路径不展示，只展示阶段与延迟；回答必须贴着对方的原话。
   ========================================================== */
(function () {
  'use strict';
  var E = window.TarotEngine, RD = window.TarotRead, Art = window.CardArt;
  var QL = window.QuestionLab, PS = window.Psych, CP = window.Compose;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'; }); }
  function nl2p(s) { return String(s).split(/\n+/).map(function (x) { return x.trim() ? '<p>' + esc(x) + '</p>' : ''; }).join(''); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FAST = false;                       // 测试用：跳过所有等待
  function ms(n) { return FAST || reduce ? Math.min(n, 16) : n; }
  function sleep(n) { return new Promise(function (r) { setTimeout(r, ms(n)); }); }

  var ctx = { phase: 'idle', q: null, spread: null, result: null, reading: null, answer: null, daily: false, mounted: false };
  var chat, composer, askEl, sendEl, hintEl;

  /* ---------- 消息 ---------- */
  function bubble(who, html, cls) {
    var d = document.createElement('div');
    d.className = 'msg ' + who + (cls ? ' ' + cls : '');
    d.innerHTML = '<div class="msg__b">' + html + '</div>';
    chat.appendChild(d);
    scroll();
    return d;
  }
  function bot(html, cls) { return bubble('bot', html, cls); }
  function me(text) { return bubble('me', '<p>' + esc(text) + '</p>'); }
  function scroll() { var c = chat; if (c && c.scrollTo) c.scrollTo({ top: c.scrollHeight, behavior: reduce ? 'auto' : 'smooth' }); else window.scrollTo(0, document.body.scrollHeight); }

  /* 打字机（只用在开头与短消息） */
  function typeInto(el, text, speed) {
    return new Promise(function (done) {
      if (FAST || reduce) { el.innerHTML = nl2p(text); done(); return; }
      var i = 0, step = Math.max(1, Math.round(text.length / 90));
      (function tick() {
        i = Math.min(text.length, i + step);
        el.innerHTML = nl2p(text.slice(0, i)) + '<span class="caret"></span>';
        scroll();
        if (i < text.length) setTimeout(tick, speed || 18); else { el.innerHTML = nl2p(text); done(); }
      })();
    });
  }

  /* 思考阶段：只显示阶段名与转圈，不显示路径 */
  function think(stages) {
    return new Promise(function (done) {
      var box = document.createElement('div');
      box.className = 'msg bot thinking';
      box.innerHTML = '<div class="msg__b"><span class="spin"></span><span class="th-txt"></span></div>';
      chat.appendChild(box);
      var i = 0;
      (function next() {
        if (i >= stages.length) { box.remove(); done(); return; }
        $('.th-txt', box).textContent = stages[i][0];
        scroll();
        setTimeout(function () { i++; next(); }, ms(stages[i][1]));
      })();
    });
  }

  /* ---------- 开场 ---------- */
  function greeting(daily) {
    chat.innerHTML = '';
    if (daily) {
      bot('<p class="hi">今天的牌已经洗好了。</p><p>每日一牌不做预测，它是一面镜子：提醒你今天用什么状态过日子。抽一张，然后晚上回来看看它对应上了什么。</p>');
      quick(['抽今天的一张牌']);
    } else {
      bot('<p class="hi">你想问什么？</p>' +
        '<p>写清楚一点会更好用：谁、什么事、你想知道的角度。<br>比如「接下来三个月，我该怎么推进这段关系」「这个 offer 该不该接」「我最近为什么一直提不起劲」。</p>' +
        '<p class="dim">我不会给你「一定会 / 一定不会」的答案，也不会替别人回答他心里的想法。涉及健康、法律、投资与心理困扰，我会请你找专业的人。</p>');
      quick(['接下来三个月，我该怎么推进这段关系？', '我手上两个 offer，该选哪一个？', '我最近很迷茫，不知道自己要什么', '这份工作还值得我继续投入吗？']);
    }
  }
  function quick(list) {
    var d = document.createElement('div');
    d.className = 'chips';
    d.innerHTML = list.map(function (t) { return '<button class="chip" type="button">' + esc(t) + '</button>'; }).join('');
    chat.appendChild(d);
    $$('.chip', d).forEach(function (b) { b.addEventListener('click', function () { d.remove(); send(b.textContent); }); });
    scroll();
  }

  /* ---------- 主流程 ---------- */
  function send(text) {
    text = String(text || '').trim();
    if (!text) return;
    if (ctx.phase === 'drawing') { toast('先把牌抽完'); return; }
    if (ctx.phase === 'thinking' || ctx.phase === 'answering') { toast('我正在回答上一个问题，稍等一下'); return; }
    if (ctx.answer && !ctx.daily) { ask(text); return; }   /* 已经有牌了 → 追问 */
    start(text);
  }
  function toast(m) { if (window.TarotApp) window.TarotApp.toast(m); }

  async function start(text) {
    me(text);
    askEl.value = '';
    setSend('…');
    ctx.phase = 'thinking';
    var q = QL.analyze(text);
    ctx.q = q;

    /* 危机优先 */
    if (q.crisis && q.crisis.level) {
      await think([['我在读你写的话', 900]]);
      var c = PS.crisis(q.crisis.level);
      bot(nl2p(c.join('\n\n')), 'crisis');
      ctx.phase = 'idle'; ctx.answer = null; setSend('继续问');
      logCrisis(q);
      return;
    }

    /* 1) 回声：让对方知道被听见了 */
    await think([['我在读你的问题', 700], ['看这是哪一类问题', 650]]);
    var dm = { love: '感情关系', work: '事业发展', study: '学业考试', money: '财务金钱', growth: '自我成长' }[q.domain] || '自我梳理';
    var echo = '我读到的是：一件关于<b>' + dm + '</b>的事';
    if (q.emotions.length) echo += '，里面有明显的<b>' + q.emotions.slice(0, 2).map(function (e) { return e.zh; }).join('与') + '</b>';
    if (q.keywords.length) echo += '；关键词是「' + q.keywords.slice(0, 3).join('、') + '」';
    echo += '。';
    if (q.type === 'thirdparty') echo += '<br><span class="dim">你想问的其实是另一个人的想法——这部分我不替他回答，我们看你能做的这一侧。</span>';
    if (q.type === 'yesno') echo += '<br><span class="dim">这是一个「会不会」的问题。我不会给你一个是或否，但我会告诉你趋势在哪一侧、哪一步能改变它。</span>';
    var b = bot('<p>' + echo + '</p>');

    /* 2) 推荐张数 */
    var rec = ctx.daily ? { count: 1, spreadId: 'daily', reason: '每日一牌只抽一张。' } : CP.recommend(q);
    ctx.rec = rec;
    await sleep(320);
    var pick = document.createElement('div');
    pick.className = 'pickrow';
    pick.innerHTML = '<p class="pickrow__why">' + esc(rec.reason) + '</p>' +
      '<div class="pickrow__b">' +
      (ctx.daily ? '' : [3, 5, 7].map(function (n) {
        return '<button class="pbtn' + (n === rec.count ? ' on' : '') + '" data-n="' + n + '">' + n + ' 张</button>';
      }).join('')) +
      '<button class="btn btn--pri" id="doShuffle">洗牌 ✶</button></div>';
    chat.appendChild(pick);
    scroll();
    $$('.pbtn', pick).forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.pbtn', pick).forEach(function (x) { x.classList.remove('on'); });
        btn.classList.add('on'); ctx.rec.count = +btn.dataset.n;
        ctx.rec.spreadId = ctx.rec.count === 7 ? 'q7' : ctx.rec.count === 5 ? 'q5' : 'q3';
      });
    });
    $('#doShuffle', pick).addEventListener('click', function () {
      b.classList.add('done'); pick.remove(); shufflePhase();
    });
    ctx.phase = 'idle';
    setSend('洗牌');
  }

  /* ---------- 洗牌与抽牌 ---------- */
  function shufflePhase() {
    ctx.phase = 'drawing';
    ctx.spread = E.getSpread(ctx.rec.spreadId);
    ctx.result = null; ctx.reading = null; ctx.answer = null;
    var n = ctx.spread.count;
    setSend('抽牌中');

    /* 洗牌动画 */
    var sh = document.createElement('div');
    sh.className = 'msg bot';
    sh.innerHTML = '<div class="msg__b"><div class="shufflebox"><div class="shufflestack">' +
      [0, 1, 2, 3, 4].map(function (i) { return '<span class="sc" style="--i:' + i + '">' + Art.back(i) + '</span>'; }).join('') +
      '</div><p class="shuffletxt">洗牌中…在心里把问题默念一次</p></div></div>';
    chat.appendChild(sh); scroll();

    setTimeout(function () {
      $('.shuffletxt', sh).textContent = '洗好了。凭直觉选 ' + n + ' 张，顺序就是它们在牌阵里的位置。';
      var deck = E.shuffle(E.deck, Math.random);
      ctx.deck = deck;
      ctx.picked = [];
      /* 扇形 */
      var fan = document.createElement('div');
      fan.className = 'fanbox';
      var N = Math.min(22, 22);
      for (var i = 0; i < N; i++) {
        (function (i) {
          var t = i - (N - 1) / 2, narrow = window.innerWidth < 820;
          var d = document.createElement('div');
          d.className = 'fc';
          d.style.transform = 'rotate(' + (t * (narrow ? 2.5 : 3.1)).toFixed(2) + 'deg) translate(' + (t * (narrow ? 12.5 : 15.5)).toFixed(1) + 'px,' + (Math.abs(t) * (narrow ? 1.7 : 2.8)).toFixed(1) + 'px)';
          d.style.zIndex = String(10 + i);
          d.innerHTML = Art.back(i);
          d.setAttribute('role', 'button');
          d.setAttribute('aria-label', '抽第 ' + (i + 1) + ' 张牌');
          d.addEventListener('click', function () { pickCard(d, fan, slots, n); });
          fan.appendChild(d);
        })(i);
      }
      /* 位置槽 */
      var slots = document.createElement('div');
      slots.className = 'slots slots-' + n;
      slots.innerHTML = ctx.spread.positions.map(function (p, i) {
        return '<div class="slot" data-i="' + i + '"><span class="slot__n">' + (i + 1) + '</span><span class="slot__l">' + esc(p.name) + '</span></div>';
      }).join('');
      var wrap = document.createElement('div');
      wrap.className = 'msg bot drawbox';
      wrap.innerHTML = '<div class="msg__b"></div>';
      $('.msg__b', wrap).appendChild(slots);
      $('.msg__b', wrap).appendChild(fan);
      chat.appendChild(wrap);
      scroll();
      ctx.fanWrap = wrap;
    }, ms(1800));
  }

  function pickCard(el, fan, slots, n) {
    if (el.classList.contains('gone') || el.classList.contains('sel')) return;
    if (ctx.picked.length >= n) { toast('已经选够 ' + n + ' 张了'); return; }
    el.classList.add('sel');
    var idx = ctx.picked.length;
    var entry = { pos: ctx.spread.positions[idx], card: ctx.deck[idx], reversed: Math.random() < (ctx.revRate == null ? 0.35 : ctx.revRate), drawnAt: idx };
    ctx.picked.push(entry);
    var slot = $('.slot[data-i="' + idx + '"]', slots);
    if (slot) {
      slot.classList.add('filled');
      slot.innerHTML = '<span class="slot__card">' + Art.back(idx) + '</span><span class="slot__l">' + esc(entry.pos.name) + '</span>';
    }
    setTimeout(function () { el.classList.add('gone'); }, 220);
    if (ctx.picked.length >= n) {
      setTimeout(function () { if (ctx.fanWrap) ctx.fanWrap.classList.add('done'); revealPhase(); }, 380);
    }
  }

  /* ---------- 翻牌 + 思考 + 回答 ---------- */
  async function revealPhase() {
    ctx.phase = 'thinking';
    setSend('…');
    ctx.result = { spread: ctx.spread, cards: ctx.picked, reverseRate: 0.35, ts: Date.now(), question: ctx.q.raw, domain: domainObj(ctx.q.domain) };
    ctx.reading = RD.interpret(ctx.result, ctx.result.domain);

    /* 翻牌：槽位逐张翻面 */
    var slots = $$('.slot', chat);
    for (var i = 0; i < slots.length; i++) {
      var e = ctx.picked[i];
      if (!e) break;
      var sc = $('.slot__card', slots[i]);
      if (sc) { sc.classList.add('flipping'); await sleep(240); sc.innerHTML = Art.face({ card: e.card, reversed: e.reversed }); sc.classList.add('faceup'); }
    }
    await sleep(300);

    /* 思考阶段（不展示路径） */
    await think([
      ['把你的问题和牌面放在一起看', 1100],
      ['看牌与牌之间的关系', 1000],
      ['想清楚哪一句对你有用', 1100],
      ['正在写回答', 800]
    ]);

    /* 回答 */
    var ans = CP.answer(ctx.q, ctx.reading);
    ctx.answer = ans;
    ctx.phase = 'answering';
    await renderAnswer(ans);
    ctx.phase = 'done';
    setSend('继续问');
    askEl.placeholder = '接着问：如果…／我该怎么开口／为什么我一直卡在这里';
  }

  function domainObj(id) {
    return window.DOMAINS.filter(function (d) { return d.id === id; })[0] || null;
  }

  async function renderAnswer(ans) {
    for (var i = 0; i < ans.sections.length; i++) {
      var s = ans.sections[i];
      var box = document.createElement('div');
      box.className = 'msg bot sec';
      var inner = '<div class="msg__b"><p class="sec__t">' + esc(s.title) + '</p><div class="sec__c"></div></div>';
      box.innerHTML = inner;
      chat.appendChild(box);
      var c = $('.sec__c', box);
      if (s.list && s.list.length) {
        c.innerHTML = '<ol class="acts">' + s.list.map(function (a) { return '<li><b>' + esc(a.tag) + '</b>' + esc(a.text) + '</li>'; }).join('') + '</ol>';
      } else if (i === 0) {
        await typeInto(c, s.text, 16);
      } else {
        c.innerHTML = nl2p(s.text);
      }
      box.classList.add('in');
      scroll();
      await sleep(i === 0 ? 260 : 420);
    }

    /* 牌面细节（折叠） */
    if (ans.cards && ans.cards.length) {
      var d = document.createElement('div');
      d.className = 'msg bot detailmsg';
      d.innerHTML = '<div class="msg__b"><button class="dtoggle" type="button">牌面细节（' + ans.cards.length + ' 张，点开看）</button><div class="dbody"></div></div>';
      chat.appendChild(d);
      var body = $('.dbody', d);
      body.innerHTML = ans.cards.map(function (c) {
        return '<div class="drow"><div class="drow__a">' + Art.face({ card: E.getCard(c.key), reversed: c.rev }) + '</div>' +
          '<div class="drow__t"><p class="drow__p">' + esc(c.n) + ' · ' + esc(c.pos) + '</p>' +
          '<h4>' + esc(c.zh) + ' <span class="' + (c.rev ? 'rv' : 'up2') + '">' + (c.rev ? '逆位' : '正位') + '</span></h4>' +
          '<p class="drow__ask">这一位回答：' + esc(c.ask) + '</p>' +
          '<p class="drow__x">' + esc(c.text) + '</p>' +
          (c.advice ? '<p class="drow__adv">建议：' + esc(c.advice) + '</p>' : '') + '</div></div>';
      }).join('');
      $('.dtoggle', d).addEventListener('click', function () { d.classList.toggle('open'); this.textContent = d.classList.contains('open') ? '牌面细节（收起）' : '牌面细节（' + ans.cards.length + ' 张，点开看）'; });
      scroll();
    }

    /* 边界 */
    if (ans.boundary && ans.boundary.length) {
      var bd = document.createElement('div');
      bd.className = 'msg bot bmsg';
      bd.innerHTML = '<div class="msg__b"><p class="sec__t">说明</p><ul>' + ans.boundary.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      chat.appendChild(bd);
    }

    /* 工具条 */
    var tools = document.createElement('div');
    tools.className = 'tools';
    tools.innerHTML = '<button class="tbtn" data-a="save">存入复盘</button><button class="tbtn" data-a="copy">复制回答</button>' +
      (ctx.daily ? '' : '<button class="tbtn" data-a="again">再占一次</button>');
    chat.appendChild(tools);
    $$('.tbtn', tools).forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.a === 'save') { saveSession(); toast('已存入复盘日志（只在这台电脑上）'); }
        if (b.dataset.a === 'copy') { copyAnswer(); }
        if (b.dataset.a === 'again') { reset(); }
      });
    });

    /* 追问建议 */
    if (ans.followups && ans.followups.length) {
      await sleep(200);
      quick(ans.followups);
    }
    scroll();
  }

  /* ---------- 追问 ---------- */
  async function ask(text) {
    me(text);
    askEl.value = '';
    setSend('…');
    ctx.phase = 'thinking';
    await think([['结合刚才那组牌看你的追问', 950], ['想清楚该用哪两张回答', 900]]);
    var ans = CP.followUp(text, { q: ctx.q, reading: ctx.reading });
    ctx.phase = 'answering';
    for (var i = 0; i < ans.sections.length; i++) {
      var s = ans.sections[i];
      var box = document.createElement('div');
      box.className = 'msg bot sec';
      box.innerHTML = '<div class="msg__b"><p class="sec__t">' + esc(s.title) + '</p><div class="sec__c"></div></div>';
      chat.appendChild(box);
      var c = $('.sec__c', box);
      if (s.list && s.list.length) c.innerHTML = '<ol class="acts">' + s.list.map(function (a) { return '<li><b>' + esc(a.tag) + '</b>' + esc(a.text) + '</li>'; }).join('') + '</ol>';
      else if (i === 0) await typeInto(c, s.text, 16);
      else c.innerHTML = nl2p(s.text);
      box.classList.add('in');
      scroll();
      await sleep(380);
    }
    ctx.lastFollow = { text: text, ans: ans };
    ctx.phase = 'done';
    setSend('继续问');
    if (ans.followups && ans.followups.length) quick(ans.followups);
  }

  /* ---------- 存档 / 复制 ---------- */
  var LOGKEY = 'tarot-journal-v1';
  function loadLog() { try { return JSON.parse(localStorage.getItem(LOGKEY) || '[]'); } catch (e) { return []; } }
  function saveLog(a) { try { localStorage.setItem(LOGKEY, JSON.stringify(a)); return true; } catch (e) { toast('本机存储已满，请先导出并清理旧记录'); return false; } }
  function answerText(ans) {
    var L = ['【塔罗馆 · 占卜记录】', '时间：' + new Date().toLocaleString('zh-CN'), '问题：' + ctx.q.raw, '牌阵：' + ctx.spread.zh + '（' + ctx.spread.count + ' 张）', ''];
    (ans.sections || []).forEach(function (s) {
      L.push('■ ' + s.title);
      if (s.list) s.list.forEach(function (a, i) { L.push((i + 1) + '. [' + a.tag + '] ' + a.text); });
      else L.push(s.text);
      L.push('');
    });
    L.push('■ 牌面');
    (ans.cards || []).forEach(function (c) { L.push(c.n + '. ' + c.pos + '：' + c.zh + (c.rev ? '（逆位）' : '（正位）')); });
    return L.join('\n');
  }
  function saveSession() {
    if (!ctx.answer || !ctx.q) return;
    var log = loadLog();
    log.unshift({
      id: 'r' + Date.now(), ts: Date.now(), question: ctx.q.raw,
      domain: (domainObj(ctx.q.domain) || {}).zh || '通用', spread: ctx.spread.zh, reverseRate: 0.35,
      cards: (ctx.answer.cards || []).map(function (c) { return { name: c.zh, rev: c.rev, pos: c.pos }; }),
      summary: (ctx.answer.sections[0] || {}).text || '', text: answerText(ctx.answer),
      emotions: (ctx.q.emotions || []).map(function (e) { return e.zh; }),
      outcome: '', accuracy: '', lesson: ''
    });
    saveLog(log);
  }
  function logCrisis(q) {
    var log = loadLog();
    log.unshift({ id: 'r' + Date.now(), ts: Date.now(), question: q.raw, domain: '危机转介', spread: '未抽牌', reverseRate: 0,
      cards: [], summary: '识别到风险关键词，已中止占卜并给出求助信息。', text: '本次未进行占卜。', outcome: '', accuracy: '', lesson: '' });
    saveLog(log);
  }
  function copyAnswer() {
    var txt = answerText(ctx.answer);
    function fb() {
      var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('已复制'); } catch (e) { toast('复制失败，请手动选取'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast('回答已复制'); }, fb); else fb();
  }

  /* ---------- 重开 ---------- */
  function reset() {
    ctx = { phase: 'idle', q: null, spread: null, result: null, reading: null, answer: null, daily: ctx.daily, mounted: true, revRate: ctx.revRate };
    greeting(ctx.daily);
    setSend(ctx.daily ? '抽一张' : '开始占卜');
    askEl.placeholder = ctx.daily ? '（每日一牌）' : '说说你想问的事…';
  }
  function setSend(t) { if (sendEl) sendEl.textContent = t; }

  /* ---------- 挂载 ---------- */
  function mount(daily) {
    chat = $('#chat'); composer = $('#composer');
    if (!chat) return;
    askEl = $('#ask'); sendEl = $('#sendBtn'); hintEl = $('#askHint');
    if (!ctx.mounted) {
      ctx.mounted = true;
      sendEl.addEventListener('click', function () { send(askEl.value); });
      askEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(askEl.value); } });
      var rv = $('#revPick');
      if (rv) rv.addEventListener('change', function () { ctx.revRate = parseFloat(this.value); });
      ctx.revRate = rv ? parseFloat(rv.value) : 0.35;
    }
    var wantDaily = !!daily;
    if (wantDaily !== ctx.daily || !chat.children.length) { ctx.daily = wantDaily; reset(); }
  }

  window.TarotChat = {
    mount: mount, send: send, reset: reset, ctx: ctx,
    setFast: function (v) { FAST = !!v; },
    daily: function () { mount(true); }
  };
})();
