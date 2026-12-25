/* ==========================================================
   塔罗馆 · 抽牌与分析引擎（纯函数，便于测试）
   ========================================================== */
(function () {
  'use strict';

  var MAJOR = window.MAJOR, MINOR = window.MINOR, COURT = window.COURT;
  var SUITS = window.SUITS, NUMBERS = window.NUMBERS;

  /* ---------- 牌库 ---------- */
  function buildDeck() {
    var deck = [];
    MAJOR.forEach(function (c) {
      deck.push({ key: c.id, arcana: 'major', zh: c.zh, en: c.en, el: c.el, astro: c.astro,
        num: null, n: c.n, suit: null, role: null, stage: c.stage, data: c });
    });
    MINOR.forEach(function (c) {
      var s = SUITS[c.suit], num = NUMBERS[c.n];
      deck.push({ key: c.id, arcana: 'minor', zh: c.zh, en: s.en + ' ' + c.n, el: s.el, astro: null,
        num: num, n: c.n, suit: c.suit, role: null, stage: num.stage, data: c });
    });
    COURT.forEach(function (c) {
      var s = SUITS[c.suit], r = window.COURT_ROLES[c.role];
      deck.push({ key: c.id, arcana: 'court', zh: c.zh, en: r.en + ' of ' + s.en, el: s.el, astro: null,
        num: null, n: null, suit: c.suit, role: c.role, stage: r.stage, data: c });
    });
    return deck;
  }
  var DECK = buildDeck();

  /* ---------- 洗牌与抽牌 ---------- */
  function shuffle(arr, rand) {
    var a = arr.slice(), r = rand || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function seededRandom(seed) {
    var s = seed >>> 0 || 1;
    return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /**
   * 抽牌
   * @param {object} opt { spreadId, reverseRate(0~1), seed }
   */
  function draw(opt) {
    opt = opt || {};
    var spread = getSpread(opt.spreadId || 'three-time');
    var rand = opt.seed ? seededRandom(opt.seed) : Math.random;
    var rate = typeof opt.reverseRate === 'number' ? opt.reverseRate : 0.35;
    var pool = shuffle(DECK, rand);
    var cards = [];
    for (var i = 0; i < spread.count; i++) {
      var c = pool[i];
      cards.push({
        pos: spread.positions[i],
        card: c,
        reversed: rand() < rate,
        drawnAt: i
      });
    }
    return { spread: spread, cards: cards, reverseRate: rate, seed: opt.seed || null, ts: Date.now() };
  }

  function getSpread(id) {
    var list = window.SPREADS;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function getCard(key) {
    for (var i = 0; i < DECK.length; i++) if (DECK[i].key === key) return DECK[i];
    return null;
  }

  /* ---------- 牌面文本（按领域与正逆位取用） ---------- */
  function cardText(entry, domainField) {
    var c = entry.card.data, rev = entry.reversed;
    var base = rev ? c.rev : c.up;
    var field = domainField && c[domainField] ? c[domainField] : null;
    return { base: base, field: field };
  }

  /* ---------- 综合分析 ---------- */
  function analyze(result) {
    var cards = result.cards;
    var el = { '火': 0, '水': 0, '风': 0, '土': 0 };
    var nums = {}, suits = {}, arcana = { major: 0, minor: 0, court: 0 };
    var revCount = 0, roles = { page: 0, knight: 0, queen: 0, king: 0 };
    var speed = { '最快': 0, '较快': 0, '中速': 0, '最慢': 0 };

    cards.forEach(function (e) {
      var c = e.card;
      if (el[c.el] !== undefined) el[c.el]++;
      if (c.arcana === 'major') arcana.major++;
      else if (c.arcana === 'court') arcana.court++;
      else arcana.minor++;
      if (c.suit) suits[c.suit] = (suits[c.suit] || 0) + 1;
      if (c.n) nums[c.n] = (nums[c.n] || 0) + 1;
      if (e.reversed) revCount++;
      if (c.role) roles[c.role]++;
      if (c.suit) { var sp = SUITS[c.suit].speed; if (speed[sp] !== undefined) speed[sp]++; }
      if (c.arcana === 'major') speed['中速'] += 0; // 大牌不定速，交由花色与位置判断
    });

    /* 最强 / 缺失元素 */
    var elList = Object.keys(el).map(function (k) { return { el: k, n: el[k] }; }).sort(function (a, b) { return b.n - a.n; });
    var strongest = elList[0].n > 0 ? elList[0] : null;
    var missing = elList.filter(function (x) { return x.n === 0; }).map(function (x) { return x.el; });

    /* 数字重复（主题重复） */
    var repeats = Object.keys(nums).filter(function (k) { return nums[k] >= 2; }).map(function (k) { return { n: +k, count: nums[k], stage: NUMBERS[+k] }; });

    /* 花色集中 */
    var suitTop = Object.keys(suits).map(function (k) { return { suit: k, n: suits[k] }; }).sort(function (a, b) { return b.n - a.n; });
    var dominantSuit = suitTop.length && suitTop[0].n >= Math.max(2, Math.ceil(cards.length * 0.4)) ? suitTop[0] : null;

    /* 逆位比例 */
    var revRatio = cards.length ? revCount / cards.length : 0;

    /* 时间感 */
    var timing = readTiming(cards, speed);

    return {
      total: cards.length, elements: el, elementOrder: elList, strongest: strongest, missing: missing,
      arcana: arcana, majorRatio: cards.length ? arcana.major / cards.length : 0,
      numbers: nums, repeats: repeats, suits: suits, dominantSuit: dominantSuit,
      reversed: revCount, reverseRatio: revRatio, roles: roles, timing: timing
    };
  }

  function readTiming(cards, speed) {
    /* 优先看「未来/结果」类位置的花色，其次看整体 */
    var futureKeys = ['future', 'outcome', 'path', 'c6', 'c10', 'a-res', 'b-res', 'k4'];
    var f = cards.filter(function (e) { return futureKeys.indexOf(e.pos.id) > -1 && e.card.suit; });
    var src = f.length ? f : cards.filter(function (e) { return e.card.suit; });
    if (!src.length) return { text: '本次全是大阿卡纳：时间感偏弱，更多是人生课题而非具体时间表。', speed: '不定' };
    var tally = {};
    src.forEach(function (e) { var s = SUITS[e.card.suit]; tally[s.speed] = (tally[s.speed] || 0) + 1; });
    var top = Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; })[0];
    var suitOf = { '最快': '权杖', '较快': '宝剑', '中速': '圣杯', '最慢': '星币' }[top];
    var revDelay = cards.some(function (e) { return e.reversed && futureKeys.indexOf(e.pos.id) > -1; });
    return {
      speed: top, suit: suitOf,
      text: '关键位置以' + suitOf + '为主（' + SUITS[Object.keys(SUITS).filter(function (k) { return SUITS[k].zh === suitOf; })[0]].timing + '）。' +
        (revDelay ? '未来/结果位出现逆位，实际时间可能推迟，或需要你主动推进才会启动。' : '按目前节奏，事情大致会在这个速度内展开。') +
        ' 时间感只表示「快慢」，不是确定日期。'
    };
  }

  /* ---------- 元素互动（相邻两张） ---------- */
  function elementRelation(a, b) {
    if (!a || !b) return null;
    if (a.el === b.el) return window.ELEMENT_REL[a.el + b.el] || '同元素叠加';
    return window.ELEMENT_REL[a.el + b.el] || null;
  }

  window.TarotEngine = {
    deck: DECK, buildDeck: buildDeck, shuffle: shuffle, seededRandom: seededRandom,
    draw: draw, getSpread: getSpread, getCard: getCard, cardText: cardText,
    analyze: analyze, readTiming: readTiming, elementRelation: elementRelation,
    SUITS: SUITS, NUMBERS: NUMBERS
  };
})();
