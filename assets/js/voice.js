/* ==========================================================
   语气与多样化 Voice
   目的：同一套规则不要每次都说出同一句话。
   原则：对同一个问题 + 同一组牌，输出必须稳定（可复现）；
         不同问题 / 不同牌，措辞必须不同。
   ========================================================== */
(function () {
  'use strict';

  /* 稳定 hash（FNV-1a） */
  function hash(str) {
    var h = 2166136261;
    str = String(str || '');
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h >>> 0;
  }
  function pick(arr, seed) { if (!arr || !arr.length) return ''; return arr[Math.abs(seed) % arr.length]; }
  function pick2(arr, seed) { return pick(arr, Math.floor(seed / 7) + 3); }

  /* ---------- 语气判定 ---------- */
  var TONES = {
    gentle: {
      zh: '先安抚',
      openers: ['先说一句：你写的这些，我读了两遍。', '在讲牌之前，我想先接住你这句话里的情绪。', '你现在挺累的，这一点先承认下来。', '我不急着给答案，先把你说的那部分说清楚。', '这件事压在你身上有一阵了吧。'],
      closers: ['今天不用全部想明白，先让自己好过一点就够了。', '你不需要马上坚强，慢慢来也算数。', '牌说到这儿。剩下的部分，等你有力气了再看。', '先照顾人，再处理事——顺序别弄反。', '如果只记住一句，就记这句：你已经撑得够久了。'],
      verbs: ['可以试试', '不妨', '允许自己', '先从小处']
    },
    practical: {
      zh: '务实直接',
      openers: ['直接说结论，再讲依据。', '这件事可以拆成几个具体动作，我按顺序说。', '不绕弯子，牌面指向的是操作层面的问题。', '先看事实，再看情绪——这次事实比较清楚。', '我把它当成一个待办事项来拆。'],
      closers: ['把上面第一条做了，其他的会跟着松动。', '不需要全部做完，做掉一件就算推进。', '一周后回看这几条，把没用的划掉。', '结论就这些，剩下的靠执行。', '如果只做一个动作，做那个最不需要别人配合的。'],
      verbs: ['今天就', '本周内', '第一步是', '先做']
    },
    grave: {
      zh: '课题感',
      openers: ['这次牌面很重，我先说清楚它重在哪里。', '这不是一个小状况，它是一个阶段。', '牌面显示的不是「一件事」，而是「一段路」。', '有些牌出现的时候，意味着旧的处理方式已经不够用了。', '我先不给你解法，先说清你正在经历什么。'],
      closers: ['这个阶段会过去，但它会留下东西——那部分是你的。', '不用急着看懂全部，能承认它正在发生就已经是进展。', '大课题没有速成，只有走完。', '你能做的不是跳过它，是不被它定义。', '等它过去之后，你会认不出现在的自己——这是好事。'],
      verbs: ['这一阶段', '允许自己', '需要承认', '慢慢来']
    },
    slow: {
      zh: '先解卡',
      openers: ['牌面里有不少东西是堵着的，我先说堵在哪。', '现在的状态不适合猛推，先看是什么卡住了。', '你越用力，它越不动——牌面是这个意思。', '这不是时机问题，是能量被压住了。', '先别问「怎么办」，先问「什么被堵住了」。'],
      closers: ['解卡通常不是靠想通的，是靠说出一个你一直不肯说的东西。', '别催自己。堵住的东西需要时间，也需要你先承认它在。', '等你不那么紧绷了，再看一次这组牌，会不一样。', '这一步的目标不是解决，是松开一点。', '如果这周只能做一件事，就做让自己松下来的那件。'],
      verbs: ['先停下来', '松开一点', '说出来', '不急着']
    },
    relational: {
      zh: '关系视角',
      openers: ['这件事里有两个人，我先只说你这一侧。', '关系里的问题，很少是一个人造成的，但可以从一个人开始改。', '我先不猜对方怎么想——那部分不属于我们。', '你说的这些，更像是互动模式的问题，而不是谁的问题。', '在关系里，你能改变的只有你的那半部分，但那半部分往往就够了。'],
      closers: ['关系不是靠猜维持的，是靠说出来维持的。', '你不需要变得更值得被爱，你只需要更清楚地说出你需要什么。', '如果他不变，你打算怎么办——这个问题的答案在你这里。', '先把自己稳住，关系才有得谈。', '爱不是无限容忍，是清楚地说出边界之后仍然愿意靠近。'],
      verbs: ['可以对他说', '先表达', '用一句话', '约一次']
    },
    balanced: {
      zh: '平衡',
      openers: ['我把你的问题和牌面放在一起看了一遍。', '先说我看到的主要脉络。', '这组牌指向的东西比较清楚，我按顺序说。', '有几条线索是重合的，我从最明显的那条开始。', '先讲现在的状态，再讲可以做什么。'],
      closers: ['牌只是把你已经知道的东西摆到桌面上。', '决定权在你，而且你比提问之前多知道一点了。', '这些是倾向，不是定论——你的动作会改写它。', '如果只记住一件事，记住那个最小的动作。', '一周后回来看看，哪条说中了，哪条没有。'],
      verbs: ['可以', '建议', '试着', '不妨']
    }
  };

  function tone(q, analysis) {
    if (!q) return TONES.balanced;
    var strong = (q.emotions || []).some(function (e) { return ['anxiety', 'sadness', 'helpless', 'fear_loss', 'shame', 'tired', 'grievance'].indexOf(e.id) > -1; });
    if (q.crisis && q.crisis.level) return TONES.gentle;
    if (analysis && analysis.reverseRatio >= 0.5) return TONES.slow;
    if (strong && (q.emotions.length >= 2 || (q.emotions[0] && q.emotions[0].n >= 2))) return TONES.gentle;
    if (analysis && analysis.majorRatio >= 0.5) return TONES.grave;
    if (q.domain === 'love' && (q.hasOther || (q.attachment || []).length)) return TONES.relational;
    if ((q.domain === 'work' || q.domain === 'money' || q.domain === 'study') && !strong) return TONES.practical;
    return TONES.balanced;
  }

  /* ---------- 不确定性表达（轮换，避免每句都「可能」） ---------- */
  var HEDGE = ['看起来', '更像是', '倾向是', '牌面指向的是', '如果非要给个方向，', '从这组牌看，', '它给出的信号是'];
  function hedge(seed) { return pick(HEDGE, seed); }

  /* ---------- 文本清理：去掉拼接痕迹 ---------- */
  function clean(s) {
    return String(s == null ? '' : s)
      .replace(/。+/g, '。').replace(/，+/g, '，').replace(/；+/g, '；')
      .replace(/。，/g, '。').replace(/。；/g, '。').replace(/，。/g, '。')
      .replace(/：。/g, '：').replace(/、。/g, '。')
      .replace(/\s+。/g, '。').replace(/。\s+。/g, '。')
      .replace(/（）/g, '').replace(/\(\)/g, '')
      .trim();
  }

  /* ---------- 牌面叙述的开头句式（轮换，避免每次一个样） ---------- */
  var LEADS = [
    '「{pos}」上是 {card}（{ori}）：',
    '到了「{pos}」，出现的是 {card}，{ori}——',
    '{pos}这一位是 {card}（{ori}）：',
    '再看「{pos}」：{card}（{ori}）。',
    '「{pos}」给到的是 {card}，而且是{ori}：',
    '接下来「{pos}」这一张，是 {card}（{ori}）：'
  ];
  /* 拼接时把内层第一个冒号换成破折号，避免「：」连着「：」 */
  function soft(s) { return String(s == null ? '' : s).replace('：', '——'); }

  function lead(posName, cardZh, ori, seed) {
    return pick(LEADS, seed).replace('{pos}', posName).replace('{card}', cardZh).replace('{ori}', ori);
  }

  /* ---------- 叙事连接词 ---------- */
  var LINK = {
    add: ['另一条线索是', '与此同时', '再看一边', '除此之外', '平行的一件事是'],
    cause: ['正因为这样', '顺着这条线', '于是', '结果就是', '这也意味着'],
    turn: ['但问题在于', '不过', '有意思的是', '反过来看', '需要注意的是'],
    deep: ['再往下一层', '更底下的是', '如果说前面是表面，这里就是里子', '这一层通常不会被说出来'],
    close: ['把这些放在一起', '所以整件事的脉络是', '合起来看', '一句话概括']
  };
  function link(kind, seed) { return pick(LINK[kind] || LINK.add, seed); }

  /* ---------- 把牌串成故事线 ---------- */
  var REL_SAY = [
    '这两张同属{el}，{rel}',
    '从{prevEl}到{el}，{rel}',
    '{prevEl}与{el}相邻，{rel}',
    '元素上是{prevEl}接{el}：{rel}'
  ];
  function storyline(cards, seed) {
    if (!cards || !cards.length) return '';
    var E = window.TarotEngine;
    var out = [], prev = null, usedRel = {}, tailDone = false;
    cards.forEach(function (e, i) {
      var c = e.card, d = c.data;
      var core = e.reversed ? d.rev : d.up;
      var ori = e.reversed ? '逆位' : '正位';
      var seg = '';
      if (i === 0) {
        seg = '起点是「' + e.pos.name + '」上的' + c.zh + '（' + ori + '）：' + core;
      } else {
        var rel = prev ? E.elementRelation(prev.card, c) : null;
        var lk = rel ? link('cause', seed + i) : (i === cards.length - 1 ? link('close', seed + i) : link('add', seed + i));
        seg = lk + '，' + lead(e.pos.name, c.zh, ori, seed + i * 7 + 3) + core;
        if (rel) {
          var relKey = prev.card.el + c.el;
          if (!usedRel[relKey]) {
            usedRel[relKey] = 1;
            seg += '。' + pick(REL_SAY, seed + i).replace('{prevEl}', prev.card.el).replace('{el}', c.el).replace('{rel}', rel.toLowerCase());
          }
        }
      }
      if (c.num && i > 0) seg += '。它处在「' + c.num.stage + '」阶段：' + soft(c.num.logic);
      else if (c.num && i === 0) seg += '。这张牌在数字上属于「' + c.num.stage + '」——' + soft(c.num.logic);
      if (c.arcana === 'major') seg += '。这是大牌，说明它不是琐事，而是这一段要过的关';
      if (c.role) seg += '。宫廷牌读作一种角色或状态（' + window.COURT_ROLES[c.role].zh + '·' + window.COURT_ROLES[c.role].stage + '）：' + soft(window.COURT_ROLES[c.role].logic || '');
      if (e.reversed) seg += '。' + shortRev(e.pos.id);
      out.push(clean(seg));
      prev = e;
    });
    return out.join('\n\n');
  }
  function shortRev(posId) {
    var RD = window.TarotRead;
    var t = RD ? RD.revLens(posId) : '';
    return t.replace(/^逆位[^：:]*[：:]/, '').slice(0, 60);
  }

  /* ---------- 开场与收尾（带变化） ---------- */
  function opener(q, t, seed) { return pick(t.openers, seed) ; }
  function closer(q, t, seed) { return pick(t.closers, seed + 11); }
  function verb(t, seed) { return pick(t.verbs, seed + 5); }

  /* ---------- 同一件事的不同说法（避免固定句式） ---------- */
  var ECHO = [
    '你写的是「{raw}」。',
    '你说的这件事，关键词是{kw}。',
    '我把你的话读了一遍，最重的是「{kw}」。',
    '这句话里，{kw} 是核心。',
    '你问的是「{raw}」——我先把它拆开看。'
  ];
  function echo(q, seed) {
    var s = pick(ECHO, seed);
    var raw = q.raw.length > 42 ? q.raw.slice(0, 42) + '…' : q.raw;
    return s.replace('{raw}', raw).replace('{kw}', (q.keywords || []).slice(0, 2).join('、') || '这件事');
  }

  var ASKLINE = [
    '而在这些问题下面，你真正想要的是：{asks}。',
    '表面在问一件事，底下想要的是：{asks}。',
    '如果把问题翻译成需求，它是：{asks}。',
    '你要的其实不是答案，是{asks}。'
  ];
  function askLine(q, seed) { return pick(ASKLINE, seed + 3).replace('{asks}', (q.asks || []).join('；')); }

  window.Voice = {
    hash: hash, pick: pick, pick2: pick2, TONES: TONES, tone: tone, clean: clean, lead: lead, soft: soft, LEADS: LEADS,
    hedge: hedge, link: link, storyline: storyline, opener: opener, closer: closer,
    verb: verb, echo: echo, askLine: askLine, shortRev: shortRev
  };
})();
