/* huspicysoup — every piece of pixel art on the site, drawn as crisp SVG from text grids.
   Grids: one character per pixel. "." = empty. Each art piece maps its characters to colours / CSS classes. */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- the studio logo
     Traced from assets/img/studio-logo.png (a 34-cell grid), cropped to 28 x 23.
     K outline · D bowl · O rim · Y soup face · R cheeks · W shine / spoon · P saucer (Y below the bowl) */
  var LOGO_SRC = [
    '............KKKKKKKKK.............',
    '..........KKKDDDDDDDKKK...........',
    '........KKKDDOOOOOOODDKKK.........',
    '.......KKDDOOYYYYYYYOODDKK........',
    '......KKDOOYYYYYYYYYYYOODKK.......',
    '......KDOYYYYWYYYYYWYYYYODK.......',
    '.....KDOOYYYYKYYYYYKYYYYOODK......',
    '.....KDOYYRRYYYYYYYYYRRYYODK......',
    '.....KDOYYWRRYKYYYKYRWRYYODK......',
    '.....KKDOYRRYYYKKKYYYRRYODKK......',
    '.....KKKDOYYYYYYYYYYYYYODDKK......',
    '.....KWKKDOOYYYYYYYYYOODDKKK......',
    '.....KWWKDDDOOOOOOOOODDKKKKK......',
    '.....KWWDWKKKDDDDDDDKKKKKKKK......',
    '.....KWWDDWWDKKKKKKKKKKKKKKK......',
    '....YYKWDDDDDDDDDDKKKKKKKKKYY.....',
    '...YYYKWDDDDDDDDDDDKKKKKKKKYYY....',
    '...YYYYKWDDDDDDDDDDKKKKKKKYYYY....',
    '....YYYYKKDDDDDDDDDKKKKKKYYYY.....',
    '.....YYYYKKKKDDDDDKKKKKKYYYY......',
    '.......YYYYYKKKKKKKKKYYYYY........',
    '.........YYYYYYYYYYYYYYY..........',
    '............YYYYYYYYY.............'
  ];
  var LOGO = LOGO_SRC.map(function (row, r) {
    var s = row.slice(3, 31);
    return r >= 15 ? s.replace(/Y/g, 'P') : s; // the saucer under the bowl
  });
  var STEAM_ROWS = 6; // empty rows above the bowl for rising steam

  /* ---------------------------------------------------------------- small icons ("#" ink, "o" paper) */
  var ICONS = {
    moon:  ['...###..', '..##....', '.##.....', '.##.....', '.##.....', '.##.....', '..##....', '...###..'],
    sun:   ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '..#####..', '...###...', '.#.....#.', '....#....'],
    caret: ['#####', '.###.', '..#..'],
    phone: ['######', '#oooo#', '#oooo#', '#oooo#', '#oooo#', '#oooo#', '######', '##oo##', '######'],
    coin:  ['..###..', '.#ooo#.', '#oo#oo#', '#oo#oo#', '#oo#oo#', '.#ooo#.', '..###..'],
    mail:  ['#########', '##ooooo##', '#o#ooo#o#', '#oo#o#oo#', '#ooo#ooo#', '#ooooooo#', '#########'],
    tap:   ['#.........', '##........', '#o#.......', '#oo#......', '#ooo#.....', '#oooo#....', '#ooooo#...', '#oooooo#..', '#ooo####..', '#o##o#....', '##..#o#...', '.....##...'],
    heart: ['.##...##.', '#oo#.#oo#', '#ooo#ooo#', '#ooooooo#', '.#ooooo#.', '..#ooo#..', '...#o#...', '....#....'],
    boom:  ['....#....', '.#..#..#.', '..#.#.#..', '...#o#...', '###ooo###', '...#o#...', '..#.#.#..', '.#..#..#.', '....#....'],
    ball:  (function () { // a ball with speed lines, drawn from a circle
      var g = [];
      for (var y = 0; y < 9; y++) {
        var row = '';
        for (var x = 0; x < 13; x++) {
          var d = Math.sqrt((x - 8.5) * (x - 8.5) + (y - 4) * (y - 4));
          var ch = '.';
          if (d <= 4.2) ch = d > 3.1 ? '#' : 'o';
          if (x === 7 && y === 2) ch = '#';
          if ((y === 2 && x < 3) || (y === 4 && x < 2) || (y === 6 && x < 3)) ch = '#';
          row += ch;
        }
        g.push(row);
      }
      return g;
    })()
  };

  /* ---------------------------------------------------------------- the walking cat (two frames) */
  var CAT = [
    [
      '...........#...#',
      '...........##.##',
      '..#........#####',
      '.#.........#o#o#',
      '.#.........#####',
      '.#..############',
      '..#############.',
      '...###########..',
      '...#.#.....#.#..',
      '...#.#.....#.#..'
    ],
    [
      '...........#...#',
      '...........##.##',
      '.#.........#####',
      '#..........#o#o#',
      '#..........#####',
      '.#..############',
      '..#############.',
      '...###########..',
      '....#.#...#.#...',
      '....#.#...#.#...'
    ]
  ];

  /* ---------------------------------------------------------------- flags (16 x 11) */
  function grid(w, h, fn) {
    var g = [];
    for (var y = 0; y < h; y++) { var r = []; for (var x = 0; x < w; x++) r.push(fn(x, y)); g.push(r); }
    return g;
  }
  var FLAGS = {
    us: function () {
      return grid(16, 11, function (x, y) {
        if (x < 7 && y < 6) return (x + y) % 2 === 1 && x > 0 && x < 6 && y > 0 && y < 5 ? '#ffffff' : '#3c3b6e';
        return y % 2 === 0 ? '#b22234' : '#ffffff';
      });
    },
    cn: function () {
      var star = { '3,1': 1, '2,2': 1, '3,2': 1, '4,2': 1, '1,2': 1, '5,2': 1, '3,3': 1, '2,4': 1, '4,4': 1, '6,1': 1, '7,2': 1, '7,4': 1, '6,5': 1 };
      return grid(16, 11, function (x, y) { return star[x + ',' + y] ? '#ffde00' : '#de2910'; });
    },
    hk: function () {
      // white five-petal bauhinia on red
      var art = [
        '................',
        '.......##.......',
        '......####......',
        '...##..##..##...',
        '..####....####..',
        '...###....###...',
        '......#..#......',
        '.....##..##.....',
        '....###..###....',
        '....##....##....',
        '................'
      ];
      return grid(16, 11, function (x, y) { return art[y][x] === '#' ? '#ffffff' : '#de2910'; });
    },
    jp: function () {
      return grid(16, 11, function (x, y) { var d = Math.hypot(x - 7.5, y - 5); return d < 3.3 ? '#bc002d' : '#ffffff'; });
    },
    kr: function () {
      var bars = { '1,1': 1, '2,1': 1, '1,2': 1, '13,1': 1, '14,1': 1, '14,2': 1, '1,8': 1, '1,9': 1, '2,9': 1, '14,8': 1, '13,9': 1, '14,9': 1 };
      return grid(16, 11, function (x, y) {
        if (bars[x + ',' + y]) return '#111111';
        var d = Math.hypot(x - 7.5, y - 5);
        if (d < 3.3) return (y < 5 || (y === 5 && x < 8)) ? '#cd2e3a' : '#0047a0';
        return '#ffffff';
      });
    },
    ru: function () { return grid(16, 11, function (x, y) { return y < 4 ? '#ffffff' : y < 7 ? '#0039a6' : '#d52b1e'; }); },
    fr: function () { return grid(16, 11, function (x) { return x < 5 ? '#0055a4' : x < 11 ? '#ffffff' : '#ef4135'; }); },
    de: function () { return grid(16, 11, function (x, y) { return y < 4 ? '#111111' : y < 7 ? '#dd0000' : '#ffce00'; }); },
    es: function () {
      return grid(16, 11, function (x, y) {
        if (y >= 4 && y <= 6 && (x === 4 || x === 5)) return y === 5 ? '#aa151b' : '#c8a04a';
        return y < 3 || y > 7 ? '#aa151b' : '#f1bf00';
      });
    },
    br: function () {
      return grid(16, 11, function (x, y) {
        var d = Math.hypot(x - 7.5, y - 5);
        if (d < 2.7) return (y === 5 && x > 5 && x < 10) ? '#ffffff' : '#002776';
        if (Math.abs(x - 7.5) / 7.2 + Math.abs(y - 5) / 4.8 <= 1) return '#ffdf00';
        return '#009c3b';
      });
    }
  };

  /* ---------------------------------------------------------------- SVG builders */
  // rows of characters -> rects, merging horizontal runs of the same character
  function runs(rows, each) {
    for (var y = 0; y < rows.length; y++) {
      var row = rows[y], x = 0;
      while (x < row.length) {
        var c = row[x], n = 1;
        while (x + n < row.length && row[x + n] === c) n++;
        if (c !== '.' && c !== null) each(x, y, n, c);
        x += n;
      }
    }
  }
  function rect(x, y, w, h, attrs) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (attrs || '') + '/>';
  }

  /** The logo. Colours come from CSS (classes c-K, c-D ...), so mono / colour is a class switch. */
  function logoSVG(withExtras) {
    var top = withExtras ? STEAM_ROWS : 0, w = LOGO[0].length, h = LOGO.length + top;
    var s = '<svg class="logo-svg" viewBox="0 ' + (-top) + ' ' + w + ' ' + h + '" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">';
    if (withExtras) {
      s += '<defs>' +
        '<pattern id="pxDither50" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" class="d-paper"/><rect width=".5" height=".5" class="d-ink"/><rect x=".5" y=".5" width=".5" height=".5" class="d-ink"/></pattern>' +
        '<pattern id="pxDither25" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" class="d-paper"/><rect width=".5" height=".5" class="d-ink"/></pattern>' +
        '<pattern id="pxDither75" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" class="d-ink"/><rect x=".5" width=".5" height=".5" class="d-paper"/></pattern>' +
        '</defs>';
      s += rect(-2, -top, w + 4, h, ' class="c-bg"');
    }
    var body = '';
    runs(LOGO, function (x, y, n, c) { body += rect(x, y, n, 1, ' class="c-' + c + '"'); });
    s += '<g class="logo-body">' + body + '</g>';
    if (withExtras) {
      // blinking lids (soup colour over the eye shine) and a sweat drop for high spice
      s += '<g class="logo-lids">' + rect(10, 5, 1, 1, ' class="c-Y"') + rect(16, 5, 1, 1, ' class="c-Y"') + rect(10, 6, 1, 1, ' class="c-Y"') + rect(16, 6, 1, 1, ' class="c-Y"') +
        rect(9, 6, 3, 1, ' class="c-K"') + rect(15, 6, 3, 1, ' class="c-K"') + '</g>';
      s += '<g class="logo-sweat">' + rect(21, 1, 1, 1, ' class="c-S"') + rect(20, 2, 3, 2, ' class="c-S"') + rect(21, 4, 1, 1, ' class="c-S"') + '</g>';
      // steam: three columns of puffs that rise out of the bowl
      var cols = [9, 13, 17], steam = '';
      cols.forEach(function (cx, i) {
        for (var k = 0; k < 3; k++) {
          steam += '<rect class="puff" style="--i:' + (i * 3 + k) + '" x="' + (cx + (k % 2)) + '" y="-1" width="1" height="1"/>';
        }
      });
      s += '<g class="logo-steam">' + steam + '</g>';
    }
    return s + '</svg>';
  }

  /** Ink icons: "#" = currentColor, "o" = paper (var(--paper)). */
  function iconSVG(name) {
    var g = ICONS[name]; if (!g) return '';
    var s = '<svg viewBox="0 0 ' + g[0].length + ' ' + g.length + '" width="' + g[0].length + '" height="' + g.length + '" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">';
    runs(g, function (x, y, n, c) { s += rect(x, y, n, 1, c === '#' ? ' fill="currentColor"' : ' class="paper"'); });
    return s + '</svg>';
  }

  function catSVG(frame) {
    var g = CAT[frame];
    var s = '<svg viewBox="0 0 16 10" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">';
    runs(g, function (x, y, n, c) { s += rect(x, y, n, 1, c === '#' ? ' class="cat-ink"' : ' class="cat-eye"'); });
    return s + '</svg>';
  }

  function flagSVG(code) {
    if (!FLAGS[code]) return '';
    var g = FLAGS[code](), s = '<svg viewBox="0 0 16 11" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">';
    // merge runs of equal colour
    var rows = g.map(function (r) { return r; });
    for (var y = 0; y < rows.length; y++) {
      var x = 0;
      while (x < 16) {
        var c = rows[y][x], n = 1;
        while (x + n < 16 && rows[y][x + n] === c) n++;
        s += rect(x, y, n, 1, ' fill="' + c + '"');
        x += n;
      }
    }
    return s + '</svg>';
  }

  window.PX = { logoSVG: logoSVG, iconSVG: iconSVG, catSVG: catSVG, flagSVG: flagSVG };
})();
