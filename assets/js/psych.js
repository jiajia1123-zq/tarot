/* ==========================================================
   心理学策略层 Psych
   把 QuestionLab 识别出的东西，翻译成「怎么说」与「怎么帮」。
   理论基础：情绪标注(affect labeling)、ACT 认知解离、CBT 认知重构、
   依恋理论、Weiner 归因、自我决定论、Lazarus 应对理论、
   Kahneman 前景理论、Erikson/Super 发展阶段、非暴力沟通、危机干预与伦理。
   红线：不诊断、不贴标签、不替代治疗；危机一律转介。
   ========================================================== */
(function () {
  'use strict';

  /* ---------- 情绪调节策略（按情绪类型） ---------- */
  var REGULATE = {
    anxiety: { kind: '情绪聚焦 + 身体先行',
      why: '焦虑是身体在准备应对威胁，光靠想是想不掉的。先把唤起水平降下来，认知才能上线。',
      do: ['把担心的事写成一栏「我能控制的」与一栏「我控制不了的」，只对第一栏安排动作。', '给担心设一个固定时段（每天 15 分钟），其余时间对自己说「到点再想」。', '4-7-8 呼吸做三轮：吸 4 秒、屏 7 秒、呼 8 秒。'] },
    sadness: { kind: '行为激活',
      why: '低落时人会先等「有动力」再行动，但顺序是反的：先有小行动，情绪才跟着动。',
      do: ['安排一件 20 分钟内能完成、以前让你有点成就感的小事，今天做完。', '允许自己难过：给它一个时间（比如今晚半小时），时间到了就去做别的事。', '和一个不用你解释太多的人待一会儿，哪怕不说话。'] },
    grievance: { kind: '需要表达 + 边界',
      why: '委屈通常是「我付出了，但没被看见」。憋着会变成怨，直接爆发会变成冲突。',
      do: ['用非暴力沟通写一句话：当我看到（具体行为），我感到（情绪），因为我需要（需要），你是否愿意（具体请求）。', '先想清楚你要的是「被看见」还是「改变行为」——两者的说法不一样。'] },
    anger: { kind: '降温后再沟通',
      why: '愤怒在生理唤起的高峰期做决定，事后后悔率很高。',
      do: ['给自己 20 分钟物理降温（走动、冷水洗脸），期间不发任何消息。', '写下「我真正受伤的是什么」——愤怒底下通常是失望、害怕或不被重视。'] },
    confusion: { kind: '问题聚焦应对',
      why: '迷茫多半是因为问题太大、选项太多。把它拆小，认知负担会立刻下降。',
      do: ['把问题写成一句「我要在 A 和 B 之间选一个，标准是……」。', '定三条必要条件，先把不满足的选项删掉。', '只决定下一步，不决定一生。'] },
    guilt: { kind: '责任重新分配 + 自我慈悲',
      why: '适度内疚能促进行为修正，过度内疚只会让人瘫痪。',
      do: ['把这件事的因素分成三栏：我的、对方的、环境的，给自己一个百分比。', '写一句你会对好朋友说的话，然后把它说给自己。', '如果确实有你的部分，做一个具体的弥补动作，然后允许自己翻篇。'] },
    helpless: { kind: '行为激活 + 控制感重建',
      why: '无力感来自「怎么做都没用」的经验。恢复它需要一个极小但确实成功的行动。',
      do: ['把目标缩到小到不可能失败（例如：打开文档写一行）。', '记录三件今天你做成了的小事，哪怕是洗了碗。', '如果这种状态已经持续两周以上并影响吃饭睡觉，请找专业的人评估。'] },
    lonely: { kind: '连接重建',
      why: '归属需求受挫时，人会不自觉把全部期待压在一个人身上，这反而更容易失去。',
      do: ['联系一个三个月内说过话的旧朋友，只聊近况，不谈这件事。', '加入一个有固定时间的线下或线上小组（运动、读书、兴趣）。'] },
    fear_loss: { kind: '依恋系统安抚',
      why: '害怕失去时，依恋系统会把「暂时没回应」放大成「要被抛弃」。',
      do: ['区分事实与解读：他没回消息（事实）≠ 他不在乎我（解读）。', '给自己一个安抚动作（抱枕、热水澡、走路），先让身体安全下来。', '把「我需要确认」直接说出来，比反复试探有效。'] },
    hope: { kind: '把期待转成计划',
      why: '期待是好燃料，但只有配上具体动作才不会变成失望。',
      do: ['写下你期待的结果，再写三件能提高它发生概率的事。', '给每件事定一个时间点。'] },
    shame: { kind: '去羞耻化',
      why: '羞耻让人隐藏，隐藏又加重羞耻。说出来（对安全的人）是唯一出口。',
      do: ['找一个不会评判你的人，说一句「我有点不好意思，但我想讲讲」。', '把「我很丢人」改成「我在这件事上没做好」——前者是身份，后者是行为。'] },
    tired: { kind: '恢复优先',
      why: '疲惫状态下做的判断，通常偏悲观。先休息，再决定。',
      do: ['这周先不做大决定。', '把待办删掉三分之一，只留必须做的。', '保证连续三晚的正常睡眠，再回头看这件事。'] }
  };

  /* ---------- 非暴力沟通模板（关系类问题的可执行建议） ---------- */
  function nvc(person, event) {
    return '用非暴力沟通的四步说一句：「当' + (event || '那件事发生') + '的时候（只说事实），我感到……（说情绪），因为我需要……（说需要），你愿不愿意……（说具体请求）？」' + (person ? '对' + person + '说，比在心里演练一百遍有用。' : '');
  }

  /* ---------- 归因重构（Weiner：内外 / 稳定 / 可控） ---------- */
  function attribution(q) {
    var out = [];
    if (q.distortions.some(function (d) { return d.id === 'personalize' || d.id === 'labeling'; })) {
      out.push({ id: 'personalize', text: '把「都是我的问题、我一直这样」换成「具体 + 可变」：这一次、这件事、这个方法没奏效。归因方式变了，行动的余地才会出现。' });
    }
    if (q.distortions.some(function (d) { return d.id === 'overgeneralize' || d.id === 'fortune_telling'; })) {
      out.push({ id: 'overgeneralize', text: '把「一直这样」换成有次数、有范围的描述，你会发现自己其实记得不少例外——那些例外里通常就藏着解法。' });
    }
    if (q.type === 'thirdparty' || q.mindreading) {
      out.push({ id: 'thirdparty', text: '还有一件事值得分开看：你在用「他的行为」解释「你的价值」，这两者没有必然关系。一个人的回应方式，更多反映他此刻的状态与能力，而不是你值不值得被爱。' });
    }
    return out;
  }

  /* ---------- 发展阶段正常化 ---------- */
  function normalize(q) {
    var out = [];
    (q.stages || []).forEach(function (s) { out.push(s.note); });
    if (!out.length) {
      if (q.domain === 'love') out.push('亲密关系里的反复与不确定，是成年早期的核心发展任务（Erikson：亲密对孤独），不是你「不会爱人」。');
      if (q.domain === 'work') out.push('职业上的摇摆通常出现在阶段转换期，它意味着旧目标已经不够用，而不是你能力不行。');
      if (q.domain === 'study') out.push('学习状态的起伏和动机、睡眠、自我效能感都相关，单靠意志力硬撑通常撑不久。');
      if (q.domain === 'growth') out.push('对自我的反复审视，是心理成熟过程中的正常阶段，不需要急着「想通」。');
    }
    return out;
  }

  /* ---------- 边界表达（不该回答的部分怎么说） ---------- */
  function boundary(q) {
    if (q.type === 'thirdparty' || q.mindreading) {
      return '有一件事我得先说清楚：' + (q.persons[0] || '对方') + '心里到底怎么想，我没法替你确认，任何牌也确认不了——那是属于他的部分。我能陪你看的，是你在能控制的这一侧可以怎么做，以及你需要为自己留下什么。';
    }
    if (q.type === 'yesno') {
      return '我不会给你一个「会」或「不会」——那样等于把你的人生决定权交给一副牌。我能给的是：照现在的方向走下去会怎样，以及哪一步是你可以改变的。';
    }
    if (q.type === 'timing') {
      return '时间我只能说快慢，说不出日期。任何声称能算准具体日期的说法，你都可以打个问号。';
    }
    return '';
  }

  /* ---------- 共情三步 ---------- */
  function empathy(q) {
    var feel = q.emotions[0] ? q.emotions[0].zh : null;
    var kw = q.keywords || [];
    var s1 = feel
      ? '你写下这些的时候，最明显的是' + feel + (kw.length ? '——关于' + kw.slice(0, 2).join('、') + '的部分' : '') + '。'
      : '我先把你写的话读了一遍' + (kw.length ? '，特别是' + kw.slice(0, 2).join('、') + '这部分' : '') + '。';
    var s2 = q.emotions.length > 1 ? '同时还有' + q.emotions.slice(1, 3).map(function (e) { return e.zh; }).join('和') + '混在一起，这种混合状态比单一情绪更消耗人。' : '';
    var s3 = '把情绪说出来这件事本身就有作用——研究上叫情绪标注，命名能降低情绪的生理强度。';
    return [s1, s2, s3].filter(Boolean);
  }

  /* ---------- 危机处理 ---------- */
  function crisis(level) {
    return window.QuestionLab.CRISIS_TEXT[level] || [];
  }

  /* ---------- 认知重构 ---------- */
  function reframe(q) {
    return (q.distortions || []).map(function (d) {
      return { name: d.zh, hit: d.hits[0], text: '你说到「' + d.hits[0] + '」，这在认知行为里属于' + d.zh + '。' + d.reframe };
    });
  }

  /* ---------- 建议池：按领域 + 分析结果生成 ---------- */
  function actions(q) {
    var out = [];
    /* 1) 情绪调节 */
    if (q.emotions.length) {
      var r = REGULATE[q.emotions[0].id];
      if (r) out.push({ tag: r.kind, items: r.do.slice(0, 2) });
    }
    /* 2) 依恋 */
    (q.attachment || []).forEach(function (a) { out.push({ tag: '依恋视角', items: [a.note] }); });
    /* 3) 需求 */
    (q.needs || []).forEach(function (n) { out.push({ tag: '需求（' + n.zh + '）', items: [n.lack] }); });
    /* 4) 决策 */
    (q.decision || []).forEach(function (d) { out.push({ tag: '决策心理（' + d.zh + '）', items: [d.move] }); });
    /* 5) 关系类 → 非暴力沟通 */
    if (q.domain === 'love' && q.hasOther) {
      out.push({ tag: '沟通', items: [nvc(q.persons[0], q.events[0])] });
    }
    /* 6) 领域兜底 */
    var fallback = {
      love: '把「我需要从这段关系里得到什么」写下来，三条以内，然后看现在满足了哪几条。',
      work: '把这件事拆成本周能完成的一步，并明确「做完的标准」是什么。',
      study: '固定一个 25 分钟的专注块，只处理最难的那一部分，做完就休息 5 分钟。',
      money: '把数字写出来：现在有多少、每月进出多少、最坏情况能撑几个月。恐惧常常在数字面前变小。',
      growth: '选一个最小的可观察行为（不是想法），连续做七天，用它来重建对自己的信任。'
    };
    out.push({ tag: '基础动作', items: [fallback[q.domain] || fallback.growth] });
    return out;
  }

  window.Psych = {
    REGULATE: REGULATE, empathy: empathy, boundary: boundary, crisis: crisis,
    reframe: reframe, attribution: attribution, normalize: normalize, actions: actions, nvc: nvc
  };
})();
