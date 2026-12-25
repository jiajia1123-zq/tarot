/* ==========================================================
   塔罗馆 · 程序化牌面（SVG）
   78 张牌全部由代码绘制，不使用任何受版权保护的牌面图像。
   数字牌按传统点数排列；宫廷牌用角色印记；大牌用几何徽记。
   ========================================================== */
(function () {
  'use strict';
  var SUITS = window.SUITS;
  var ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- 花色图形 ---------- */
  function suitGlyph(suit, x, y, s, color) {
    var t = 'translate(' + x + ',' + y + ') scale(' + s + ')';
    if (suit === 'wands') return '<g transform="' + t + '"><rect x="-1.6" y="-13" width="3.2" height="26" rx="1.6" fill="' + color + '"/><path d="M1.6,-7 C7,-9 9,-13 8,-16 C4,-15 1,-11 1.6,-7 Z" fill="' + color + '" opacity=".85"/></g>';
    if (suit === 'cups') return '<g transform="' + t + '"><path d="M-8,-9 L8,-9 C8,-1 4,5 0,5 C-4,5 -8,-1 -8,-9 Z" fill="' + color + '"/><rect x="-1.4" y="5" width="2.8" height="6" fill="' + color + '"/><rect x="-6" y="11" width="12" height="2.4" rx="1.2" fill="' + color + '"/></g>';
    if (suit === 'swords') return '<g transform="' + t + '"><path d="M0,-14 L2.4,-8 L1.4,7 L0,10 L-1.4,7 L-2.4,-8 Z" fill="' + color + '"/><rect x="-7" y="7" width="14" height="2.4" rx="1.2" fill="' + color + '"/><rect x="-1.2" y="9" width="2.4" height="6" rx="1.2" fill="' + color + '"/></g>';
    /* pentacles */
    var pts = [];
    for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / 5; pts.push((Math.cos(a) * 9).toFixed(1) + ',' + (Math.sin(a) * 9).toFixed(1)); }
    var star = [];
    for (var j = 0; j < 5; j++) star.push(pts[(j * 2) % 5]);
    return '<g transform="' + t + '"><circle r="10.5" fill="none" stroke="' + color + '" stroke-width="1.8"/><polygon points="' + star.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="1.4"/></g>';
  }

  /* ---------- 点数排列 ---------- */
  function pips(n) {
    var R = {
      1: [[50, 78]],
      2: [[50, 46], [50, 112]],
      3: [[50, 40], [50, 79], [50, 118]],
      4: [[36, 48], [64, 48], [36, 110], [64, 110]],
      5: [[36, 44], [64, 44], [50, 79], [36, 114], [64, 114]],
      6: [[36, 44], [64, 44], [36, 79], [64, 79], [36, 114], [64, 114]],
      7: [[36, 40], [64, 40], [50, 62], [36, 84], [64, 84], [36, 120], [64, 120]],
      8: [[36, 36], [64, 36], [50, 58], [36, 80], [64, 80], [50, 102], [36, 124], [64, 124]],
      9: [[36, 40], [64, 40], [50, 60], [36, 80], [64, 80], [50, 100], [36, 120], [64, 120], [50, 140]],
      10: [[36, 34], [64, 34], [50, 54], [36, 74], [64, 74], [36, 94], [64, 94], [50, 114], [36, 134], [64, 134]]
    };
    return R[n] || [];
  }

  /* ---------- 大牌几何徽记 ---------- */
  function majorSigil(n, el, color) {
    var cx = 50, cy = 66, r = 27, out = '';
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 7) + '" fill="none" stroke="' + color + '" stroke-width=".7" opacity=".45"/>';
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="1.6" opacity=".9"/>';
    var sides = n === 0 ? 3 : (n % 3 === 0 ? 6 : (n % 4 === 0 ? 4 : (n % 5 === 0 ? 5 : 7)));
    var pts = [], rot = -Math.PI / 2 + (n % 3) * 0.26;
    for (var i = 0; i < sides; i++) {
      var a = rot + i * 2 * Math.PI / sides;
      pts.push((cx + Math.cos(a) * (r - 5)).toFixed(1) + ',' + (cy + Math.sin(a) * (r - 5)).toFixed(1));
    }
    out += '<polygon points="' + pts.join(' ') + '" fill="' + color + '" opacity=".16" stroke="' + color + '" stroke-width="1.1"/>';
    /* 星芒：数量随编号 */
    var rays = Math.max(4, Math.min(22, n + 4));
    for (var k = 0; k < rays; k++) {
      var ang = k * 2 * Math.PI / rays, L = (k % 2 ? r + 3 : r + 9);
      out += '<line x1="' + (cx + Math.cos(ang) * (r + 1)).toFixed(1) + '" y1="' + (cy + Math.sin(ang) * (r + 1)).toFixed(1) +
        '" x2="' + (cx + Math.cos(ang) * L).toFixed(1) + '" y2="' + (cy + Math.sin(ang) * L).toFixed(1) +
        '" stroke="' + color + '" stroke-width=".7" opacity=".5"/>';
    }
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="4.6" fill="' + color + '" opacity=".9"/>';
    return out;
  }

  var EL_COLOR = { '火': '#e8833a', '水': '#4a9fd8', '风': '#b9c6d8', '土': '#c9a227' };

  /**
   * 生成一张牌的正面 SVG
   * @param {object} entry TarotEngine.draw() 里的单张 { card, reversed }
   */
  function face(entry) {
    var c = entry.card, color = c.suit ? SUITS[c.suit].color : (EL_COLOR[c.el] || '#d8c9a3');
    var rev = entry.reversed;
    var inner = '';
    if (c.arcana === 'major') {
      inner = majorSigil(c.n, c.el, color) +
        '<text x="50" y="20" text-anchor="middle" class="ta-num">' + ROMAN[c.n] + '</text>' +
        '<text x="50" y="112" text-anchor="middle" class="ta-el">' + esc(c.el) + (c.astro ? ' · ' + esc(c.astro) : '') + '</text>';
    } else if (c.arcana === 'court') {
      var role = window.COURT_ROLES[c.role];
      inner = '<circle cx="50" cy="62" r="29" fill="none" stroke="' + color + '" stroke-width="1.4" opacity=".85"/>' +
        '<text x="50" y="74" text-anchor="middle" class="ta-role">' + esc(role.zh.charAt(0)) + '</text>' +
        suitGlyph(c.suit, 50, 108, 0.95, color) +
        '<text x="50" y="22" text-anchor="middle" class="ta-el">' + esc(role.zh) + '</text>' +
        '<text x="50" y="134" text-anchor="middle" class="ta-dig">' + esc(c.data.dignity || '') + '</text>';
    } else {
      inner = pips(c.n).map(function (p) { return suitGlyph(c.suit, p[0], p[1], c.n >= 7 ? 0.72 : 0.86, color); }).join('');
      inner += '<text x="50" y="20" text-anchor="middle" class="ta-num">' + c.n + '</text>';
    }
    var title = '<text x="50" y="150" text-anchor="middle" class="ta-name">' + esc(c.zh) + '</text>';
    return '<svg viewBox="0 0 100 160" class="taface' + (rev ? ' rev' : '') + '" role="img" aria-label="' + esc(c.zh + (rev ? '（逆位）' : '（正位）')) + '">' +
      '<rect x="1" y="1" width="98" height="158" rx="8" class="ta-bg"/>' +
      '<rect x="5" y="5" width="90" height="150" rx="6" class="ta-frame" stroke="' + color + '"/>' +
      '<g class="ta-art">' + inner + '</g>' + title +
      (rev ? '<text x="50" y="34" text-anchor="middle" class="ta-rev">逆位</text>' : '') +
      '</svg>';
  }

  /* 牌背 */
  function back(seed) {
    var s = seed || 0, out = '';
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3 + (s % 7) * 0.12;
      out += '<line x1="50" y1="80" x2="' + (50 + Math.cos(a) * 40).toFixed(1) + '" y2="' + (80 + Math.sin(a) * 64).toFixed(1) + '" stroke="rgba(214,190,140,.5)" stroke-width=".8"/>';
    }
    return '<svg viewBox="0 0 100 160" class="taback"><rect x="1" y="1" width="98" height="158" rx="8" class="tb-bg"/>' +
      '<rect x="6" y="6" width="88" height="148" rx="6" fill="none" stroke="rgba(214,190,140,.55)" stroke-width="1"/>' +
      out + '<circle cx="50" cy="80" r="16" fill="none" stroke="rgba(226,203,150,.8)" stroke-width="1.2"/>' +
      '<circle cx="50" cy="80" r="5" fill="rgba(226,203,150,.85)"/>' +
      '<text x="50" y="146" text-anchor="middle" class="tb-t">TAROT</text></svg>';
  }

  window.CardArt = { face: face, back: back, suitGlyph: suitGlyph, pips: pips, majorSigil: majorSigil, ROMAN: ROMAN, EL_COLOR: EL_COLOR };
})();
