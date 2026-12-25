/* ==========================================================
   问题理解层 QuestionLab
   把对方写的一句话拆成：领域 / 提问类型 / 情绪 / 实体 / 认知扭曲 /
   依恋线索 / 发展阶段 / 需求受挫 / 决策偏差 / 危机等级 / 可回显的关键词
   目的：让后面的回答是「针对这个问题」，而不是「这张牌是什么」。
   ========================================================== */
(function () {
  'use strict';

  /* ---------- 词库 ---------- */
  var EMOTIONS = [
    { id: 'anxiety', zh: '焦虑', w: ['焦虑', '紧张', '担心', '害怕', '恐慌', '慌', '睡不着', '失眠', '心神不宁', '忐忑', '不安', '压力', '心跳很快', '惴惴'] },
    { id: 'sadness', zh: '悲伤', w: ['难过', '伤心', '哭', '流泪', '失落', '难受', '心疼', '空虚', '空落落', '低落', '提不起劲', '没意思'] },
    { id: 'grievance', zh: '委屈', w: ['委屈', '不甘心', '不公平', '凭什么', '憋屈', '被忽视', '没人看见'] },
    { id: 'anger', zh: '愤怒', w: ['生气', '愤怒', '气死', '烦', '恼火', '恨', '火大', '忍不了', '受够了'] },
    { id: 'confusion', zh: '迷茫', w: ['迷茫', '不知道', '该怎么办', '没方向', '混乱', '纠结', '选不定', '犹豫', '摇摆', '看不清', '乱'] },
    { id: 'guilt', zh: '内疚自责', w: ['内疚', '对不起', '怪自己', '是我不好', '后悔', '自责', '羞愧', '抱歉', '是我的错'] },
    { id: 'helpless', zh: '无力', w: ['无力', '没办法', '改变不了', '累了', '撑不住', '绝望', '麻木', '耗尽', '没力气', '放弃'] },
    { id: 'lonely', zh: '孤独', w: ['孤独', '一个人', '没人', '孤立', '被排挤', '没人懂', '寂寞'] },
    { id: 'fear_loss', zh: '害怕失去', w: ['怕失去', '怕他离开', '怕她离开', '怕被抛下', '怕分手', '怕被抛', '患得患失'] },
    { id: 'hope', zh: '期待', w: ['期待', '希望', '想要', '盼', '如果可以', '想努力', '愿意试'] },
    { id: 'shame', zh: '羞耻', w: ['丢人', '不敢说', '怕被笑', '不好意思', '见不得人', '很丢脸'] },
    { id: 'tired', zh: '疲惫', w: ['疲惫', '好累', '很累', '消耗', '倦', '想休息'] }
  ];

  var DISTORTIONS = [
    { id: 'catastrophize', zh: '灾难化', w: ['完蛋了', '全完了', '死定了', '没救了', '彻底完了', '天塔了', '人生完了'],
      reframe: '把「全完了」换成一句可以验证的描述：具体哪一件事坏了？它最坏的结果是什么，那个结果你真的无法承受吗？' },
    { id: 'blackwhite', zh: '非黑即白', w: ['要么', '不是就是', '全或无', '彻底失败', '一点用都没有', '完全不'],
      reframe: '现实很少是 0 或 100。如果这件事有 10 分，你现在在几分？剩下的分数里哪些已经做到了？' },
    { id: 'overgeneralize', zh: '过度概括', w: ['总是', '从来', '每次都', '永远', '所有人', '没人会', '一直这么'],
      reframe: '「总是/从来」很少是真的。有没有一次例外？那个例外里你做了什么不一样？' },
    { id: 'mindread', zh: '读心术', w: ['他肯定是', '他一定是', '他就是不', '他心里', '她肯定觉得', '他们一定认为', '对方肯定'],
      reframe: '这是你的推测，还是他亲口说过的事实？如果把它当成一个假设，你可以用什么方式去验证（而不是继续猜）？' },
    { id: 'should', zh: '应该句式', w: ['我应该', '我必须', '我不得不', '怎么能不', '本来就该'],
      reframe: '把「应该」换成「我希望」或「我选择」，看看哪些是真的重要，哪些只是外界放进去的声音。' },
    { id: 'personalize', zh: '个人化归因', w: ['都是我的错', '是我不好', '怪我', '因为我才', '我连累了'],
      reframe: '一件事的结果很少只由一个人造成。把因素列成三栏：我的、对方的、环境的——你那一栏真的占 100% 吗？' },
    { id: 'labeling', zh: '贴标签', w: ['我就是个废物', '我是失败者', '我很差劲', '我真没用', '我是个累赘', '我不配'],
      reframe: '你在用一个词总结一个复杂的人。把「我是废物」改成「我在这件事上还没做到」，感受会不一样。' },
    { id: 'emotional_reasoning', zh: '情绪推理', w: ['我觉得他不喜欢我所以', '我感觉肯定不行', '既然这么难受那就说明'],
      reframe: '情绪是真实的信号，但不是证据。把「我感觉」和「我知道」分开写，看看还剩多少。' },
    { id: 'discount_positive', zh: '否定正面信息', w: ['就算也不算', '那只是运气', '谁都可以', '这不算什么'],
      reframe: '你把好的部分归给运气，把坏的部分归给自己。试试反过来归因一次，看看会发生什么。' },
    { id: 'fortune_telling', zh: '预测失败', w: ['肯定不行', '一定会失败', '不可能成功', '注定'],
      reframe: '你在提前替未来下结论。如果把它从「一定不行」改成「我现在还不知道」，你愿意先做一个小实验吗？' }
  ];

  var ATTACHMENT = [
    { id: 'anxious', zh: '焦虑型线索', w: ['不回我', '已读不回', '秒回', '一直在等', '忍不住找他', '忍不住找她', '反复看手机', '怕他离开', '怕她离开', '总是我先', '他是不是不喜欢我了', '需要他确认'],
      note: '你的神经系统把「没回应」读成了「被抛弃」。这不是你矫情，是依恋系统的正常报警；但报警不等于真的有火。' },
    { id: 'avoidant', zh: '回避型线索', w: ['不想说', '自己扑', '不想依赖', '保持距离', '需要空间', '不想麻烦别人', '一个人就好', '不想解释'],
      note: '你习惯自己消化，这让你很能撑，但也让别人没机会靠近。独处是恢复，长期封闭是代价。' },
    { id: 'fearful', zh: '又靠近又想逃', w: ['又想靠近又想逃', '既想又害怕', '靠近就想跑'],
      note: '同时想要亲密与安全，这是很消耗的状态。先不急着做关系里的决定，先让自己稳定下来。' }
  ];

  var NEEDS = [
    { id: 'autonomy', zh: '自主感', w: ['被控制', '没有选择', '被逼', '不得不', '他们替我决定', '身不由己', '只能听'],
      lack: '你失去的是「选择权」的感觉。即使现实选项有限，找出其中一件完全由你决定的小事，先把它拿回来。' },
    { id: 'competence', zh: '胜任感', w: ['做不好', '学不会', '比不过', '失败', '跟不上', '能力不够', '总出错'],
      lack: '你缺的不是能力，是「能看到自己在进步」的反馈。把目标切小到一周内能完成的程度，让胜任感重新积累。' },
    { id: 'relatedness', zh: '归属感', w: ['没人懂', '插不上话', '被排挤', '孤独', '没有朋友', '不被接纳', '一个人'],
      lack: '归属感受损时，人会不自觉把注意力全部放在一个关系上。先恢复一两条轻的连接（旧友、兴趣小组），比重建一段重要关系容易。' }
  ];

  var DECISION = [
    { id: 'sunk_cost', zh: '沉没成本', w: ['已经投入', '都这么多年', '已经花了', '不甘心就这样', '都到这步了', '付出了那么多'],
      move: '已经投入的不会因为你继续而回来。试试只问一句：如果今天是第一天，我还会选它吗？' },
    { id: 'loss_aversion', zh: '损失厌恶', w: ['怕失去', '万一没了', '不敢辞', '不敢分', '怕后悔', '不敢换'],
      move: '人对损失的痛感约为同等收益快感的两倍。把「失去什么」与「得到什么」写在同一张纸上，用同一把尺量。' },
    { id: 'overload', zh: '选择过载', w: ['选项太多', '不知道选哪个', '每个都不错', '太多选择'],
      move: '选项越多越难满意。先定三条「必要条件」，把不满足的直接删掉，只在前三个里选。' },
    { id: 'confirmation', zh: '确认偏误', w: ['我只看到', '越看越觉得', '他每次都这样'],
      move: '人在焦虑时会只搜集支持自己担心的证据。主动找三个反例，哪怕它们看起来很小。' }
  ];

  var EVENTS = ['面试', '笔试', '考试', '考研', '考公', '考编', '论文', '答辩', '实习', '入职', '辞职', '离职', '跳槽', 'offer', '升职', '加薪', '汇报', '项目', '创业', '开店', '分手', '复合', '表白', '相亲', '恋爱', '异地', '同居', '结婚', '订婚', '离婚', '冷战', '拉黑', '删了', '出轨', '搬家', '租房', '买房', '怀孕', '生育', '带娃', '和父母', '家里', '健康', '体检', '体重', '健身'];
  var PERSONS = ['他', '她', '对方', '前任', '男朋友', '女朋友', '男友', '女友', '老公', '老婆', '丈夫', '妻子', '喜欢的人', '暗恋', '暧昧对象', '同事', '上司', '老板', '导师', '老师', '爸', '妈', '父母', '家人', '朋友', '室友', '同学', '孩子'];
  var STAGES = [
    { id: 'student', zh: '学生 / 探索期', w: ['大学', '在校', '学生', '实习', '考研', '考公', '毕业', '应届', '论文', '宿舍'],
      note: '15–24 岁在生涯发展上属于「探索期」，任务就是试错与排除，不是马上选定一生。迷茫是发展任务，不是你的失败。' },
    { id: 'earlycareer', zh: '职业初期 / 建立期', w: ['刚工作', '人新人', '第一份工作', '转行', '跳槽', '入职一年', '职场新人'],
      note: '25–44 岁是生涯「建立期」，同时面对亲密关系与事业的双重任务。两边都不稳是正常的，不需要同时解决。' },
    { id: 'midlife', zh: '中年 / 繁衍期', w: ['35岁', '四十', '中年', '上有老下有小', '职业瓶颈', '中年危机'],
      note: '这个阶段的核心任务是「繁衍与传承」（带人、创造、留下东西），而不是继续拼输赢。瓶颈感往往来自旧目标已经完成。' },
    { id: 'intimacy', zh: '亲密关系阶段', w: ['单身', '找不到对象', '不想恋爱', '亲密关系', '同居', '结婚'],
      note: '成年早期的核心任务是「亲密对孤独」。亲密能力不是天赋，是可以练的：先能向一个人暴露真实的自己。' }
  ];

  /* 危机识别：宁可误判，不可漏判 */
  var CRISIS = [
    { level: 2, zh: '立即风险', w: ['自杀', '想死', '不想活', '活不下去', '结束自己', '结束生命', '割脉', '割腕', '自残', '跳楼', '跳下去', '吃药死', '上吊', '死了算了', '不想醒来'] },
    { level: 2, zh: '安全风险', w: ['家暴', '打我', '打他', '打她', '威胁我', '强好', '被侵犯', '跟踪我', '控制我的人身'] },
    { level: 1, zh: '需专业支持', w: ['抑郁', '抑郁症', '焦虑症', '惊恐发作', '创伤', 'PTSD', '双相', '幻听', '听到声音', '暴食', '厌食', '已经很久没睡', '崩溃'] }
  ];
  var CRISIS_TEXT = {
    2: ['我现在要停下来，不谈牌。',
        '你写的内容让我担心你当下的人身安全。请先做一件事：联系一个你现在能联系到的人（家人、朋友、同事都可以），告诉他你现在很难受。',
        '如果身边没有人，或你已经有具体计划，请立即拨打：<b>12356</b>（全国心理援助热线，24 小时）、<b>010-82951332</b>（北京心理危机研究与干预中心）、<b>400-161-9995</b>（希望 24 热线）；如有即时危险请拨 <b>110</b> 或 <b>120</b>。',
        '塔罗不能处理这个层面的痛苦，任何占卜都不能。你需要的不是答案，是陆地上的人。',
        '如果你愿意，等安全一些了再回来，我们可以只谈你今天能做的最小一步。'],
    1: ['你提到的内容已经超出了塔罗可以帮忙的范围。',
        '牌可以陪你梳理思路，但它不能评估、也不能处理临床层面的困扰。如果你已经持续一段时间出现这些情况，请先找精神科医生或心理咨询师做一次专业评估。',
        '在得到专业支持之前，我建议不要做大决定（辞职、分手、搬家）。',
        '如果你愿意，我可以只陪你谈「这周怎么让自己好过一点」，但不会给你任何关于症状或诊断的说法。']
  };

  function hits(text, words) {
    var out = [];
    words.forEach(function (w) { if (text.indexOf(w) > -1) out.push(w); });
    return out;
  }

  /* ---------- 主分析 ---------- */
  function analyze(raw) {
    var text = String(raw || '').trim();
    var lower = text.toLowerCase();
    var res = { raw: text, len: text.length };

    /* 1) 危机优先 */
    res.crisis = { level: 0, kinds: [], hits: [], text: null };
    CRISIS.forEach(function (c) {
      var h = hits(text, c.w);
      if (h.length) {
        res.crisis.kinds.push(c.zh); res.crisis.hits = res.crisis.hits.concat(h);
        if (c.level > res.crisis.level) res.crisis.level = c.level;
      }
    });
    if (res.crisis.level) res.crisis.text = CRISIS_TEXT[res.crisis.level];

    /* 2) 领域 */
    var score = { love: 0, work: 0, study: 0, money: 0, growth: 0 };
    var DL = {
      love: ['喜欢', '爱', '恋', '分手', '复合', '表白', '相亲', '暧昧', '男朋友', '女朋友', '男友', '女友', '老公', '老婆', '丈夫', '妻子', '婚姻', '结婚', '离婚', '出轨', '冷战', '异性', '对象', '前任', '约会', '亲密', '异地', '另一半', '伴侣', '爱人', '心动', '情感', '单身', '他', '她'],
      work: ['工作', '职场', '公司', '上司', '老板', '同事', '升职', '加薪', '辞职', '离职', '跳槽', 'offer', '面试', '项目', '汇报', '客户', '团队', '创业', '副业', '转行', '实习'],
      study: ['学习', '考试', '考研', '考公', '考编', '论文', '答辩', '上课', '成绩', '复习', '证书', '备考', '学校', '专业', '导师'],
      money: ['钱', '财务', '存款', '房贷', '房租', '负债', '债务', '投资', '理财', '基金', '股票', '工资', '收入', '买', '卖', '生意', '现金流'],
      growth: ['自己', '成长', '性格', '习惯', '情绪', '自信', '内耗', '焦虑', '迷茫', '意义', '方向', '状态', '拖延', '自律', '价值感']
    };
    Object.keys(DL).forEach(function (k) { score[k] = hits(text, DL[k]).length; });
    var best = Object.keys(score).sort(function (a, b) { return score[b] - score[a]; })[0];
    res.domainScore = score;
    res.domain = score[best] > 0 ? best : 'growth';
    res.domainAuto = score[best] > 0;

    /* 3) 提问类型 */
    res.type = 'open';
    var OTHER = '(他|她|对方|前任|老公|老婆|丈夫|妻子|男朋友|女朋友|男友|女友|喜欢的人|暧昧对象)';
    var MIND = '(在想|心里|想法|到底|爱不爱|喜不喜欢|不喜欢我|在乎|变心|离开我|会不会回来|会不会离开|是不是不喜欢|为什么不|不理我|已读不回|不回我|冷淡|敷衍|想什么)';
    var mindRe = new RegExp(OTHER + '.{0,18}' + MIND);
    res.mindreading = mindRe.test(text);
    if (/(他|她|对方|前任|老公|老婆|男朋友|女朋友).{0,12}(在想|心里|想法|到底|爱不爱|会不会|是不是|为什么不)/.test(text)) res.type = 'thirdparty';
    else if (res.mindreading && /(怎么办|怎么做|该不该|要不要)/.test(text)) res.type = 'mixed';
    else if (/(什么时候|多久|几个月|几天|年内|年前)/.test(text)) res.type = 'timing';
    else if (/(会不会|能不能|是不是|可以吗|行不行|要不要|该不该)/.test(text)) res.type = 'yesno';
    else if (/(还是|两个|哪一个|选 a|选 b|A 还是 B)/i.test(text)) res.type = 'decision';
    else if (/(我该怎么办|怎么做|如何|怎么面对|怎么放下)/.test(text)) res.type = 'howto';

    /* 4) 情绪 */
    res.emotions = [];
    EMOTIONS.forEach(function (e) {
      var h = hits(text, e.w);
      if (h.length) res.emotions.push({ id: e.id, zh: e.zh, hits: h, n: h.length });
    });
    res.emotions.sort(function (a, b) { return b.n - a.n; });

    /* 5) 认知扭曲 */
    res.distortions = [];
    DISTORTIONS.forEach(function (d) {
      var h = hits(text, d.w);
      if (h.length) res.distortions.push({ id: d.id, zh: d.zh, hits: h, reframe: d.reframe });
    });

    /* 6) 依恋线索 */
    res.attachment = [];
    ATTACHMENT.forEach(function (a) { var h = hits(text, a.w); if (h.length) res.attachment.push({ id: a.id, zh: a.zh, hits: h, note: a.note }); });

    /* 7) 需求受挫（自我决定论） */
    res.needs = [];
    NEEDS.forEach(function (n) { var h = hits(text, n.w); if (h.length) res.needs.push({ id: n.id, zh: n.zh, hits: h, lack: n.lack }); });

    /* 8) 决策偏差 */
    res.decision = [];
    DECISION.forEach(function (d) { var h = hits(text, d.w); if (h.length) res.decision.push({ id: d.id, zh: d.zh, hits: h, move: d.move }); });

    /* 9) 发展阶段 */
    res.stages = [];
    STAGES.forEach(function (s) { var h = hits(text, s.w); if (h.length) res.stages.push({ id: s.id, zh: s.zh, hits: h, note: s.note }); });

    /* 10) 实体与事件 */
    res.persons = PERSONS.filter(function (p) { return text.indexOf(p) > -1; });
    res.events = EVENTS.filter(function (e) { return lower.indexOf(e.toLowerCase()) > -1; });
    res.hasOther = res.persons.some(function (p) { return ['他', '她', '对方', '前任', '男朋友', '女朋友', '老公', '老婆', '丈夫', '妻子', '喜欢的人', '暧昧对象'].indexOf(p) > -1; });

    /* 11) 可回显的关键词（让回答看起来真的在听） */
    res.keywords = extractKeywords(text);

    /* 12) 对方真正想要的 */
    res.asks = inferAsks(res);

    /* 13) 建议的提问改写 */
    res.reframe = reframe(res);

    return res;
  }

  function extractKeywords(text) {
    var out = [];
    /* 事件词优先 */
    EVENTS.forEach(function (e) { if (text.indexOf(e) > -1 && out.indexOf(e) < 0) out.push(e); });
    /* 引号内 / 书名号内的内容 */
    var quoted = text.match(/[「「"']([^」」"']{2,20})[」」"']/g);
    if (quoted) quoted.forEach(function (q) { var s = q.slice(1, -1); if (out.indexOf(s) < 0) out.push(s); });
    /* 情绪词 */
    EMOTIONS.forEach(function (e) { e.w.forEach(function (w) { if (text.indexOf(w) > -1 && out.indexOf(w) < 0 && out.length < 12) out.push(w); }); });
    /* 名词块：2-6 字的连续汉字片段（粗略，用于回显） */
    if (out.length < 3) {
      var chunks = text.replace(/[，。？！、；：\s,.?!;:"'「」]/g, '|').split('|').filter(function (c) { return c.length >= 2 && c.length <= 8; });
      chunks.slice(0, 4).forEach(function (c) { if (out.indexOf(c) < 0) out.push(c); });
    }
    return out.slice(0, 8);
  }

  function inferAsks(r) {
    var a = [];
    if (r.type === 'thirdparty') a.push('想知道对方的心意（但这部分我们无法也不应替他回答）');
    if (r.type === 'yesno') a.push('想要一个确定的答案，好让自己不用再悬着');
    if (r.type === 'timing') a.push('想知道还要多久，好判断自己要不要继续等');
    if (r.type === 'decision') a.push('想在两个选项之间被推一把');
    if (r.type === 'howto') a.push('想知道具体可以做什么');
    if (r.emotions.length) a.push('想被听见、被说中——先处理情绪，再处理事情');
    if (r.distortions.length) a.push('需要从反复回旋的想法里出来');
    if (!a.length) a.push('想看清现在的处境与下一步');
    return a;
  }

  function reframe(r) {
    if (r.type === 'thirdparty') return {
      bad: r.raw,
      good: '在这段关系里，我可以做什么、以及我需要放下什么？',
      why: '对方的内心不属于我们，也不属于任何牌阵。把问题拉回到你这边，答案才有用。'
    };
    if (r.type === 'yesno') return {
      bad: r.raw,
      good: '为了让我想要的结果更可能发生，我现在能做的是什么？',
      why: '是/否式提问会把控制权交出去；换成行动式提问，你会拿回一部分主动权。'
    };
    if (r.type === 'timing') return {
      bad: r.raw,
      good: '在等待的这段时间里，我该怎么安排自己？',
      why: '时间只能估快慢，不能给日期；但等待期怎么用，完全在你手上。'
    };
    return null;
  }

  /* ================= 扩充词库 v2 =================
     口语、网络语、职场与学业场景、社会比较、新的需求维度 */
  function addWords(id, words) {
    var e = null;
    EMOTIONS.forEach(function (x) { if (x.id === id) e = x; });
    if (!e) return;
    words.forEach(function (w) { if (e.w.indexOf(w) < 0) e.w.push(w); });
  }
  addWords('sadness', ['emo', '破防', '心酸', '意难平', '心里空', '堵得慌', '想哭', '眼泪']);
  addWords('helpless', ['绷不住', '麻了', '麻木', '行尸走肉', '撑不下去', '没力气', '不想动', '摆烂', '躺平']);
  addWords('anxiety', ['内耗', '精神内耗', '反复想', '一直想', '脑子里全是', '翻来覆去', '越想越', '停不下来', '心慌', '惴惴不安']);
  addWords('anger', ['烦躁', '烦死了', '一点就炸', '憋屈', '上头', '气不打一处来', '想发火']);
  addWords('shame', ['不配', '配不上', '拖累', '丢脸', '没脸']);
  addWords('anxiety', ['反复', '一直在想', '想个不停', '放不下', '悬着']);
  addWords('confusion', ['拧巴', '选不出来', '乱成一团', '不知道要什么', '没头绪']);
  addWords('lonely', ['没人陪', '一个人扑', '没人问我', '被剩下', '没人联系']);
  addWords('grievance', ['白做了', '没人看见', '凭什么是我', '不公平', '被忽视']);

  EMOTIONS.push({ id: 'numb', zh: '麻木失感', w: ['没感觉', '无所谓了', '提不起兴趣', '空空的', '不痛不痒'] });
  EMOTIONS.push({ id: 'rush', zh: '急躁', w: ['急', '赶时间', '等不了', '想马上', '赶紧', '来不及'] });

  ['秋招', '春招', '校招', '社招', '上岸', '调剂', '二战', '三战', '延毕', '开题', '中期', '答辩', '转正', '试用期', '述职', '汇报', '裁员', '被优化', '背锅', '内卷', '加班', '裸辞', 'gap', '待业', '副业', '自媒体', '直播', '接单', '房租', '催婚', '催生', '婆媳', '彩礼', '异地恋', '冷暴力', 'PUA', '暧昧期', '断联', '复联', '官宣', '见家长', '体检报告', '考研复试', '考编', '考证', '雅思', '托福'].forEach(function (w) { if (EVENTS.indexOf(w) < 0) EVENTS.push(w); });

  /* 口语变体补充：子串匹配要注意「男朋友」不包含「男友」这类情况 */
  (function () {
    var lab = null;
    DISTORTIONS.forEach(function (d) { if (d.id === 'labeling') lab = d; });
    if (lab) ['是个废物', '是废物', '我很失败', '感觉自己很失败', '我什么都做不好', '我很没用', '自己很没用', '我太差了', '我不行', '一事无成', '没出息'].forEach(function (w) { if (lab.w.indexOf(w) < 0) lab.w.push(w); });
  })();
  DISTORTIONS.push({ id: 'giveup', zh: '放弃式推理', w: ['反正', '算了', '都一样', '没意义', '有什么用', '做了也没用'],
    reframe: '「反正」是一个结论，不是一个事实。它通常出现在你已经累到不想再试的时候——先休息，不要在这个状态下下结论。' });
  DISTORTIONS.push({ id: 'unfair', zh: '不公平比较', w: ['凭什么是我', '为什么总是我', '别人都可以', '就我不行'],
    reframe: '「凭什么是我」背后是一份合理的委屈。但比较只能告诉你差距，不能告诉你下一步。把问题换成「我现在手上有什么」。' });
  DISTORTIONS.push({ id: 'impossible', zh: '绝对化否定', w: ['不可能', '根本没机会', '永远不会', '注定失败'],
    reframe: '把「不可能」换成「我还没找到方法」，它就从结论变成了任务。' });

  ATTACHMENT.push({ id: 'testing', zh: '试探与拉扯', w: ['试探', '欲擒故纵', '冷处理', '故意不回', '不主动', '总是我先', '秒回才安心', '查岗', '考验他', '考验她'],
    note: '试探是把「我需要确认」包装成「看他会不会」。短期能缓解焦虑，长期会磨掉信任。直接把需要说出来，比试一百次有用。' });
  ATTACHMENT.push({ id: 'overgive', zh: '过度付出', w: ['什么都为他做', '一直在付出', '我付出那么多', '他什么都不做', '只有我在维护'],
    note: '过度付出常常是为了换取确定性，但它会让对方退到「接受」的位置，你则越来越委屈。试着把付出减一半，看看关系会怎么变。' });

  NEEDS.push({ id: 'recognition', zh: '被认可', w: ['没人肯定', '不被认可', '没人在乎', '看不到我的努力', '不被看见', '白干了'],
    lack: '被看见的需求没被满足时，人会不自觉加大付出，反而更累。先把成果写下来给自己看，再决定要不要向特定的人要一句肯定。' });
  NEEDS.push({ id: 'safety', zh: '安全感', w: ['不稳定', '不确定', '没底', '随时会', '怕变动', '没有保障', '悬着'],
    lack: '安全感受损时，人会把注意力全部放在监控风险上，反而没余力去建设。先做一件能增加确定性的具体事：存一笔钱、问清一个条件、定一个时间点。' });
  NEEDS.push({ id: 'meaning', zh: '意义感', w: ['没意思', '不知道为什么', '没价值', '没目标', '空转', '混日子'],
    lack: '意义感不是想出来的，是做出来的：找一件对别人有具体用处的小事，连续做两周，比追问「人生意义」有效。' });

  DECISION.push({ id: 'statusquo', zh: '现状偏差', w: ['先这样吧', '不敢变', '维持现状', '习惯了', '就这样吧'],
    move: '不变也是一种选择，而且是有代价的选择。把「维持现状一年的代价」写出来，和改变的代价放在一起比。' });
  DECISION.push({ id: 'anchor', zh: '锚定效应', w: ['他以前对我很好', '刚开始不是这样', '原本可以', '当初要是'],
    move: '你在用过去的版本评价现在的人。把「以前」与「最近三个月」分开列，决定要基于后者。' });
  DECISION.push({ id: 'compare', zh: '社会比较', w: ['别人都', '同龄人', '同学都', '人家已经', '落后了', '赶不上'],
    move: '比较只产生焦虑，不生成路径。把参照系换成三个月前的自己。' });

  STAGES.push({ id: 'jobhunt', zh: '求职 / 待业期', w: ['秋招', '春招', '校招', '求职', '待业', 'gap', '空窗期', '没有 offer', '上岸'],
    note: '求职期的自我怀疑非常普遍，它反映的是市场供需与运气，不是你的价值。把「拿到 offer」与「我值不值得」分成两件事。' });
  STAGES.push({ id: 'newparent', zh: '新手父母期', w: ['带娃', '生完孩子', '产后', '育儿', '当爸', '当妈'],
    note: '身份转变期会同时带来幸福感与自我丢失感，两者并存是正常的，不代表你做错了什么。' });

  CRISIS.forEach(function (c) {
    if (c.level === 2) ['消失算了', '不想醒来', '一了百了', '走了算了'].forEach(function (w) { if (c.w.indexOf(w) < 0) c.w.push(w); });
    if (c.level === 1) ['活着没劲', '生无可恋', '自暴自弃', '整夜睡不着', '连续失眠'].forEach(function (w) { if (c.w.indexOf(w) < 0) c.w.push(w); });
  });


  /* 词库补充必须放在所有 push 之后，否则找不到目标条目 */
  (function () {
    function extend(list, id, words) {
      var t = null;
      list.forEach(function (x) { if (x.id === id) t = x; });
      if (t) words.forEach(function (w) { if (t.w.indexOf(w) < 0) t.w.push(w); });
    }
    extend(NEEDS, 'recognition', ['没人看见', '没人看到', '看不见我', '没人认可', '没人在意', '付出没人', '没得到肯定']);
    extend(NEEDS, 'safety', ['心里没底', '悬着心', '不踏实']);
    extend(NEEDS, 'meaning', ['混着', '不知道为什么活', '提不起劲']);
    extend(DECISION, 'compare', ['别人家', '同事都', '朋友都', '同届']);
    extend(DISTORTIONS, 'unfair', ['为什么是我', '凭什么总是我']);
    extend(EMOTIONS.filter(function (e) { return e.id === 'anxiety'; })[0] ? [] : [], 'x', []);
  })();

  window.QuestionLab = { analyze: analyze, EMOTIONS: EMOTIONS, DISTORTIONS: DISTORTIONS, ATTACHMENT: ATTACHMENT, NEEDS: NEEDS, DECISION: DECISION, STAGES: STAGES, EVENTS: EVENTS, CRISIS_TEXT: CRISIS_TEXT };
})();
