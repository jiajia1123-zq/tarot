/* ==========================================================
   塔罗馆 · 综合叙事引擎
   原则：位置含义 × 牌义 × 正逆位 × 元素互动 × 整体结构
         → 一段有逻辑的叙述，而不是十张牌各说各话
   边界：只说趋势与可能性，不做绝对断言；不替代医疗/法律/财务专业判断
   ========================================================== */
(function () {
  'use strict';
  var E = window.TarotEngine;

  /* 逆位的五种读法（依位置选择最可能的一种） */
  var REV_LENS = {
    past:     '逆位出现在过去位：这股能量正在退场，或它的影响还没有被完全消化。',
    c4:       '逆位出现在近期过去位：你正在离开这种状态，但它可能还留了尾巴。',
    present:  '逆位出现在现状位：能量被卡住、内化，或以不健康的方式在运作。',
    c1:       '逆位出现在核心位：问题的核心就是这股能量被堵住或被过度使用。',
    situation:'逆位出现在现状位：你现在的状态被卡住了，先解卡再谈推进。',
    future:   '逆位出现在未来位：发展会被延迟，或需要你主动推一把才会启动。',
    outcome:  '逆位出现在结果位：结果会推迟或打折扣，除非你改变现在的做法。',
    c10:      '逆位出现在结果位：按现在的走法，结果可能不如预期，但这是可以被改写的。',
    block:    '逆位出现在阻碍位：真正的阻碍是「不肯放手」或「过度用力」。',
    c2:       '逆位出现在交叉挑战位：这个挑战被你压着或回避着，它不会自己消失。',
    k3:       '逆位出现在阻碍位：卡住你的多半是内在模式，而不是外部条件。',
    action:   '逆位出现在行动位：现在不是猛推的时候，先调整方式或先休息。',
    k4:       '逆位出现在下一步位：建议的动作要减半、放缓，或换一个更温和的做法。',
    advice:   '逆位出现在建议位：提醒你别用蛮力，也别用逃避代替决定。',
    me:       '逆位出现在自我位：你在关系里的状态是压抑或失衡的，先照顾自己。',
    them:     '逆位出现在对方位：你感受到的对方是封闭或不一致的（这只描述你的观察，不是对方的内心）。',
    c7:       '逆位出现在自我态度位：你对自己的评价偏低，或在用防御姿态面对这件事。',
    c9:       '逆位出现在希望与恐惧位：你害怕的事正在被你反复预演，需要先分清「担心」和「事实」。',
    'a-dev':  '逆位出现在 A 路发展位：这条路的推进会有阻滞或反复。',
    'b-dev':  '逆位出现在 B 路发展位：这条路的推进会有阻滞或反复。',
    'a-res':  '逆位出现在 A 路结果位：这条路的结果会打折或延后。',
    'b-res':  '逆位出现在 B 路结果位：这条路的结果会打折或延后。',
    p1:       '逆位出现在今日指引：今天的能量偏内，适合处理内在事务而不是对外推进。'
  };
  function revLens(posId) { return REV_LENS[posId] || '逆位：这股能量被阻碍、内化、延迟，或以过度的方式表现——它不等于「坏」。'; }

  /* 位置类型 → 解读语气 */
  function posTone(posId) {
    if (/^(future|outcome|c6|c10|path|a-res|b-res)$/.test(posId)) return 'trend';
    if (/^(block|c2|k3)$/.test(posId)) return 'challenge';
    if (/^(action|k4|advice)$/.test(posId)) return 'advice';
    if (/^(past|c4)$/.test(posId)) return 'past';
    return 'state';
  }

  /* 数字阶段 → 可执行建议（小牌没有 advice 字段时的第一层兜底） */
  var STAGE_ADVICE = {
    1: '现在就接住它：今天做一件最小的启动动作，别等准备完美。',
    2: '把两边的条件各写三条，给自己一个明确的取舍标准，别一直悬着。',
    3: '把初步成果拿出来给一个人看，外部反馈会让它长得更快。',
    4: '检查你正在守的东西是不是已经变成牢笼：该稳的稳住，该动的就动。',
    5: '别急着赢。先写清楚这场冲突真正在争什么，把情绪与事实分成两栏。',
    6: '主动给出或接受一次帮助，让停住的流动重新开始。',
    7: '停下来做一次投入产出盘点：继续、调整，还是止损，给自己一个期限。',
    8: '把这件事变成每天固定的小练习，靠重复而不是靠灵感。',
    9: '你离完成只差收尾：把最后一环列出来并做完，别提前离场。',
    10: '承认这个周期已经结束，做一个正式的收尾，再开始下一件。'
  };
  var ROLE_ADVICE = {
    page: '用新手的心态问三个具体问题，先学再做，别怕显得不懂。',
    knight: '给自己一次明确的推进动作，同时设一条停止线，避免冲过头。',
    queen: '先照顾好自己的状态，再从内在的确定感出发做决定，而不是从别人的期待出发。',
    king: '以负责人的姿态定规则、定边界，并对结果负责。'
  };
  var POS_ADVICE = {
    action: '把「下一步」写成一件本周就能完成的具体动作，而不是一个态度。',
    k4: '把「下一步」写成一件本周就能完成的具体动作，而不是一个态度。',
    advice: '把建议翻译成动作：谁、做什么、什么时候做完。',
    path: '这个走向可以被你改变：列出你能影响的两件事，先做其中一件。',
    block: '说出这个阻碍的真实名字，并想一个最小可行的应对，而不是绕开它。',
    c2: '说出这个阻碍的真实名字，并想一个最小可行的应对，而不是绕开它。',
    k3: '说出这个阻碍的真实名字，并想一个最小可行的应对，而不是绕开它。',
    future: '现在做的选择会改变这个走向，写下你能影响的两件事。',
    outcome: '结果依赖你现在的做法：如果不想接受它，先改哪一步？',
    c10: '结果依赖你现在的做法：如果不想接受它，先改哪一步？',
    c6: '接下来的走向已经启动，你能做的是准备与回应，而不是阻止。',
    past: '承认它发生过，然后决定还要不要继续带着它。',
    c4: '承认它发生过，然后决定还要不要继续带着它。',
    present: '把此刻的状态写成一句话，作为你判断后续变化的基准线。',
    c1: '把这件事的核心写成一句话，其他信息都围绕它取舍。',
    situation: '把此刻的状态写成一句话，作为你判断后续变化的基准线。',
    me: '先说清你自己的需求与底线，再谈对方。',
    them: '只描述你观察到的行为，不替对方下动机判断。',
    bond: '给这段关系一个具体的共同动作（一次谈话、一件一起做的事）。',
    now: '做决定之前，先把自己的状态与信息补齐。',
    'a-dev': '把这条路的代价写清楚：你愿意为它付出什么。',
    'b-dev': '把这条路的代价写清楚：你愿意为它付出什么。',
    'a-res': '用「三年后我回头看」的角度评估这个结果值不值。',
    'b-res': '用「三年后我回头看」的角度评估这个结果值不值。',
    k1: '把现状写成事实清单，区分「已发生」与「我担心」。',
    k2: '把这周就能用上的一项优势具体化，并安排它出场。',
    c7: '调整你的姿态：这件事里你能负责的部分是什么。',
    c8: '找一个环境里的人谈一次，把外部条件问清楚。',
    c9: '把你最害怕的那件事写下来，再写下它发生的实际概率与应对方式。',
    p1: '今天只做一件与这张牌一致的小事。'
  };

  /** 为任意一张牌生成可执行建议（大牌用自带 advice，小牌走三层兜底） */
  function adviceFor(entry) {
    var c = entry.card, d = c.data;
    if (d.advice) return d.advice;
    if (c.role && ROLE_ADVICE[c.role]) return ROLE_ADVICE[c.role];
    if (c.num && STAGE_ADVICE[c.num.n]) return STAGE_ADVICE[c.num.n] + '（' + (c.suit ? window.SUITS[c.suit].zh + '的议题：' + window.SUITS[c.suit].question : '') + '）';
    return POS_ADVICE[entry.pos.id] || '写下你看到这张牌时想到的第一个具体场景——那就是它对你此刻的意思。';
  }

  /** 单个位置的解读 */
  function readPosition(entry, domainField, neighbor) {
    var c = entry.card, d = c.data, pos = entry.pos;
    var t = E.cardText(entry, domainField);
    var tone = posTone(pos.id);
    var parts = [];

    /* 1) 位置问的问题 + 牌的核心 */
    var lead = {
      state: pos.name + '出现' + c.zh + (entry.reversed ? '（逆位）' : '（正位）') + '。',
      past: pos.name + '是' + c.zh + (entry.reversed ? '（逆位）' : '（正位）') + '，它是这件事的成因之一。',
      challenge: pos.name + '是' + c.zh + (entry.reversed ? '（逆位）' : '（正位）') + '——这是最需要被正面处理的地方。',
      trend: pos.name + '是' + c.zh + (entry.reversed ? '（逆位）' : '（正位）') + '，这是照目前方向发展的倾向，不是定论。',
      advice: pos.name + '是' + c.zh + (entry.reversed ? '（逆位）' : '（正位）') + '，它给的是做法而不是结果。'
    }[tone];
    parts.push(lead);

    /* 2) 牌义（领域优先） */
    if (t.field) parts.push('就' + (domainName(domainField)) + '而言：' + t.field);
    parts.push(entry.reversed ? '逆位的读法：' + t.base : '正位的读法：' + t.base);

    /* 3) 逆位的位置化解释 */
    if (entry.reversed) parts.push(revLens(pos.id));

    /* 4) 元素阶段逻辑（小牌） */
    if (c.num && c.suit) {
      parts.push(c.num.stage + '阶段（' + E.SUITS[c.suit].zh + '·' + c.num.logic + '）');
    }
    /* 宫廷牌：人物与状态 */
    if (c.role) {
      var r = window.COURT_ROLES[c.role];
      parts.push('宫廷牌读法：' + r.zh + '代表' + r.stage + '（' + r.logic + '）；可能指一个人、一种状态，或你需要采取的姿态。' + (d.person || ''));
    }
    /* 大牌：人生课题 */
    if (c.arcana === 'major') {
      parts.push('大阿卡纳：这是超出日常琐事的课题——' + (d.core || '') + '（' + c.stage + '）');
    }

    /* 5) 与相邻牌的元素互动 */
    if (neighbor) {
      var rel = E.elementRelation(c, neighbor.card);
      if (rel) parts.push('与相邻的' + neighbor.card.zh + '放在一起看：' + rel + '。');
    }

    /* 6) 建议（每张牌都有，不留空） */
    var advice = adviceFor(entry);
    if (POS_ADVICE[pos.id] && advice !== POS_ADVICE[pos.id]) advice = advice + '　' + POS_ADVICE[pos.id];

    return {
      posId: pos.id, posName: pos.name, ask: pos.ask, how: pos.how, trap: pos.trap,
      key: c.key, zh: c.zh, en: c.en, reversed: entry.reversed, el: c.el, suit: c.suit,
      arcana: c.arcana, symbols: d.symbols || [],
      text: parts.join(' '),
      advice: advice
    };
  }
  function domainName(field) {
    var map = { love: '感情', work: '事业', study: '学业', money: '财务', growth: '自我成长' };
    return map[field] || '这件事';
  }

  /** 整体解读 */
  function readWhole(result, analysis, domainField) {
    var a = analysis, out = {};
    var cards = result.cards;

    /* 总纲 */
    var core = cards[0];
    var majorWord = a.majorRatio >= 0.5 ? '这次大阿卡纳过半，说明牵动的是人生阶段级的课题，不只是眼前的小事，外部推力也更强。'
      : a.majorRatio >= 0.25 ? '大小阿卡纳混合：既有需要你成长的课题，也有大量可以由你日常行动改变的部分。'
      : '这次几乎全是小阿卡纳，事情主要落在日常层面——你的具体行动会比「命运」更有决定权。';
    var strongWord = a.strongest && a.strongest.n > 1
      ? '牌面最集中的元素是' + a.strongest.el + '（' + a.strongest.n + ' 张），说明这件事的主导议题是' + elementTopic(a.strongest.el) + '。'
      : '牌面元素分布分散，说明这件事同时牵涉几个层面，没有单一主因。';
    out.summary = '以' + (core ? core.card.zh + (core.reversed ? '（逆位）' : '') : '—') + '为核心，' + majorWord + strongWord;

    /* 元素平衡 */
    out.elements = strongWord + (a.missing.length ? ' 明显缺席的是' + a.missing.join('、') + '：' + a.missing.map(missingAdvice).join(' ') : ' 四元素都有出现，说明条件相对完整。');

    /* 逆位总览 */
    out.reversed = a.reversed === 0 ? '本次没有逆位牌：能量大体是通畅的，事情更取决于你怎么用这股劲。'
      : a.reverseRatio >= 0.6 ? '逆位比例很高（' + a.reversed + '/' + a.total + '）：整体的能量被堵住、内化或延迟。此时最该做的不是推进，而是先解卡——找到那个你不肯放手或不敢面对的东西。'
      : '有 ' + a.reversed + ' 张逆位（' + a.reversed + '/' + a.total + '）：这几处是能量受阻、内化或延迟的地方，逆位不等于坏消息，它指出的是「卡点」而不是「结局」。';

    /* 数字主题重复 */
    out.numbers = a.repeats.length
      ? '数字重复：' + a.repeats.map(function (r) { return r.n + ' 出现了 ' + r.count + ' 次（' + r.stage.stage + '阶段：' + r.stage.logic + '）'; }).join('；') + '。同一个阶段反复出现，说明你正卡在这个课题上，需要把它走完而不是绕过去。'
      : '没有出现重复数字，说明各个层面处于不同阶段，需要分别处理。';

    /* 花色集中 */
    out.suit = a.dominantSuit
      ? '花色集中：' + E.SUITS[a.dominantSuit.suit].zh + '出现 ' + a.dominantSuit.n + ' 次，这件事的主要战场在' + E.SUITS[a.dominantSuit.suit].domain + '。核心问题是「' + E.SUITS[a.dominantSuit.suit].question + '」。'
      : '花色分布均衡，说明这件事同时涉及行动、情感、思维与现实资源，需要平衡处理。';

    /* 宫廷牌：涉及人 */
    var courtN = a.arcana.court;
    out.people = courtN === 0 ? '本次没有宫廷牌：这件事更多是你与自己、与事情本身的关系，而不是人际博弈。'
      : '出现 ' + courtN + ' 张宫廷牌：这件事里有「人」的因素——可能是具体的人，也可能是你需要扮演的角色。' +
        Object.keys(a.roles).filter(function (k) { return a.roles[k] > 0; }).map(function (k) { return window.COURT_ROLES[k].zh + '（' + window.COURT_ROLES[k].stage + '）'; }).join('、') + '。';

    /* 时间感 */
    out.timing = a.timing.text;

    /* 建议：优先取行动位与阻碍位，其次按牌序；每张牌都有兜底建议，因此不会为空 */
    var adviceKeys = ['action', 'k4', 'advice', 'path', 'c2', 'block', 'k3', 'c10', 'outcome', 'present', 'c1'];
    var picked = [];
    function push(e) {
      if (!e) return;
      var a = adviceFor(e);
      if (a && picked.indexOf(a) < 0) picked.push(a);
    }
    adviceKeys.forEach(function (k) { push(cards.filter(function (c) { return c.pos.id === k; })[0]); });
    for (var i = 0; i < cards.length && picked.length < 6; i++) push(cards[i]);
    out.advice = picked.slice(0, Math.max(3, Math.min(6, picked.length)));

    /* 边界 */
    out.boundary = [
      '这是一次用于自我梳理的解读，不是对未来的断定：牌面描述的是趋势与你的状态，而你的选择始终可以改变结果。',
      '本站不提供医疗、法律、财务或心理方面的专业判断；涉及健康、诉讼、投资与心理困扰，请咨询相应的专业人士。',
      '关于他人的问题，我们只谈你能观察与能改变的部分，不替第三方下结论，也不做生死、疾病类占断。',
      '你写下的问题与记录只保存在你自己的浏览器里，不会上传。'
    ];
    return out;
  }

  function elementTopic(el) {
    return { '火': '行动、热情与创造（我该怎么推进）', '水': '情感、关系与直觉（我感觉如何）', '风': '思维、沟通与决策（我该怎么想、怎么说）', '土': '现实、财务与身体（我有什么、怎么落地）' }[el] || '综合议题';
  }
  function missingAdvice(el) {
    return { '火': '缺火：这件事你可能想得很多但动得很少，需要一个具体的启动动作。', '水': '缺水：你可能忽略了感受层面，先问自己「我到底怎么想、怎么感觉」。', '风': '缺风：信息与沟通不足，先把事实问清楚、把话说明白。', '土': '缺土：缺少现实条件与执行细节，先算清成本、时间与资源。' }[el] || '';
  }

  /** 一次完整解读 */
  function interpret(result, domain) {
    var field = domain && domain.field ? domain.field : null;
    var analysis = E.analyze(result);
    var positions = result.cards.map(function (e, i) {
      var neighbor = result.cards[i + 1] || result.cards[i - 1];
      return readPosition(e, field, neighbor);
    });
    return { result: result, analysis: analysis, positions: positions, whole: readWhole(result, analysis, field), domain: domain || null };
  }

  window.TarotRead = { interpret: interpret, readPosition: readPosition, readWhole: readWhole, revLens: revLens, elementTopic: elementTopic, adviceFor: adviceFor };
})();
