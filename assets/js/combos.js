/* ==========================================================
   塔罗馆 · 合读规则库 Combos
   单张牌义是词典，牌与牌之间才是句子。这里存的是「两张牌同时出现时，
   它们合起来在说什么」，以及牌阵层面的结构规则。
   规则类型：
     pair    两张具体牌（不分先后）
     typed   一张具体牌 + 一类牌（如 major+suit）
     number  同数字重复
     suit    同花色集中 / 四花色齐 / 缺花色
     court   宫廷牌组合
     pos     位置对（过去→未来、阻碍×结果、表里矛盾）
     rev     逆位聚集
   ========================================================== */
(function () {
  'use strict';

  /* ---------- 两张具体牌 ---------- */
  var PAIRS = [
    /* 大牌 × 大牌 */
    { a: ['fool', 'magician'], tag: '从零到有', text: '愚者与魔术师一起出现，是「开始」与「能做」凑齐了：你不只有了想法，手上也确实有工具。这种组合最怕的是准备过头——你已经可以动手了。' },
    { a: ['fool', 'world'], tag: '一轮结束，一轮开始', text: '世界与愚者首尾相接：一个周期真的完成了，下一步不是继续加码，而是清空再出发。适合做正式的收尾与告别。' },
    { a: ['magician', 'devil'], tag: '能力被用错地方', text: '魔术师的执行力遇上恶魔的束缚：你很有办法，但这些办法正在服务于一个捆住你的东西（钱、认可、某个人）。先问能力在为谁打工。' },
    { a: ['magician', 'strength'], tag: '刚柔并济', text: '意志与耐力同时在位，这是能把难事做成的组合。关键不是更用力，而是更持久。' },
    { a: ['priestess', 'moon'], tag: '双重迷雾', text: '女祭司与月亮都指向「还看不清」：此时任何结论都太早。你需要的不是答案，是更多信息与更平静的心。' },
    { a: ['priestess', 'hermit'], tag: '向内走', text: '两张牌都在让你退出噪音：这段时间不适合征求很多人意见，适合安静地想清楚自己到底要什么。' },
    { a: ['empress', 'emperor'], tag: '滋养与结构', text: '皇后与皇帝同时出现，是「照顾」与「规则」的配对：一段关系或一件事，既需要温度也需要边界，缺一个都会失衡。' },
    { a: ['empress', 'star'], tag: '慢慢长出来', text: '丰饶与希望叠加，这是恢复期的组合。不要催它，按节奏浇灌就会长。' },
    { a: ['emperor', 'justice'], tag: '按规则办', text: '结构与公正同时出现：这件事该走正式流程、该白纸黑字、该明确权责，靠人情含糊过去会留后患。' },
    { a: ['emperor', 'tower'], tag: '权威被撼动', text: '原本稳固的结构遇到突变：可能是一个规则改了、一个人走了、一个依靠倒了。先保安全，再谈重建。' },
    { a: ['hierophant', 'devil'], tag: '被规矩困住', text: '传统与束缚叠加：你遵守的那套「应该」，正在变成绑住你的绳子。分清哪些规矩在保护你，哪些只是习惯。' },
    { a: ['hierophant', 'judgement'], tag: '重新评估信念', text: '一套长期相信的东西正在被重新审视。这不是背叛，是长大。' },
    { a: ['lovers', 'devil'], tag: '吸引里有束缚', text: '强烈的吸引与不自由同时存在：这段关系里有一部分是喜欢，有一部分是放不下或不甘心。把两者分开看。' },
    { a: ['lovers', 'justice'], tag: '公平的选择', text: '选择摆在面前，而牌面强调对等：不要选让你长期委屈的那个，也不要选让你占便宜却心虚的那个。' },
    { a: ['lovers', 'twopaths_marker'], tag: '', text: '' },
    { a: ['chariot', 'wheel'], tag: '顺势加速', text: '意志与时机同时对上：这是可以主动推进的窗口期，动作快一点，但方向要稳。' },
    { a: ['chariot', 'tower'], tag: '硬冲会撞墙', text: '想猛推的劲头遇上了不可控的变动。这时候加速只会撞上突然的变化，先看清路况。' },
    { a: ['strength', 'devil'], tag: '欲望与自律的拉扯', text: '你一边想控制自己，一边被拉着走。别用「忍」硬扛，用替代方案：给那股劲一个别的出口。' },
    { a: ['strength', 'nineofswords_marker'], tag: '', text: '' },
    { a: ['hermit', 'hangedman'], tag: '主动暂停', text: '隐士与倒吊人都在说「停下来」：这不是停滞，是有意识的悬置。给自己一个明确的期限，到期再决定。' },
    { a: ['hermit', 'fool'], tag: '想清楚了再跳', text: '独处之后是新的出发：你已经想明白了一些事，现在缺的是勇气而不是答案。' },
    { a: ['wheel', 'world'], tag: '周期收口', text: '转了一圈回到原点，但你不是原来的你。适合总结、归档、然后开新篇。' },
    { a: ['wheel', 'tower'], tag: '突然转向', text: '外部变化来得比预期快，而且不由你决定。你能做的只有一件事：让自己有得选（现金、技能、关系各留一条备份）。' },
    { a: ['justice', 'judgement'], tag: '清算时刻', text: '两张牌都关于「结算」：该算的账要算清，该说的话要说清，该负的责任要认。之后才能真正翻篇。' },
    { a: ['hangedman', 'death'], tag: '不肯放手所以更痛', text: '悬置与结束同时出现：事情其实已经完了，痛是因为你还吊在那里。松手的动作比想通更重要。' },
    { a: ['death', 'star'], tag: '崩塌后的疗愈', text: '这是最好的转变组合之一：结束是真的，希望也是真的。允许自己先难过一段，然后按新的方向重建。' },
    { a: ['death', 'judgement'], tag: '彻底的重生', text: '一次不可逆的结束，加上一次觉醒。旧身份会掉，新的会来。别急着填补空档。' },
    { a: ['death', 'tenofwands_marker'], tag: '', text: '' },
    { a: ['temperance', 'devil'], tag: ' moderation 的考验', text: '节制与放纵同时出现：你正在两个极端之间摇摆。目标不是彻底禁欲，是找到能长期维持的那个量。' },
    { a: ['temperance', 'chariot'], tag: '快慢之间', text: '一边想冲，一边要稳。可行的做法是：定一个冲刺期（比如两周），到期强制复盘。' },
    { a: ['devil', 'tower'], tag: '束缚被强行打断', text: '一直困住你的东西，可能以一次突发变动的方式结束。过程不好受，但结果往往是解放。' },
    { a: ['tower', 'sun'], tag: '震后见光', text: '塔倒了，但太阳出来了：这次震荡会带走一些假的，留下真的。别在情绪最烈的时候做长期决定。' },
    { a: ['tower', 'star'], tag: '废墟上的希望', text: '崩塌之后有疗愈。现在最重要的不是重建多快，而是先让自己活下来、睡好觉。' },
    { a: ['star', 'moon'], tag: '希望与怀疑交替', text: '你一边相信会变好，一边又忍不住担心。这种反复很正常，它说明你在恢复中，而不是没恢复。' },
    { a: ['star', 'sun'], tag: '明确的向好', text: '两张最亮的牌同时出现：方向清楚、状态回升、努力会被看见。适合把计划公开出来，借外力推进。' },
    { a: ['moon', 'nineofswords_marker'], tag: '', text: '' },
    { a: ['moon', 'sevenofcups_marker'], tag: '', text: '' },
    { a: ['sun', 'world'], tag: '圆满', text: '成功与完成叠加：这一阶段可以正式收官，并且值得庆祝。别急着开始下一件，先让自己收下这份成果。' },
    { a: ['judgement', 'world'], tag: '召唤与完成', text: '你听到了一个更大的召唤，而手上的事也接近收尾。适合把旧事结清，然后回应那个召唤。' },
    { a: ['judgement', 'fool'], tag: '第二次开始', text: '觉醒之后是新的出发：这一次你不是什么都不懂，而是带着经验重来。' },

    /* 大牌 × 小牌类型 */
    { a: ['death', 'suit:cups'], tag: '情感的告别', text: '结束的主题落在情感上：可能是关系形态的改变，也可能是你对某段感情的期待需要更新。' },
    { a: ['death', 'suit:wands'], tag: '热情的熄火', text: '结束的主题落在行动上：曾经让你兴奋的事现在推不动了，这不是懒，是它对你已经完成了作用。' },
    { a: ['death', 'suit:pentacles'], tag: '现实层面的结束', text: '结束落在具体资源上：一份收入、一个岗位、一种生活方式。先算清现金流，再谈情绪。' },
    { a: ['tower', 'suit:swords'], tag: '认知的崩塌', text: '塔落在思维上：一个你深信的判断被推翻了。痛，但这通常是最有价值的一次更新。' },
    { a: ['devil', 'suit:pentacles'], tag: '被钱或安全感绑住', text: '束缚落在现实层面：因为钱、房、稳定而留在不该留的地方。把「留下来的代价」也算进账里。' },
    { a: ['devil', 'suit:cups'], tag: '情感上的上瘾', text: '束缚落在情感上：明知道不合适却离不开。这不是爱得深，是戒断反应。' },
    { a: ['hermit', 'suit:swords'], tag: '想太多而独处', text: '独处加上反复思考，容易越想越沉。给思考设一个截止时间，然后必须做一件身体上的事。' },
    { a: ['chariot', 'suit:wands'], tag: '全力冲刺', text: '意志与行动力叠加，这是推进速度最快的组合之一。注意别把身边的人甩在后面。' },
    { a: ['empress', 'suit:pentacles'], tag: '实在的丰盛', text: '滋养落在现实层面：收入、身体、生活环境都在变好。允许自己享受，不必愧疚。' },
    { a: ['justice', 'suit:swords'], tag: '把话说清', text: '公正落在沟通上：这件事需要一次明确的对话或一份清楚的书面约定，含糊会出问题。' },
    { a: ['lovers', 'suit:cups'], tag: '情感的选择', text: '选择落在感情上：不是选谁更好，而是选哪种关系状态是你想要的。' },
    { a: ['wheel', 'suit:wands'], tag: '机会窗口', text: '时机落在行动上：窗口开着，但不会一直开。准备好材料，随时能出手。' },
    { a: ['moon', 'suit:cups'], tag: '情绪里的迷雾', text: '迷雾落在情感上：你现在感受到的很多情绪，可能来自想象而非事实。先核实，再反应。' },
    { a: ['sun', 'suit:wands'], tag: '被看见的成果', text: '明朗落在行动上：你做的事会被人看到，适合展示、汇报、发表。' },
    { a: ['strength', 'suit:pentacles'], tag: '慢慢磨出成果', text: '耐力落在现实层面：这件事不会快，但会成。把节奏定成可以坚持三个月的那种。' },
    { a: ['hangedman', 'suit:pentacles'], tag: '卡住的资源', text: '悬置落在现实层面：钱、位置或资源被冻住了。此时硬推无用，先谈清楚条件。' },
    { a: ['judgement', 'suit:cups'], tag: '情感的复盘', text: '觉醒落在情感上：你需要给一段关系一个明确的结论，而不是继续悬着。' },
    { a: ['world', 'suit:pentacles'], tag: '落地的完成', text: '完成落在现实层面：可以交付、可以结算、可以签约。把收尾做漂亮。' },
    { a: ['temperance', 'suit:cups'], tag: '情绪的调和', text: '节制落在情感上：不需要压抑也不需要爆发，找到能表达的中间地带。' },
    { a: ['fool', 'suit:wands'], tag: '说走就走', text: '新的开始落在行动上：适合先做最小版本的尝试，而不是先做完整计划。' },

    /* 小牌 × 小牌（高频组合） */
    { a: ['s03', 'c05'], tag: '双重失落', text: '宝剑三与圣杯五：痛上加痛，而且是「心里的痛」与「看见的失去」同时存在。此时不要做任何长期决定，先让自己被照顾。' },
    { a: ['s09', 's10'], tag: '焦虑到底', text: '宝剑九与宝剑十：夜里想的和白天发生的叠在一起。好消息是十代表到底了，坏消息是你已经很久没休息好。先处理睡眠，再处理事情。' },
    { a: ['s08', 's04'], tag: '困住又不敢停', text: '宝剑八与宝剑四：你觉得自己动不了，同时又不敢真正休息。解法是反过来的——先彻底休息一次，捆绑会松。' },
    { a: ['w08', 's01'], tag: '快速澄清', text: '权杖八与宝剑首牌：消息来得快，而且能一下子说清。适合主动约一次谈话，把悬着的事定下来。' },
    { a: ['w10', 'p04'], tag: '扛太多又不敢放', text: '权杖十与星币四：你背着很多东西，同时又死死抓着不放。先分清哪些是责任，哪些只是不甘心。' },
    { a: ['c04', 'c08'], tag: '倦了想走', text: '圣杯四与圣杯八：先是提不起兴趣，然后想离开。这不是冲动，是积累到一定程度后的自然反应。' },
    { a: ['c10', 'p10'], tag: '双重圆满', text: '圣杯十与星币十：情感与现实同时稳定，这是很少见的好组合。适合做长期承诺与长期规划。' },
    { a: ['p07', 'p08'], tag: '埋头与抬头', text: '星币七与星币八：一边在精进，一边在怀疑值不值。答案是：再做一个周期，然后必须评估一次，不要无限期埋头。' },
    { a: ['w05', 'w06'], tag: '竞争之后', text: '权杖五与权杖六：先有较量，后有结果。如果你正在竞争里，别提前退出，胜负还没定。' },
    { a: ['w09', 'w10'], tag: '硬撑到极限', text: '权杖九与权杖十：你已经在最后一关，但负担也到了顶。此时最该做的不是加油，是卸掉两件事。' },
    { a: ['c02', 'c10'], tag: '从两个人到一个家', text: '圣杯二与圣杯十：关系从相互吸引走向长期承诺，路径是通的。' },
    { a: ['c03', 'c06'], tag: '旧友的温暖', text: '圣杯三与圣杯六：老朋友、旧关系会带来支持。主动联系一个很久没说话的人。' },
    { a: ['s06', 'c08'], tag: '离开与过渡', text: '宝剑六与圣杯八：两张都在说「走」。区别是前者带着东西慢慢渡，后者是主动舍弃。你需要的可能是前者。' },
    { a: ['p05', 'p06'], tag: '困难与援助', text: '星币五与星币六：匮乏的旁边就站着可以给的人。你缺的往往不是资源，是开口。' },
    { a: ['p01', 'p03'], tag: '机会与手艺', text: '星币首牌与星币三：一个实质机会，加上能把它做出来的能力。适合接活、合作、把技能变现。' },
    { a: ['w01', 'w03'], tag: '点火并出海', text: '权杖首牌与权杖三：灵感已经点着，而且有了向外扩张的可能。把第一步做出来给人看。' },
    { a: ['s02', 's07'], tag: '悬着与回避', text: '宝剑二与宝剑七：一边不做决定，一边用迂回的方式处理。这样拖下去，代价会由别人替你决定。' },
    { a: ['c07', 's02'], tag: '选项太多而不动', text: '圣杯七与宝剑二：幻想里有很多可能，现实里一个都没选。先删掉不可能的，剩下的就不难选了。' },
    { a: ['c01', 'w01'], tag: '双首牌', text: '两张首牌同时出现：情感与行动同时有新的开始。这是很强的启动信号，别浪费在犹豫上。' },
    { a: ['p09', 'p10'], tag: '自足到丰盛', text: '星币九与星币十：从「我自己可以」到「长期稳固」。适合做资产、家庭、长期安排上的决定。' },
    { a: ['s01', 's05'], tag: '真相与代价', text: '宝剑首牌与宝剑五：说清楚会赢，但赢了也会留下伤。先想清楚你要的是明白，还是胜负。' },
    { a: ['w04', 'c10'], tag: '阶段性的安定', text: '权杖四与圣杯十：一个值得庆祝的节点。别急着往下赶，先让自己感觉到「已经做到了」。' },
    { a: ['c09', 'p09'], tag: '愿望与现实同时到位', text: '圣杯九与星币九：想要的和拥有的终于对上了。这是可以享受的一段时间。' },
    { a: ['s04', 'c04'], tag: '双重倦怠', text: '宝剑四与圣杯四：身心都需要停机。此时的低效不是能力问题，是电量问题。' }
  ].filter(function (p) { return p.text; });

  /* ---------- 宫廷牌组合 ---------- */
  var COURT_MIX = [
    { roles: ['king', 'king'], tag: '两个权威', text: '两张国王同时出现：这件事里有两股主导力量在角力（可能是两个人，也可能是你身上「想掌控」与「想负责」的两面）。先分清谁在哪个范围里说了算。' },
    { roles: ['queen', 'queen'], tag: '两种照顾', text: '两张王后：有两个人（或两种内在声音）都在用照顾的方式影响你。注意哪一种让你更放松，哪一种让你更内疚。' },
    { roles: ['knight', 'knight'], tag: '两股冲劲', text: '两张骑士：事情推进得很快，但方向可能不一致。先定优先级，否则会用两倍力气做一件半的事。' },
    { roles: ['page', 'page'], tag: '两个开始', text: '两张侍从：有新消息、新学习、新尝试同时在发生。别同时开三个头，选一个先做完。' },
    { roles: ['king', 'page'], tag: '权威与新手', text: '国王与侍从：你面对一个比你资深的人，或你在同时扮演两个角色。姿态上可以不卑不亢：他懂经验，你懂现在。' },
    { roles: ['queen', 'knight'], tag: '感受与行动', text: '王后与骑士：一边想稳、一边想冲。可行的顺序是先听感受（它提供信息），再让行动执行（它提供结果）。' },
    { sameSuit: true, tag: '同一花色的两个人', text: '两张宫廷牌来自同一花色：这件事的核心是「人」，而且是同一类议题上的人（{suit}）。关系里的角色分工，比事情本身更关键。' }
  ];

  /* ---------- 结构规则 ---------- */
  function detect(cards, opt) {
    opt = opt || {};
    var out = [];
    var keys = cards.map(function (e) { return e.card.key; });
    var byKey = {};
    cards.forEach(function (e) { byKey[e.card.key] = e; });

    /* 1) 具体两牌组合 */
    PAIRS.forEach(function (p) {
      var hit = -1;
      for (var i = 0; i < cards.length && hit < 0; i++) {
        for (var j = i + 1; j < cards.length; j++) {
          var A = cards[i].card, B = cards[j].card;
          if (matchOne(p.a[0], A) && matchOne(p.a[1], B)) { hit = [i, j]; break; }
          if (matchOne(p.a[1], A) && matchOne(p.a[0], B)) { hit = [j, i]; break; }
        }
      }
      if (hit !== -1) {
        var names = [cards[hit[0]].card.zh, cards[hit[1]].card.zh];
        var pos = [cards[hit[0]].pos.name, cards[hit[1]].pos.name];
        out.push({ kind: 'pair', tag: p.tag, weight: 90,
          text: p.text + '（' + names[0] + '在「' + pos[0] + '」，' + names[1] + '在「' + pos[1] + '」）' });
      }
    });

    /* 2) 同数字重复 */
    var nums = {};
    cards.forEach(function (e) { if (e.card.n) (nums[e.card.n] = nums[e.card.n] || []).push(e); });
    Object.keys(nums).forEach(function (n) {
      if (nums[n].length >= 2) {
        var num = window.TarotEngine.NUMBERS[+n];
        out.push({ kind: 'number', tag: '数字 ' + n + ' 出现 ' + nums[n].length + ' 次', weight: 78,
          text: '同一个数字反复出现，说明你正卡在「' + num.stage + '」这个阶段——' + String(num.logic).replace(/[。.]+$/, '').replace('：', '，') + '。出现的是 ' + nums[n].map(function (e) { return e.card.zh + '（' + e.pos.name + '）'; }).join('、') + '。这个课题不会因为你绕开就消失。' });
      }
    });

    /* 3) 同花色集中 */
    var suits = {};
    cards.forEach(function (e) { if (e.card.suit) (suits[e.card.suit] = suits[e.card.suit] || []).push(e); });
    Object.keys(suits).forEach(function (s) {
      if (suits[s].length >= Math.max(3, Math.ceil(cards.length * 0.5))) {
        var S = window.TarotEngine.SUITS[s];
        out.push({ kind: 'suit', tag: S.zh + '集中（' + suits[s].length + ' 张）', weight: 72,
          text: '过半的牌是' + S.zh + '，说明这件事的真正战场在' + S.domain + '。它问的是「' + S.question + '」，而不是你以为的那个问题。' });
      }
    });
    /* 缺花色 */
    var allSuits = Object.keys(window.TarotEngine.SUITS);
    if (cards.length >= 5) {
      allSuits.forEach(function (s) {
        if (!suits[s]) {
          var S = window.TarotEngine.SUITS[s];
          out.push({ kind: 'missing', tag: '完全没有' + S.zh, weight: 58,
            text: '这次一张' + S.zh + '都没有：' + S.domain + '这个维度被忽略了。它问的是「' + S.question + '」——如果你从没问过自己这个问题，那可能就是盲点。' });
        }
      });
    }

    /* 4) 宫廷牌组合 */
    var courts = cards.filter(function (e) { return e.card.role; });
    if (courts.length >= 2) {
      var roles = courts.map(function (e) { return e.card.role; });
      COURT_MIX.forEach(function (m) {
        if (m.sameSuit) {
          var ss = courts.map(function (e) { return e.card.suit; });
          if (ss[0] === ss[1]) {
            out.push({ kind: 'court', tag: m.tag, weight: 66,
              text: m.text.replace('{suit}', window.TarotEngine.SUITS[ss[0]].zh) });
          }
          return;
        }
        var ok = m.roles.every(function (r) { return roles.indexOf(r) > -1; });
        if (ok) out.push({ kind: 'court', tag: m.tag, weight: 66, text: m.text });
      });
      if (courts.length >= Math.ceil(cards.length * 0.5)) {
        out.push({ kind: 'courtmany', tag: '宫廷牌过半', weight: 62,
          text: '一半以上是宫廷牌：这件事的关键不在「事情怎么办」，而在「人怎么办」。谁的态度变了，局面就变了。' });
      }
    }

    /* 5) 大牌浓度 */
    var majors = cards.filter(function (e) { return e.card.arcana === 'major'; });
    if (cards.length >= 3 && majors.length / cards.length >= 0.6) {
      out.push({ kind: 'majorheavy', tag: '大牌过半（' + majors.length + '/' + cards.length + '）', weight: 70,
        text: '大牌占了多数：这不是一个可以靠小技巧解决的情况，它碰到的是阶段性的课题，外部推力也比平时大。你的任务不是赢，是走完这一段。' });
    } else if (cards.length >= 3 && majors.length === 0) {
      out.push({ kind: 'nomafor', tag: '全小牌', weight: 60,
        text: '这次一张大牌都没有：事情完全在日常层面，也就是说——它的走向几乎完全取决于你做什么，而不是命运怎么安排。这是好消息。' });
    }

    /* 6) 逆位聚集 */
    var revs = cards.filter(function (e) { return e.reversed; });
    if (cards.length >= 3 && revs.length / cards.length >= 0.6) {
      out.push({ kind: 'revheavy', tag: '逆位过半（' + revs.length + '/' + cards.length + '）', weight: 74,
        text: '多数牌是逆位：整体的能量是被堵住、往里走、或者延迟的。这种时候推进通常无效，先解卡——找出那个你不肯放手或不敢说的东西。' });
    } else if (revs.length === 0 && cards.length >= 3) {
      out.push({ kind: 'allup', tag: '全部正位', weight: 56,
        text: '没有一张逆位：能量是通的，事情没有隐藏的堵点。这意味着结果主要取决于你投入多少，而不是有没有障碍。' });
    }

    /* 7) 位置对：过去 → 未来 的方向 */
    var past = pick(cards, ['past', 'c4']), fut = pick(cards, ['future', 'c6', 'outcome', 'c10']);
    if (past && fut) {
      var dir = direction(past.card, fut.card);
      if (dir) out.push({ kind: 'pos', tag: '从过去到未来的变化', weight: 68, text: dir });
    }
    /* 阻碍 × 结果 */
    var blk = pick(cards, ['block', 'c2', 'k3']), res = pick(cards, ['outcome', 'c10', 'future', 'c6', 'path']);
    if (blk && res) {
      out.push({ kind: 'pos', tag: '阻碍与结果的关系', weight: 64,
        text: '「' + blk.pos.name + '」是' + blk.card.zh + (blk.reversed ? '（逆位）' : '') + '，而「' + res.pos.name + '」是' + res.card.zh + (res.reversed ? '（逆位）' : '') + '。这两张连起来读：如果那个卡点不处理，结果就会带着它的形状；反过来，结果里也藏着解法的线索——' + String(res.card.data.up || '').replace(/[。.；;，,]+$/, '').slice(0, 42) + '。' });
    }
    /* 表里矛盾 */
    var pres = pick(cards, ['present', 'c1', 'situation', 'now']), hid = pick(cards, ['hidden', 'inner', 'c3', 'c9']);
    if (pres && hid) {
      var e1 = pres.card.el, e2 = hid.card.el;
      if (e1 !== e2) {
        out.push({ kind: 'pos', tag: '表面与内里的落差', weight: 66,
          text: '「' + pres.pos.name + '」是' + e1 + '的牌（' + pres.card.zh + '），而「' + hid.pos.name + '」是' + e2 + '的牌（' + hid.card.zh + '）。你外在呈现的和你心里真实的不在同一个频道上——' + window.TarotEngine.elementRelation(pres.card, hid.card) + '。这个落差本身，就是这件事最累的地方。' });
      }
    }

    /* 去重与排序 */
    var seen = {}, res2 = [];
    out.sort(function (a, b) { return b.weight - a.weight; });
    out.forEach(function (o) { if (!seen[o.tag]) { seen[o.tag] = 1; res2.push(o); } });
    return res2;
  }

  function matchOne(spec, card) {
    if (spec.indexOf('suit:') === 0) return card.suit === spec.slice(5);
    if (spec === 'major') return card.arcana === 'major';
    if (spec === 'court') return card.arcana === 'court';
    return card.key === spec;
  }
  function pick(cards, ids) {
    for (var i = 0; i < ids.length; i++) {
      for (var j = 0; j < cards.length; j++) if (cards[j].pos.id === ids[i]) return cards[j];
    }
    return null;
  }
  /* 过去 → 未来 的方向感 */
  function direction(from, to) {
    var ORDER = ['w01', 'w02', 'w03', 'w04', 'w05', 'w06', 'w07', 'w08', 'w09', 'w10'];
    var speed = { '火': 3, '风': 2, '水': 1, '土': 0 };
    var bits = [];
    if (from.arcana === 'minor' && to.arcana === 'major') bits.push('从日常琐事升级成了人生课题：这件事的意义比你一开始以为的大');
    if (from.arcana === 'major' && to.arcana === 'minor') bits.push('从大课题落回到日常：接下来是可以具体操作的部分，不用一直背着「命运感」');
    if (speed[to.el] > speed[from.el]) bits.push('能量在加速（' + from.el + '→' + to.el + '）：事情会比你预期的动得快');
    if (speed[to.el] < speed[from.el]) bits.push('能量在减速（' + from.el + '→' + to.el + '）：接下来需要的是耐心与落地，不是冲刺');
    if (from.n && to.n && to.n > from.n) bits.push('阶段在往前推（' + from.n + '→' + to.n + '）：你确实在进展，只是还没到');
    if (from.n && to.n && to.n < from.n) bits.push('阶段在往回走（' + from.n + '→' + to.n + '）：可能有一个课题需要重新做一遍');
    if (!bits.length) return null;
    return '过去位是' + from.zh + '，未来位是' + to.zh + '。' + bits.join('；') + '。';
  }

  window.Combos = { detect: detect, PAIRS: PAIRS, COURT_MIX: COURT_MIX };
})();
