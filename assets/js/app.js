/* ==========================================================
   塔罗馆 · 应用层
   A: 路由 / 问卜设置 / 提问引导
   ========================================================== */
(function () {
  'use strict';
  var E = window.TarotEngine, R = window.TarotRead, Art = window.CardArt;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;';
    });
  }
  var toastT;
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function modal(html) { $('#modalBody').innerHTML = html; $('#modal').classList.add('on'); $('#modal').setAttribute('aria-hidden', 'false'); }
  function closeModal() { $('#modal').classList.remove('on'); $('#modal').setAttribute('aria-hidden', 'true'); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 路由 ---------- */
  var VIEWS = ['read', 'cards', 'spreads', 'learn', 'journal', 'ethics'];
  function route() {
    var h = (location.hash || '#/read').replace('#/', '');
    var daily = (h === 'daily');
    if (daily) h = 'read';
    if (VIEWS.indexOf(h) < 0) h = 'read';
    VIEWS.forEach(function (v) { var el = $('#view-' + v); if (el) el.classList.toggle('on', v === h); });
    $$('#nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === (daily ? 'daily' : h)); });
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    if (h === 'read' && window.TarotChat) window.TarotChat.mount(daily);
    if (h === 'cards') renderCards();
    if (h === 'spreads') renderSpreads();
    if (h === 'learn') renderLearn();
    if (h === 'journal') renderJournal();
    if (h === 'ethics') renderEthics();
  }

  /* ---------- 状态 ---------- */
  var state = { question: '', domain: null, spread: null, reverseRate: 0.35, deck: [], picked: [], result: null, reading: null };

  function show(id) {
    ['stage-setup', 'stage-draw', 'stage-result'].forEach(function (s) { $('#' + s).hidden = (s !== id); });
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }
  function syncSpread() {
    var s = E.getSpread($('#spreadSel').value);
    state.spread = s;
    $('#spreadNote').textContent = s.best + ' · 共 ' + s.count + ' 张';
    $('#posList').innerHTML = s.positions.map(function (p, i) {
      return '<i><b>' + (i + 1) + '</b> ' + esc(p.name) + '｜' + esc(p.ask) + '</i>';
    }).join('');
    var dn = $('#drawNeed'); if (dn) dn.textContent = s.count;
  }
  function syncDomain() {
    var id = $('#domainSel').value;
    state.domain = window.DOMAINS.filter(function (d) { return d.id === id; })[0] || null;
    $('#domainNote').textContent = state.domain ? state.domain.note : '不指定时，牌义按通用读法解释。';
  }

  /* ---------- 提问引导与边界确认 ---------- */
  function questionCoach() {
    var q = $('#qInput').value.trim();
    state.question = q;
    var h = $('#qHint'), tips = [];
    if (!q) { h.textContent = ''; return; }
    if (/(会不会|能不能|是不是|什么时候会|什么时候能|多久会)/.test(q)) tips.push('这是「是否/何时」式提问，牌面很难给确定答案。可以改成「我可以为它做什么」或「我需要看清什么」。');
    if (/(他|她|对方|前任|老公|老婆|男朋友|女朋友).{0,8}(心里|想法|会不会|到底|是不是|爱不爱)/.test(q)) tips.push('关于他人内心的问题本站不作断定。可以改成「在这段关系里我可以怎么做」「我需要放下什么」。');
    if (/(病|癌|手术|怀孕|流产|抑郁|自杀|吃药|治疗|症状)/.test(q)) tips.push('健康与心理议题不在塔罗范围内，请咨询医生或心理专业人士。');
    if (/(官司|起诉|离婚|判决|合同|赔偿|仲裁)/.test(q)) tips.push('法律事务请咨询律师，塔罗不能预测诉讼结果。');
    if (/(投资|股票|基金|买币|彩票|赌|借款给他)/.test(q)) tips.push('财务决策请咨询持牌专业人士，塔罗不构成投资建议。');
    if (/(死|去世|寿命|活多久)/.test(q)) tips.push('生死与寿命类问题不做占断。如果你正在经历痛苦，请联系信任的人或专业支持。');
    if (q.length < 6) tips.push('问题再具体一点：写清「谁、什么事、你想知道的角度」。');
    if (!tips.length) { h.textContent = '问题清楚了。洗牌时在心里默念它一次就好。'; h.style.color = 'var(--teal)'; return; }
    h.textContent = tips.join(' ');
    h.style.color = 'var(--rose)';
  }

  function initSetup() {
    var ds = $('#domainSel');
    if (!ds) return; /* 占卜厅已改为对话式（chat.js） */
    ds.innerHTML = '<option value="">不指定领域（通用读法）</option>' + window.DOMAINS.map(function (d) {
      return '<option value="' + d.id + '">' + esc(d.zh) + '</option>';
    }).join('');
    var ss = $('#spreadSel');
    ss.innerHTML = window.SPREADS.map(function (s) {
      return '<option value="' + s.id + '"' + (s.id === 'three-time' ? ' selected' : '') + '>' + esc(s.zh) + '（' + s.count + ' 张）</option>';
    }).join('');
    syncSpread(); syncDomain();
    ss.addEventListener('change', syncSpread);
    ds.addEventListener('change', syncDomain);
    $('#revSel').addEventListener('change', function () { state.reverseRate = parseFloat(this.value); });
    $('#qInput').addEventListener('input', questionCoach);
    $('#btnShuffle').addEventListener('click', function () { startDraw(false); });
    $('#btnQuick').addEventListener('click', function () {
      $('#spreadSel').value = 'three-time'; syncSpread();
      if (!$('#qInput').value.trim()) { $('#qInput').value = '此时此刻，我最需要看清的是什么？'; }
      questionCoach(); startDraw(false);
    });
    $('#btnReshuffle').addEventListener('click', function () { startDraw(true); });
    $('#btnBackSetup').addEventListener('click', function () { show('stage-setup'); });
    $('#btnReveal').addEventListener('click', reveal);
    $('#btnAgain').addEventListener('click', function () { state.picked = []; state.result = null; show('stage-setup'); });
    $('#btnSave').addEventListener('click', saveToJournal);
    $('#btnCopy').addEventListener('click', copyReading);
    $('#modalX').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  }

  /* ---------- 洗牌与扇形抽牌 ---------- */
  function startDraw(reshuffle) {
    if (!reshuffle && !state.question) {
      toast('先写一句你想问的（哪怕只是「我现在该注意什么」）');
      $('#qInput').focus(); return;
    }
    state.spread = E.getSpread($('#spreadSel').value);
    state.picked = [];
    state.deck = E.shuffle(E.deck, Math.random);
    var fan = $('#fan'), N = 22, narrow = window.innerWidth < 820;
    fan.innerHTML = '';
    for (var i = 0; i < N; i++) {
      var t = i - (N - 1) / 2;
      var d = document.createElement('div');
      d.className = 'fc'; d.dataset.i = i;
      var sp = narrow ? 6.0 : 7.2, lift = Math.abs(t) * (narrow ? 1.6 : 2.7);
      d.style.transform = 'rotate(' + (t * sp * 0.42).toFixed(2) + 'deg) translate(' + (t * sp * 2.1).toFixed(1) + 'px,' + lift.toFixed(1) + 'px)';
      d.style.zIndex = String(10 + i);
      d.innerHTML = Art.back(i);
      d.title = '第 ' + (i + 1) + ' 张';
      d.setAttribute('role', 'button');
      d.setAttribute('aria-label', '抽第 ' + (i + 1) + ' 张牌');
      d.addEventListener('click', onPick);
      fan.appendChild(d);
    }
    $('#picked').innerHTML = '';
    $('#btnReveal').disabled = true;
    $('#drawNeed').textContent = state.spread.count;
    $('#drawTitle').innerHTML = '从牌堆里选出 <span id="drawNeed">' + state.spread.count + '</span> 张';
    $('#drawHint').textContent = '心里想着「' + (state.question || '此刻的我') + '」，依次点选 ' + state.spread.count + ' 张。选中的牌会按顺序落到下方对应的位置。';
    show('stage-draw');
  }

  function onPick(ev) {
    var el = ev.currentTarget;
    if (el.classList.contains('gone') || el.classList.contains('sel')) return;
    if (state.picked.length >= state.spread.count) { toast('已经选够 ' + state.spread.count + ' 张，点「翻开已选的牌」'); return; }
    el.classList.add('sel');
    var idx = state.picked.length;
    var entry = { pos: state.spread.positions[idx], card: state.deck[idx], reversed: Math.random() < state.reverseRate, drawnAt: idx };
    state.picked.push(entry);
    var pk = document.createElement('div');
    pk.className = 'pk'; pk.dataset.i = idx;
    pk.innerHTML = Art.back(idx) + '<p style="margin-top:6px;font-size:11px;color:var(--dim2);text-align:center">' + esc(entry.pos.name) + '</p>';
    $('#picked').appendChild(pk);
    setTimeout(function () { el.classList.add('gone'); }, 240);
    if (state.picked.length >= state.spread.count) $('#btnReveal').disabled = false;
    $('#drawHint').textContent = '已选 ' + state.picked.length + ' / ' + state.spread.count + ' 张。' + (state.picked.length >= state.spread.count ? '可以翻开了。' : '继续选下一张。');
  }

  /* ---------- 翻牌与解读 ---------- */
  function reveal() {
    if (state.picked.length < state.spread.count) { toast('还差 ' + (state.spread.count - state.picked.length) + ' 张'); return; }
    state.result = {
      spread: state.spread, cards: state.picked, reverseRate: state.reverseRate,
      ts: Date.now(), question: state.question, domain: state.domain
    };
    state.reading = R.interpret(state.result, state.domain);
    renderReading();
    show('stage-result');
    $$('.pc__art').forEach(function (a, i) {
      var card = state.result.cards[i].card, rev = state.result.cards[i].reversed;
      a.innerHTML = Art.back(i);
      setTimeout(function () {
        a.style.transition = 'transform .22s ease-in'; a.style.transform = 'rotateY(90deg)';
        setTimeout(function () {
          a.innerHTML = Art.face({ card: card, reversed: rev });
          a.style.transform = 'rotateY(0deg)';
        }, reduce ? 0 : 220);
      }, reduce ? 0 : 180 + i * 140);
    });
    var first = $('.pc'); if (first) togglePc(first, true);
  }

  function togglePc(pc, open) {
    var body = $('.pc__body', pc); if (!body) return;
    pc.classList.toggle('open', open);
    var h = $('.pc__h', pc); if (h) h.setAttribute('aria-expanded', open ? 'true' : 'false');
    var inner = body.firstElementChild, ht = (inner ? inner.scrollHeight : 0) + 40;
    clearTimeout(body._t);
    if (open) {
      body.style.maxHeight = ht + 'px';
      body._t = setTimeout(function () { if (pc.classList.contains('open')) body.style.maxHeight = 'none'; }, reduce ? 0 : 560);
    } else { body.style.maxHeight = ht + 'px'; void body.offsetHeight; body.style.maxHeight = '0px'; }
  }

  function renderReading() {
    var rd = state.reading, sp = state.spread;
    $('#rTitle').textContent = sp.zh;
    $('#rQuestion').textContent = (state.question ? '「' + state.question + '」' : '') + (state.domain ? ' · ' + state.domain.zh : '') + (state.question || state.domain ? '' : '未指定问题与领域');
    $('#rSummary').innerHTML = '<h4 style="font-family:var(--mono);font-size:10px;letter-spacing:.2em;color:var(--gold);margin-bottom:9px">总纲</h4><p>' + esc(rd.whole.summary) + '</p>';

    $('#rCards').innerHTML = rd.positions.map(function (p, i) {
      var card = state.result.cards[i].card;
      var kind = card.arcana === 'major' ? '大阿卡纳' : (card.arcana === 'court' ? '宫廷牌' : '数字牌');
      var meta = ['<i>' + esc(kind) + '</i>', '<i>元素 ' + esc(card.el) + '</i>'];
      if (card.astro) meta.push('<i>' + esc(card.astro) + '</i>');
      if (card.suit) meta.push('<i>' + esc(E.SUITS[card.suit].zh) + ' · ' + esc(E.SUITS[card.suit].domain) + '</i>');
      if (card.num) meta.push('<i>' + esc(card.num.stage) + '阶段</i>');
      if (card.role) meta.push('<i>' + esc(window.COURT_ROLES[card.role].zh + ' · ' + window.COURT_ROLES[card.role].stage) + '</i>');
      (p.symbols || []).forEach(function (s) { meta.push('<i>' + esc(s) + '</i>'); });
      return '<article class="pc" data-i="' + i + '">' +
        '<div class="pc__h" role="button" tabindex="0" aria-expanded="false">' +
          '<div class="pc__art"></div>' +
          '<div class="pc__t"><p class="pc__p">' + esc((i + 1) + ' · ' + p.posName) + '</p>' +
            '<h3 class="pc__n">' + esc(p.zh) + ' <span class="pc__b ' + (p.reversed ? 'rev' : 'up') + '">' + (p.reversed ? '逆位' : '正位') + '</span> <em>' + esc(p.en) + '</em></h3>' +
            '<p class="pc__ask">这一位回答：' + esc(p.ask) + '</p></div>' +
          '<span class="pc__tog">+</span>' +
        '</div>' +
        '<div class="pc__body"><div class="pc__bodyin">' +
          '<p class="pc__txt">' + esc(p.text) + '</p>' +
          (p.advice ? '<p class="pc__adv"><b>这一张的建议</b>' + esc(p.advice) + '</p>' : '') +
          '<div class="pc__meta">' + meta.join('') + '</div>' +
          '<p class="pc__how"><b>这一位怎么读：</b>' + esc(p.how) + '<br><b>常见误读：</b>' + esc(p.trap) + '</p>' +
        '</div></div></article>';
    }).join('');

    $$('.pc').forEach(function (pc) {
      var h = $('.pc__h', pc);
      h.addEventListener('click', function () { togglePc(pc, !pc.classList.contains('open')); });
      h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePc(pc, !pc.classList.contains('open')); } });
    });

    var w = rd.whole;
    $('#rWhole').innerHTML = [
      ['元素分布', w.elements], ['花色集中', w.suit], ['逆位总览', w.reversed],
      ['数字与主题重复', w.numbers], ['人与角色', w.people], ['时间感', w.timing]
    ].map(function (b) { return '<div class="wp"><h4>' + esc(b[0]) + '</h4><p>' + esc(b[1]) + '</p></div>'; }).join('');

    $('#rAdvice').innerHTML = '<h4>可以执行的下一步</h4><ol>' + w.advice.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>';
    $('#rBoundary').innerHTML = '<h4>边界与说明</h4><ul>' + w.boundary.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
  }

  function readingText() {
    var rd = state.reading; if (!rd) return '';
    var L = [];
    L.push('【塔罗馆 · 解读记录】');
    L.push('时间：' + new Date(rd.result.ts).toLocaleString('zh-CN'));
    L.push('问题：' + (rd.result.question || '（未写）'));
    L.push('领域：' + (rd.domain ? rd.domain.zh : '通用') + '　牌阵：' + rd.result.spread.zh + '　逆位比例：' + Math.round(rd.result.reverseRate * 100) + '%');
    L.push('');
    L.push('■ 总纲'); L.push(rd.whole.summary); L.push('');
    rd.positions.forEach(function (p, i) {
      L.push('■ ' + (i + 1) + ' ' + p.posName + '：' + p.zh + (p.reversed ? '（逆位）' : '（正位）'));
      L.push(p.text);
      if (p.advice) L.push('建议：' + p.advice);
      L.push('');
    });
    L.push('■ 整体分析');
    L.push('元素：' + rd.whole.elements);
    L.push('花色：' + rd.whole.suit);
    L.push('逆位：' + rd.whole.reversed);
    L.push('数字：' + rd.whole.numbers);
    L.push('人物：' + rd.whole.people);
    L.push('时间感：' + rd.whole.timing);
    L.push('');
    L.push('■ 下一步');
    rd.whole.advice.forEach(function (a, i) { L.push((i + 1) + '. ' + a); });
    L.push('');
    L.push('■ 边界');
    rd.whole.boundary.forEach(function (b) { L.push('· ' + b); });
    return L.join('\n');
  }

  function copyReading() {
    var txt = readingText();
    function fb() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('解读已复制'); }
      catch (e) { modal('<h3>请手动复制</h3><textarea style="width:100%;min-height:240px">' + esc(txt) + '</textarea>'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast('解读已复制到剪贴板'); }, fb); else fb();
  }


  /* ---------- 复盘日志 ---------- */
  var LOGKEY = 'tarot-journal-v1';
  function loadLog() { try { return JSON.parse(localStorage.getItem(LOGKEY) || '[]'); } catch (e) { return []; } }
  function saveLog(a) { try { localStorage.setItem(LOGKEY, JSON.stringify(a)); return true; } catch (e) { toast('本机存储已满，请先导出并清理旧记录'); return false; } }
  function saveToJournal() {
    if (!state.reading) return;
    var rd = state.reading, log = loadLog();
    log.unshift({
      id: 'r' + Date.now(), ts: rd.result.ts, question: rd.result.question || '',
      domain: rd.domain ? rd.domain.zh : '通用', spread: rd.result.spread.zh, reverseRate: rd.result.reverseRate,
      cards: rd.positions.map(function (p) { return { name: p.zh, rev: p.reversed, pos: p.posName }; }),
      summary: rd.whole.summary, text: readingText(),
      outcome: '', accuracy: '', lesson: ''
    });
    if (saveLog(log)) toast('已存入复盘日志（只在这台电脑的浏览器里）');
  }
  function renderJournal() {
    var log = loadLog();
    $('#logCount').textContent = log.length ? ('共 ' + log.length + ' 次记录') : '';
    if (!log.length) {
      $('#logList').innerHTML = '<p class="empty">还没有记录。在占卜厅完成一次解读后，点「存入复盘日志」。<br>建议每次占问后写下：后来实际发生了什么、哪部分读准了、哪部分偏了、下次怎么调整。</p>';
    } else {
      $('#logList').innerHTML = log.map(function (it) {
        return '<article class="ji" data-id="' + it.id + '">' +
          '<div class="ji__h"><span class="ji__q">' + esc(it.question || '（未写问题）') + '</span>' +
          '<span class="ji__t">' + new Date(it.ts).toLocaleString('zh-CN') + ' · ' + esc(it.domain) + ' · ' + esc(it.spread) + '</span></div>' +
          '<div class="ji__cards">' + it.cards.map(function (c) { return '<i class="' + (c.rev ? 'rev' : '') + '">' + esc(c.pos) + '：' + esc(c.name) + (c.rev ? ' ↓' : '') + '</i>'; }).join('') + '</div>' +
          '<p style="margin-top:10px;font-size:13px;color:var(--dim);line-height:1.85">' + esc(it.summary) + '</p>' +
          '<div class="ji__f">' +
            '<label>后来实际发生了什么（回看时填写）</label><textarea rows="2" data-f="outcome">' + esc(it.outcome || '') + '</textarea>' +
            '<label>哪部分读准了 / 哪部分偏了</label><textarea rows="2" data-f="accuracy">' + esc(it.accuracy || '') + '</textarea>' +
            '<label>下次我要怎么调整解读方式</label><textarea rows="2" data-f="lesson">' + esc(it.lesson || '') + '</textarea>' +
          '</div>' +
          '<div class="ji__acts"><button class="btn" data-a="save">保存复盘</button><button class="btn" data-a="full">看完整解读</button><button class="btn btn--quiet" data-a="del">删除</button></div>' +
        '</article>';
      }).join('');
      $$('#logList .ji').forEach(function (ji) {
        var id = ji.dataset.id;
        $$('textarea', ji).forEach(function (ta) {
          ta.addEventListener('change', function () {
            var arr = loadLog(), it = arr.filter(function (x) { return x.id === id; })[0];
            if (it) { it[ta.dataset.f] = ta.value; saveLog(arr); toast('已保存'); }
          });
        });
        $$('button', ji).forEach(function (b) {
          b.addEventListener('click', function () {
            var arr = loadLog(), it = arr.filter(function (x) { return x.id === id; })[0];
            if (b.dataset.a === 'save') toast('复盘已保存');
            if (b.dataset.a === 'full' && it) modal('<h3>' + esc(it.spread) + ' · ' + esc(it.question || '（未写问题）') + '</h3><pre style="white-space:pre-wrap;font-family:var(--kai);font-size:13.5px;line-height:1.95;color:var(--dim)">' + esc(it.text) + '</pre>');
            if (b.dataset.a === 'del' && confirm('删除这条记录？')) { saveLog(arr.filter(function (x) { return x.id !== id; })); renderJournal(); }
          });
        });
      });
    }
    $('#btnExportLog').onclick = function () {
      var blob = new Blob([JSON.stringify(loadLog(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'tarot-journal.json';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('日志已导出（含你的问题、牌面与复盘）');
    };
    $('#btnClearLog').onclick = function () { if (confirm('清空本机所有复盘记录？此操作不可恢复。')) { localStorage.removeItem(LOGKEY); renderJournal(); } };
  }

  /* ---------- 牌义图鉴 ---------- */
  var cardFilter = { q: '', group: 'all' };
  function allEntries() {
    var out = [];
    window.MAJOR.forEach(function (c) { out.push(E.getCard(c.id)); });
    window.MINOR.forEach(function (c) { out.push(E.getCard(c.id)); });
    window.COURT.forEach(function (c) { out.push(E.getCard(c.id)); });
    return out;
  }
  function renderCards() {
    var f = $('#cardFilters');
    if (!f.children.length) {
      f.innerHTML = '<input type="search" id="cq" placeholder="搜索牌名或关键词，如「圣杯」「承诺」「逆位」" />' +
        ['all|全部 78', 'major|大阿卡纳 22', 'wands|权杖', 'cups|圣杯', 'swords|宝剑', 'pentacles|星币', 'court|宫廷牌 16'].map(function (o) {
          var p = o.split('|');
          return '<button class="chip' + (p[0] === 'all' ? ' on' : '') + '" data-g="' + p[0] + '">' + p[1] + '</button>';
        }).join('');
      $('#cq').addEventListener('input', function () { cardFilter.q = this.value.trim().toLowerCase(); drawGrid(); });
      $$('.chip', f).forEach(function (b) {
        b.addEventListener('click', function () {
          $$('.chip', f).forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on'); cardFilter.group = b.dataset.g; drawGrid();
        });
      });
    }
    drawGrid();
  }
  function matchGroup(c) {
    var g = cardFilter.group;
    if (g === 'all') return true;
    if (g === 'major') return c.arcana === 'major';
    if (g === 'court') return c.arcana === 'court';
    return c.suit === g;
  }
  function drawGrid() {
    var q = cardFilter.q;
    var list = allEntries().filter(function (c) {
      if (!matchGroup(c)) return false;
      if (!q) return true;
      var d = c.data;
      var hay = [c.zh, c.en, d.en, (d.keys || []).join(''), d.up, d.rev, d.love, d.work, d.money, d.study, d.growth, d.core, (d.symbols || []).join(''), d.person, d.stage].join(' ').toLowerCase();
      return hay.indexOf(q) > -1;
    });
    $('#cardGrid').innerHTML = list.length ? list.map(function (c) {
      return '<div class="gi" data-k="' + c.key + '" role="button" tabindex="0">' + Art.face({ card: c, reversed: false }) + '<p>' + esc(c.zh) + '</p></div>';
    }).join('') : '<p class="empty">没有匹配的牌。试试「圣杯」「权杖三」「死神」这类关键词。</p>';
    $$('#cardGrid .gi').forEach(function (g) {
      function open() { $$('#cardGrid .gi').forEach(function (x) { x.classList.remove('on'); }); g.classList.add('on'); showCard(g.dataset.k); }
      g.addEventListener('click', open);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    if (!list.length) $('#cardDetail').innerHTML = '';
  }
  function showCard(key) {
    var c = E.getCard(key); if (!c) return;
    var d = c.data, s = c.suit ? E.SUITS[c.suit] : null, role = c.role ? window.COURT_ROLES[c.role] : null;
    function sec(t, v) { return v ? '<div class="dsec"><h5>' + esc(t) + '</h5><p>' + esc(v) + '</p></div>' : ''; }
    var roman = c.arcana === 'major' ? ' · ' + (Art.ROMAN[c.n] || c.n) : '';
    var tags = ['<i>' + esc(c.arcana === 'major' ? '大阿卡纳' : c.arcana === 'court' ? '宫廷牌' : '数字牌') + '</i>', '<i>元素 ' + esc(c.el) + '</i>'];
    if (c.astro) tags.push('<i>' + esc(c.astro) + '</i>');
    if (s) tags.push('<i>' + esc(s.zh) + ' · ' + esc(s.domain) + '</i>');
    if (c.num) tags.push('<i>' + esc(c.num.stage) + '阶段</i>');
    if (role) tags.push('<i>' + esc(role.zh) + ' · ' + esc(role.stage) + '</i>');
    if (d.dignity) tags.push('<i>' + esc(d.dignity) + '</i>');
    (d.keys || []).forEach(function (k) { tags.push('<i>' + esc(k) + '</i>'); });
    var body = '';
    if (c.arcana === 'major') body += sec('核心课题', d.core) + sec('愚者之旅', d.stage);
    if (c.num) body += sec('数字阶段逻辑', c.num.logic);
    if (role) body += sec('角色定位', role.logic + '　可能代表：' + (d.person || role.person));
    body += sec('正位', d.up) + sec('逆位', d.rev);
    body += sec('感情', d.love) + sec('事业', d.work) + sec('学业', d.study) + sec('财务', d.money) + sec('自我成长', d.growth);
    if ((d.symbols || []).length) body += '<div class="dsec"><h5>牌面象征</h5><div class="dtags">' + d.symbols.map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + '</div></div>';
    body += sec('可执行建议', d.advice);
    body += sec('时间感', d.timing || (s ? s.timing : ''));
    if (s) body += sec('花色议题', s.domain + '。这一花色回答的核心问题是：「' + s.question + '」');
    $('#cardDetail').innerHTML = '<div class="dt"><div class="dt__art">' + Art.face({ card: c, reversed: false }) + '</div><div>' +
      '<h3>' + esc(c.zh) + '</h3><p class="en">' + esc(c.en) + roman + '</p>' +
      '<div class="dtags">' + tags.join('') + '</div>' + body + '</div></div>';
    var dv = $('#cardDetail');
    if (dv.scrollIntoView) dv.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  }

  /* ---------- 牌阵详解 ---------- */
  function renderSpreads() {
    $('#spreadList').innerHTML = window.SPREADS.map(function (s) {
      return '<article class="sp"><div class="sp__h"><h3>' + esc(s.zh) + '</h3><span>' + esc(s.en) + ' · ' + s.count + ' 张</span></div>' +
        '<p class="sp__best">' + esc(s.best) + '</p>' +
        '<p class="sp__note">' + esc(s.note) + '</p>' +
        '<div class="sp__pos">' + s.positions.map(function (p, i) {
          return '<div class="sp__p"><b>' + (i + 1) + '. ' + esc(p.name) + '</b>' +
            '<p class="ask">回答的问题：' + esc(p.ask) + '</p>' +
            '<p class="how">怎么读：' + esc(p.how) + '</p>' +
            '<p class="trap">常见误读：' + esc(p.trap) + '</p></div>';
        }).join('') + '</div></article>';
    }).join('');
  }

  /* ---------- 体系学习 ---------- */
  function tr(cells) { return '<tr>' + cells.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }
  function renderLearn() {
    var h = '';

    h += '<div class="lsec"><h3>一、结构：78 张牌是怎么分工的</h3>' +
      '<p>一副塔罗由 <b>22 张大阿卡纳</b>（Major Arcana，arcana 意为「秘密」）与 <b>56 张小阿卡纳</b>组成。大牌讲的是人生阶段级的课题与外力（命运感、不完全可控）；小牌讲的是日常事件与可以由行动改变的部分。</p>' +
      '<p>小阿卡纳 = 四花色 × 14 张（首牌到十的数字牌 + 四张宫廷牌）。四花色分别对应四元素与四类议题：</p>' +
      '<table><tr><th>花色</th><th>元素</th><th>议题</th><th>它在问什么</th><th>速度 / 时间感</th></tr>' +
      Object.keys(E.SUITS).map(function (k) { var s = E.SUITS[k]; return tr(['<b>' + esc(s.zh) + '</b> ' + esc(s.en), esc(s.el), esc(s.domain), esc(s.question), esc(s.speed) + '：' + esc(s.timing)]); }).join('') +
      '</table><p style="margin-top:10px">读牌先看<b>花色比例</b>：哪一类议题占主导，就知道这件事的真正战场在哪里。</p></div>';

    h += '<div class="lsec"><h3>二、大阿卡纳：愚者之旅的三段</h3>' +
      '<p>把 22 张大牌读成一个人的成长故事，是最经典的结构化读法。本站编号采用 Rider–Waite–Smith：<b>力量 VIII、正义 XI</b>；Thoth 与部分马赛体系将两者对调。两套都成立，但一副牌内要前后一致。</p>' +
      '<table><tr><th>阶段</th><th>这一段在教什么</th></tr>' +
      window.MAJOR_STAGES.map(function (s) { return tr(['<b>' + esc(s.range) + '</b> ' + esc(s.name), esc(s.desc)]); }).join('') +
      '</table><p style="margin-top:10px">大牌出现在牌阵里，通常意味着这件事不只是「处理一个情况」，而是碰上了阶段性课题；大牌越多，外部推力与命运感越强，可控空间越小。</p>' +
      '<p style="margin-top:8px">22 张牌的占星与元素对应（黄金黎明体系）在本站「牌义图鉴」里每张都标了出来，例如愚者—风/天王星、魔术师—水星、女祭司—月亮、皇帝—白羊、命运之轮—木星、塔—火星、世界—土星。</p></div>';

    h += '<div class="lsec"><h3>三、数字牌的阶段逻辑（1→10）</h3>' +
      '<p>数字牌不是十个孤立含义，而是一条发展曲线。同一个数字在四个花色里，是「同一种阶段」在不同议题上的表现——这是把牌读出叙事感的关键。</p>' +
      '<table><tr><th>数字</th><th>阶段</th><th>逻辑</th><th>能量</th></tr>' +
      E.NUMBERS.slice(1).map(function (n) { return tr(['<b>' + n.n + '</b> ' + esc(n.zh), esc(n.stage), esc(n.logic), esc(n.energy)]); }).join('') +
      '</table><p style="margin-top:10px"><b>数字重复</b>是重要信号：同一数字出现两次以上，说明你正卡在这个阶段课题上（例如两张 5 = 冲突与失衡反复出现；两张 8 = 需要持续投入与精进）。</p></div>';

    h += '<div class="lsec"><h3>四、宫廷牌：人物角色与状态表现</h3>' +
      '<p>16 张宫廷牌 = 四个角色 × 四个花色。角色决定「成熟度与动作方式」，花色决定「在哪个领域」。</p>' +
      '<table><tr><th>角色</th><th>阶段</th><th>逻辑</th><th>可能代表</th><th>元素尊贵</th></tr>' +
      Object.keys(window.COURT_ROLES).map(function (k) { var r = window.COURT_ROLES[k]; return tr(['<b>' + esc(r.zh) + '</b> ' + esc(r.en), esc(r.stage), esc(r.logic), esc(r.person), esc(r.dignity)]); }).join('') +
      '</table><p style="margin-top:10px">宫廷牌有三种读法，选一种并保持一致：① 一个具体的人；② 你自己的一种状态；③ 你需要采取的姿态。命名差异：RWS 的 Knight 在 Thoth 中称 Prince，RWS 的 Page 在 Thoth 中称 Princess。</p></div>';

    h += '<div class="lsec"><h3>五、正位与逆位：五种读法</h3>' +
      '<p>逆位<b>不是</b>「正位的反面」，更不等于坏消息。常见且可一致使用的五种读法：</p>' +
      '<table><tr><th>读法</th><th>含义</th><th>怎么用</th></tr>' +
      tr(['<b>受阻 / 抗拒</b>', '能量存在但被堵住', '找出是什么在阻碍：外部条件，还是自己不肯动']) +
      tr(['<b>内化 / 私隐</b>', '能量转向内部，不外显', '这件事发生在心里，别人看不见']) +
      tr(['<b>延迟 / 尚未到位</b>', '时机没到', '常见于未来位与结果位：需要等，或需要你推一把']) +
      tr(['<b>过度 / 不足</b>', '能量失衡', '如宝剑九逆位：焦虑减轻，或焦虑被压抑']) +
      tr(['<b>投射</b>', '你把这股能量放到别人身上', '常见于关系牌阵的对方位']) +
      '</table><p style="margin-top:10px"><b>位置决定读法</b>：过去位的逆位常表示「正在离开这股能量」；现状位的逆位表示「正卡在这里」；未来位的逆位表示「会延迟，或需要你主动推一把」。本站的解读会自动按位置选择逆位读法。</p></div>';

    h += '<div class="lsec"><h3>六、牌与牌之间：强弱、重复与时间感</h3>' +
      '<p><b>元素互动</b>：火风相助（想法迅速变行动）、火水相克（热情与情绪互相抵消）、土制水（情感被安顿到现实）、风土互补（方案能落地）、水风相荡（感受被理性搅动，容易焦虑）。相邻两张牌的元素关系，往往比单张牌义更能说明事情怎么发展。</p>' +
      '<p><b>强弱对比</b>：大牌多 = 命运性、外部推力大；小牌多 = 日常可控、取决于行动；宫廷牌多 = 有人的因素；同一花色集中 = 该议题主导。</p>' +
      '<p><b>时间感</b>：本站采用元素速度法（权杖最快 → 星币最慢），并结合未来/结果位的花色判断快慢。另有一派按「宝剑=日、圣杯=周、权杖=月、星币=年」，数字即单位数。两派都成立，关键是<b>自己保持一致</b>，并且只表达快慢，不做确定日期。</p></div>';

    h += '<div class="lsec"><h3>七、综合叙事：不要把牌一张张孤立翻译</h3>' +
      '<p>新手最常见的问题是把牌阵读成「词典接龙」。可用的叙事顺序：</p>' +
      '<p>1. 先看<b>整体结构</b>（大牌比例、元素分布、逆位比例、数字重复）→ 定基调。<br>' +
      '2. 再看<b>核心位</b>（现状 / 核心）→ 这件事到底是什么。<br>' +
      '3. 然后看<b>阻碍位与根基位</b>→ 卡点在哪里，底下藏着什么。<br>' +
      '4. 接着看<b>过去 → 未来</b>的变化轨迹：什么在消退、什么在长出来。<br>' +
      '5. 最后落到<b>建议位</b>与可执行动作。</p>' +
      '<p>叙述时用「因为…所以…而这意味着…」把牌连起来，而不是并列十句牌义。允许牌面互相修正：一张温和的牌出现在阻碍位，可能意味着「阻碍恰恰是过度温和」。</p></div>';

    h += '<div class="lsec"><h3>八、提问引导与咨询沟通</h3>' +
      '<p><b>拆解问题</b>：把「我该怎么办」拆成四个可回答的小问——我现在在哪、我手上有什么、真正卡住的是什么、下一步的最小动作是什么（本站「事业学业四张」就是这个结构）。</p>' +
      '<p><b>改写封闭式提问</b>：「他会不会回来」→「我可以为这段关系做什么，以及我需要放下什么」；「我能不能考上」→「接下来三个月我该怎么安排」。</p>' +
      '<p><b>共情倒听</b>：先复述对方的处境与感受，再给牌面，不要一上来就下判断。</p>' +
      '<p><b>清晰表达趋势与阻碍</b>：用「目前的方向倾向是…」「真正的阻碍看起来是…」，而不是「一定会 / 一定不会」。</p>' +
      '<p><b>落到可执行建议</b>：每一次解读至少给出一条本周就能做的具体动作（发一封邮件、约一次谈话、写完一份方案、连续七天早睡）。</p></div>';

    h += '<div class="lsec"><h3>九、简要历史脉络</h3>' +
      '<p><b>15 世纪意大利</b>：塔罗最初是贵族纸牌游戏（tarocchi），并非占卜工具。<br>' +
      '<b>18 世纪法国</b>：Court de Gébelin 提出塔罗源自古埃及智慧的说法（后世考证为误，但影响深远）；Etteilla 开始把它系统化用于占卜。<br>' +
      '<b>19 世纪英国</b>：黄金黎明会（Hermetic Order of the Golden Dawn）建立元素、占星、卡巴拉与牌的对应体系，今天大部分「牌义对应」都源于此。<br>' +
      '<b>1909 年</b>：Rider–Waite–Smith 出版，首次为全部 56 张小牌绘制场景化图像，成为最通行的读法基础。<br>' +
      '<b>1943 年</b>：Thoth 塔罗（Crowley 与 Frieda Harris）另成体系，宫廷牌命名与部分编号不同。<br>' +
      '<b>20 世纪后期至今</b>：心理学取向（荣格原型、投射与叙事）与赋能取向成为主流，塔罗更多被用作自我梳理与反思工具，而非宿命预测。</p></div>';

    h += '<div class="lsec"><h3>十、精进路径：实战、记录、复盘</h3>' +
      '<p>解读能力不是背牌义背出来的，而是<b>大量实战 + 记录 + 回看校准</b>。建议的练习法：</p>' +
      '<p>1. <b>每日一张牌</b>：写下你的解读，晚上回看这一天与它的对应关系。<br>' +
      '2. <b>每次占问都存档</b>（本站的「复盘日志」就是为此设计）：问题、牌阵、牌面、你的解读。<br>' +
      '3. <b>一周或一月后回填</b>：实际发生了什么、哪部分读准、哪部分偏了、偏在哪个环节（牌义、位置、还是你自己的期待）。<br>' +
      '4. <b>统计自己的偏差模式</b>：是否总把逆位读成坏事？是否在感情问题上过度乐观？<br>' +
      '5. <b>补背景知识</b>：心理学基础（投射、确认偏误、巴纳姆效应）、神话与象征、文化史——这些能让你分清「牌面说的」与「你想听的」。</p>' +
      '<p style="color:var(--rose)">警惔三个陷阱：巴纳姆效应（说得够模糊就总像准）、确认偏误（只记住说中的）、依赖关系（让对方离不开你，而不是更有力量）。</p></div>';

    $('#learnBody').innerHTML = h;
  }

  /* ---------- 伦理与边界 ---------- */
  function renderEthics() {
    var items = [
      ['一、尊重自由意志', '塔罗提供的是视角与提醒，不是指令。本站不会告诉你「必须」做什么；决定权与责任始终在你手上。解读的目的是让你更有力量，而不是更依赖。'],
      ['二、不做绝对化断言', '所有表述都使用趋势语言：「目前的方向倾向是」「真正的阻碍看起来是」「若维持现状可能」。未来位与结果位读的是倾向，不是判决书——你的行动可以改写它。'],
      ['三、不替代专业判断', '本站不提供医疗、法律、财务、心理方面的诊断或建议，不预测诉讼结果、不推荐任何投资或用药、不解释病因。涉及健康请就医，涉及诉讼请咨询律师，涉及投资请咨询持牌专业人士，涉及心理困扰请寻求专业支持。若你正在经历危机，请立即联系信任的人、当地急救或心理危机热线。'],
      ['四、不占的问题', '第三方的内心与隐私（「他现在在想什么」「他会不会离开我」）、他人生死与疾病、赌博与投机结果，以及任何试图绕过他人意愿去影响他人的问题。关系牌阵中「对方」的位置只读作你观察到的互动模式，不读作对方的内心真相。'],
      ['五、不恐吓、不制造依赖', '本站不会出现「不化解就有血光之灾」这类话术，不售卖消灾法事，不鼓励反复占问同一件事。塔、死神、宝剑十这类牌读的是转变与结束，不是灾祸预言。'],
      ['六、隐私', '你写下的问题、抽到的牌、复盘记录，全部只保存在你这台设备的浏览器 localStorage 中；本站没有任何服务器、统计脚本或第三方请求，也不会上传任何内容。清掉浏览器数据即完全消失。'],
      ['七、不确定性的诚实表达', '牌面是象征系统，它提供的是「结构化的自我提问」，其有效性来自你的联想与反思，而不是超自然的信息传递。本站不宣称能预测未来，也不要求你相信任何形而上前提——把它当成一面有结构的镜子即可。'],
      ['八、解读者的自我要求', '同一副牌、同一套对应体系要前后一致；把「已发生的」「我的推测」「尚未验证的」分开说；每次解读都要给出可执行建议；定期复盘自己的偏差模式。'],
      ['九、牌面图像的说明', '本站 78 张牌面全部由代码绘制的象征图形（数字牌按传统点数排列，宫廷牌用角色印记，大牌用几何徽记），<b>不使用也不复制任何商业牌阵的原图</b>。如果你手上有实体牌，建议对照实体牌面阅读，图像细节本身就是重要的信息来源。']
    ];
    $('#ethicsBody').innerHTML = items.map(function (b) {
      return '<div class="lsec"><h3>' + esc(b[0]) + '</h3><p>' + esc(b[1]) + '</p></div>';
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSetup();
    route();
    window.addEventListener('hashchange', route);
    var rt; window.addEventListener('resize', function () {
      clearTimeout(rt); rt = setTimeout(function () { $$('.pc.open').forEach(function (pc) { togglePc(pc, true); }); }, 200);
    });
  });

  window.TarotApp = { state: state, route: route, esc: esc, toast: toast, modal: modal, closeModal: closeModal };
})();
