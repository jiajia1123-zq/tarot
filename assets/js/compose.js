/* ==========================================================
   回答生成层 Compose
   目标：不说「这张牌是什么」，而是「就你问的这件事，牌面怎么看」。
   每一段都要带着对方原话里的词。
   ========================================================== */
(function () {
  'use strict';
  var E = window.TarotEngine, RD = window.TarotRead, P = window.Psych;

  function kw(q, n) { return (q.keywords || []).slice(0, n || 2).join('、'); }
  function field(card, q) {
    var d = card.data;
    var f = q && q.domain ? d[q.domain] : null;
    return f || d[q && q.domain === 'love' ? 'love' : 'up'];
  }
  function orient(entry) { return entry.reversed ? '逆位' : '正位'; }

  /* ---------- 推荐牌数 ---------- */
  function recommend(q) {
    var score = 0, why = [];
    if (q.len > 60) { score += 2; why.push('你写得比较详细'); }
    else if (q.len > 28) { score += 1; }
    if (q.emotions.length >= 2) { score += 2; why.push('里面混着好几种情绪'); }
    if (q.hasOther) { score += 1; why.push('涉及另一个人'); }
    if (q.type === 'decision') { score += 2; why.push('是一个两难选择'); }
    if (q.events.length >= 2) { score += 1; why.push('牵扯不止一件事'); }
    if (q.distortions.length >= 2) { score += 1; }
    if (q.type === 'yesno' && q.len < 20 && score < 2) { score = 0; why = ['问题比较简短直接']; }
    var count = score >= 4 ? 7 : (score >= 2 ? 5 : 3);
    var id = count === 7 ? 'q7' : count === 5 ? 'q5' : 'q3';
    return { count: count, spreadId: id, reason: why.length ? ('因为' + why.join('、') + '，建议抽 ' + count + ' 张。') : ('问题比较聚焦，抽 ' + count + ' 张就够。') };
  }

  /* ---------- 单张牌：织进叙事（不是报菜名） ---------- */
  function weave(entry, q, roleHint) {
    var c = entry.card, d = c.data, pos = entry.pos;
    var topic = kw(q, 1) || '你问的这件事';
    var core = entry.reversed ? d.rev : d.up;
    var dom = q.domain && d[q.domain] ? d[q.domain] : null;
    var parts = [];
    parts.push('在「' + pos.name + '」这一位上是 ' + c.zh + '（' + orient(entry) + '）');
    parts.push(dom ? dom : core);
    if (c.num) parts.push('它处在「' + c.num.stage + '」阶段：' + c.num.logic);
    if (c.arcana === 'major') parts.push('这是一张大阿卡纳，说明它不是琐事，而是你这一段人生的课题：' + (d.core || ''));
    if (c.role) {
      var r = window.COURT_ROLES[c.role];
      parts.push('宫廷牌读作一种角色或状态（' + r.zh + '·' + r.stage + '）：' + (d.person || r.person));
    }
    if (entry.reversed) parts.push(RD.revLens(pos.id));
    var s = parts.join('。').replace(/。。/g, '。');
    if (roleHint) s += '。' + roleHint;
    return s + '。放到你说的「' + topic + '」上，它指的不是一个结果，而是你现在所在的位置。';
  }

  /* ---------- 完整回答 ---------- */
  function answer(q, reading) {
    var cards = reading.result.cards;
    var byRole = {};
    cards.forEach(function (e) { var r = e.pos.role || 'present'; (byRole[r] = byRole[r] || []).push(e); });
    function first(role) { return byRole[role] && byRole[role][0]; }
    var S = [];

    /* 0) 危机优先，其他一切让路 */
    if (q.crisis && q.crisis.level) {
      return {
        crisis: q.crisis.level,
        sections: [{ k: 'crisis', title: q.crisis.level === 2 ? '请先停一下' : '这超出了塔罗能帮的范围', text: P.crisis(q.crisis.level).join('\n\n') }],
        cards: [], actions: [], followups: [], boundary: []
      };
    }

    /* 1) 我听到的是 */
    var s1 = P.empathy(q).join('');
    var nrm = P.normalize(q);
    if (nrm.length) s1 += '\n\n' + nrm[0];
    S.push({ k: 'heard', title: '我听到的是', text: s1 });

    /* 2) 你问的其实是 */
    var s2 = '你问的是「' + q.raw + '」。';
    s2 += '\n\n而在这些问题下面，你真正想要的是：' + q.asks.join('；') + '。';
    if (q.reframe) {
      s2 += '\n\n不过这个问题本身有个坑：' + q.reframe.why + '\n更有用的问法是：「' + q.reframe.good + '」下面的回答就按这个方向来。';
    }
    var bd = P.boundary(q);
    if (bd) s2 += '\n\n' + bd;
    S.push({ k: 'real', title: '你问的其实是', text: s2 });

    /* 3) 牌面在说这件事 */
    var order = ['present', 'hidden', 'other', 'past', 'block', 'outcome', 'action'];
    var s3 = [];
    order.forEach(function (role) {
      (byRole[role] || []).forEach(function (e) {
        if (role === 'block' || role === 'outcome' || role === 'action') return; // 后面单独说
        s3.push(weave(e, q));
      });
    });
    if (!s3.length) s3.push(weave(cards[0], q));
    S.push({ k: 'cards', title: '牌面怎么看这件事', text: s3.join('\n\n') });

    /* 4) 真正卡住你的 */
    var blk = first('block');
    var s4 = '';
    if (blk) s4 += weave(blk, q) + '\n\n';
    var rf = P.reframe(q);
    if (rf.length) s4 += rf.map(function (r) { return r.text; }).join('\n\n') + '\n\n';
    var att = P.attribution(q);
    if (att.length) s4 += att.join('\n\n') + '\n\n';
    (q.needs || []).forEach(function (n) { s4 += '从需求上看，你缺的是' + n.zh + '：' + n.lack + '\n\n'; });
    (q.decision || []).forEach(function (d) { s4 += '这里还有一个' + d.zh + '在作怪：' + d.move + '\n\n'; });
    if (!s4) s4 = '这次牌面没有明显的卡点，说明阻碍不在外部条件，而在「什么时候开始」。';
    S.push({ k: 'block', title: '真正卡住你的', text: s4.trim() });

    /* 5) 你没说出口的 */
    var hid = first('hidden');
    if (hid) {
      var s5 = weave(hid, q);
      (q.attachment || []).forEach(function (a) { s5 += '\n\n' + a.zh + '：' + a.note; });
      if (hid.reversed) s5 += '\n\n逆位在这里特别典型：能量在里面，没有往外走。你已经知道答案，但还没允许自己说出来。';
      S.push({ k: 'hidden', title: '你没说出口的部分', text: s5 });
    }

    /* 6) 接下来 */
    var fut = first('outcome');
    var s6 = '';
    if (fut) s6 += weave(fut, q, '注意，这一位读的是「趋势」，不是定论');
    s6 += (s6 ? '\n\n' : '') + '时间上：' + reading.analysis.timing.text;
    s6 += '\n\n如果这个走向不是你想要的，可以改的地方在两个位置：「' + ((first('block') || {}).pos || {}).name + '」与「' + ((first('action') || {}).pos || {}).name + '」——它们都在你这一侧。';
    S.push({ k: 'future', title: '接下来会怎么发展', text: s6 });

    /* 7) 你可以做的 */
    var act = first('action');
    var acts = P.actions(q);
    var items = [];
    if (act) items.push({ tag: act.pos.name, text: RD.adviceFor(act) });
    acts.forEach(function (a) { a.items.forEach(function (it) { if (items.length < 6) items.push({ tag: a.tag, text: it }); }); });
    var uniq = [], seen = {};
    items.forEach(function (i) { if (i && i.text && !seen[i.text]) { seen[i.text] = 1; uniq.push(i); } });
    S.push({ k: 'todo', title: '这周你可以做的', text: '', list: uniq.slice(0, 5) });

    /* 8) 最后 */
    var last = '牌面只是把你已经知道的东西摆到桌面上，让你不得不看它一眼。';
    last += '\n\n真正做决定的是你，而且你已经比提问之前多知道一点了。';
    if (q.type === 'thirdparty') last += '\n\n关于' + (q.persons[0] || '对方') + '的部分，我只能说到这里——那一部分属于他，不属于牌。';
    S.push({ k: 'last', title: '最后', text: last });

    /* 牌面细节（默认折叠，给想深挖的人） */
    var details = cards.map(function (e, i) {
      var p = reading.positions[i];
      return { n: i + 1, pos: e.pos.name, zh: e.card.zh, en: e.card.en, rev: e.reversed, key: e.card.key,
        text: p.text, advice: p.advice, ask: e.pos.ask, how: e.pos.how, trap: e.pos.trap };
    });

    return {
      crisis: 0,
      sections: S,
      cards: details,
      analysis: reading.analysis,
      followups: suggest(q, byRole),
      boundary: reading.whole.boundary
    };
  }

  /* ---------- 追问建议 ---------- */
  function suggest(q, byRole) {
    var out = [];
    var who = q.persons[0] || '对方';
    if (q.domain === 'love') {
      out.push('如果' + who + '一直不回应，我该怎么办？');
      out.push('我该怎么开口和' + who + '谈这件事？');
      out.push('在这段关系里，我最需要守住的是什么？');
    } else if (q.domain === 'work') {
      out.push('如果这次没成，我的备选方案是什么？');
      out.push('我该怎么跟上司/同事开口谈这件事？');
      out.push('这份工作还值得我继续投入吗？');
    } else if (q.domain === 'study') {
      out.push('接下来一个月我该怎么安排复习？');
      out.push('如果考不上，我还有什么路？');
      out.push('我现在的状态影响效率，该怎么调？');
    } else if (q.domain === 'money') {
      out.push('最坏的情况我能不能承受？');
      out.push('这笔钱我应该现在动还是再等？');
      out.push('我的收入结构该怎么调整？');
    } else {
      out.push('我为什么一直卡在这件事上？');
      out.push('如果我不再等别人改变，我能做什么？');
      out.push('三个月后回头看，我希望自己已经做了什么？');
    }
    if (q.emotions.length) out.push('我这种' + q.emotions[0].zh + '，要怎么处理？');
    if (byRole && byRole.hidden) out.push('我刚刚没说出口的那部分，能再说细一点吗？');
    var uniq = []; out.forEach(function (o) { if (uniq.indexOf(o) < 0 && uniq.length < 4) uniq.push(o); });
    return uniq;
  }

  /* ---------- 追问回答 ---------- */
  function followUp(text, ctx) {
    var q2 = window.QuestionLab.analyze(text);
    if (q2.crisis && q2.crisis.level) {
      return { crisis: q2.crisis.level, sections: [{ k: 'crisis', title: '请先停一下', text: P.crisis(q2.crisis.level).join('\n\n') }], followups: [] };
    }
    var cards = ctx.reading.result.cards, q = ctx.q;
    var byRole = {};
    cards.forEach(function (e) { var r = e.pos.role || 'present'; (byRole[r] = byRole[r] || []).push(e); });
    function pick(role) { return (byRole[role] || [])[0]; }

    /* 根据追问内容选牌 */
    var focus = [];
    if (/(怎么办|怎么做|该说什么|开口|行动)/.test(text)) focus = [pick('action'), pick('block')];
    else if (/(他|她|对方|不回|离开|怎么想)/.test(text)) focus = [pick('other'), pick('hidden')];
    else if (/(多久|什么时候|未来|以后|结果|会不会)/.test(text)) focus = [pick('outcome'), pick('present')];
    else if (/(情绪|难过|焦虑|害怕|累|委屈|生气)/.test(text)) focus = [pick('hidden'), pick('present')];
    else if (/(为什么|一直|反复|卡)/.test(text)) focus = [pick('block'), pick('past')];
    else focus = [pick('present'), pick('block')];
    focus = focus.filter(Boolean);
    if (!focus.length) focus = [cards[0]];

    var S = [];
    var lead = '你接着问：「' + text + '」。';
    if (q2.emotions.length) lead += '\n\n这句话里的' + q2.emotions[0].zh + '比上一句更明显了。';
    if (q2.type === 'thirdparty') lead += '\n\n' + P.boundary(q2);
    S.push({ k: 'heard', title: '关于你这个追问', text: lead });

    var body = focus.map(function (e) { return weave(e, q2); }).join('\n\n');
    var rf = P.reframe(q2);
    if (rf.length) body += '\n\n' + rf.map(function (r) { return r.text; }).join('\n\n');
    var att = P.attribution(q2);
    if (att.length) body += '\n\n' + att.join('\n\n');
    S.push({ k: 'cards', title: '牌面里最相关的两张', text: body });

    var acts = P.actions(q2);
    var items = [];
    acts.forEach(function (a) { a.items.forEach(function (it) { if (items.length < 4) items.push({ tag: a.tag, text: it }); }); });
    var fa = focus[0];
    if (fa && fa.card.data.advice) items.unshift({ tag: '牌面建议', text: fa.card.data.advice });
    S.push({ k: 'todo', title: '具体可以做的一步', text: '', list: items.slice(0, 4) });

    return { crisis: 0, sections: S, cards: [], followups: suggest(q2, byRole).slice(0, 3) };
  }

  window.Compose = { recommend: recommend, answer: answer, followUp: followUp, weave: weave, suggest: suggest };
})();
