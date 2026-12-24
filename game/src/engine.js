/* UNDERBID LEDGER engine: deterministic sealed-bid delivery duels.
   Bot interface: bid(visibleState) -> integer bid or null (pass).
   visibleState = {orderIndex, ordersLeft, size, ceiling, cost, capacityLeft,
                   score, seat, leg, seed, arena} — exactly what the brief allows a bot to see. */
(function (global) {
  'use strict';

  function hashString(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function logHash(text) {
    var h1 = hashString(text), h2 = hashString(text + '#ledger');
    return ('0000000' + h1.toString(16)).slice(-8) + ('0000' + h2.toString(16)).slice(-4);
  }

  var ROUTES = ['Harbor Gate','Customs Row','Lantern Pier','Paper Bridge','Salt Market','Night Depot',
    'Copper Yard','Ferry Steps','Ink Alley','Granary Loop','Bell Tower','South Wharf','Old Customs',
    'Tea Warehouse','Iron Crane','Fog Signal','Post Office','Spice Dock','Ledger House','North Basin',
    'Clock Quay','Rope Walk','Glass Arcade','Final Stamp'];
  var ARENAS = [
    { id:'harbor-dawn',  name:'Harbor Dawn',  bias:0,  sizeBias:0,  hue:'#0e5a5a', note:'balanced ceilings' },
    { id:'salt-rush',    name:'Salt Rush',    bias:-2, sizeBias:1,  hue:'#8a5a12', note:'big orders, tight ceilings' },
    { id:'night-depot',  name:'Night Depot',  bias:2,  sizeBias:-1, hue:'#2b2a6b', note:'small orders, fat margins' },
    { id:'fog-signal',   name:'Fog Signal',   bias:0,  sizeBias:0,  hue:'#44586b', note:'wild ceiling swings' },
    { id:'spice-dock',   name:'Spice Dock',   bias:1,  sizeBias:1,  hue:'#7a2e35', note:'heavy orders, honest pay' },
    { id:'paper-bridge', name:'Paper Bridge', bias:-1, sizeBias:-1, hue:'#5a6b2e', note:'light orders, thin margins' },
    { id:'iron-crane',   name:'Iron Crane',   bias:3,  sizeBias:1,  hue:'#3d3d3d', note:'whale orders only' },
    { id:'final-stamp',  name:'Final Stamp',  bias:0,  sizeBias:0,  hue:'#6b1f4d', note:'championship mix' }
  ];

  /* 12 deterministic reference bots. Params: margin (target profit per unit),
     greed (share of ceiling headroom asked), reserve (capacity held back),
     jitter (seeded spread), adapt (late-game discount), passBelow (min profit). */
  function makeBot(def) {
    return {
      id: def.id, name: def.name, family: def.family, color: def.color, motto: def.motto, params: def,
      bid: function (s) {
        if (s.size > s.capacityLeft) return null;
        var headroom = s.ceiling - s.cost;
        if (headroom < 1) return null;
        var rng = mulberry32(hashString(def.id + '|' + s.seed + '|' + s.leg + '|' + s.orderIndex));
        var late = 1 - s.ordersLeft / 30;
        var scarcity = s.capacityLeft <= def.reserve && s.ordersLeft > 6 ? 1.6 : 1;
        var ask = def.margin * s.size * scarcity * (1 - def.adapt * late);
        ask += def.greed * headroom * (0.5 + rng() * 0.5);
        ask += (rng() * 2 - 1) * def.jitter;
        var profit = Math.max(1, Math.round(ask));
        if (profit < def.passBelow) return null;
        var bid = s.cost + profit;
        if (bid > s.ceiling) bid = s.ceiling;
        if (bid <= s.cost) return null;
        return bid;
      }
    };
  }
  var BOT_DEFS = [
    { id:'sprint',  name:'SPRINT',     family:'Volume',    color:'#e4572e', motto:'wins volume, shaves margin', margin:0.7, greed:0.05, reserve:0, jitter:0.6, adapt:0.3, passBelow:1 },
    { id:'marge',   name:'MARGE',      family:'Margin',    color:'#f2a03d', motto:'never works cheap',          margin:2.2, greed:0.45, reserve:4, jitter:0.4, adapt:0.0, passBelow:3 },
    { id:'taktik',  name:'TAKTIK',     family:'Adaptive',  color:'#2a9d8f', motto:'reads the clock',            margin:1.4, greed:0.25, reserve:6, jitter:0.3, adapt:0.55, passBelow:2 },
    { id:'zufall',  name:'ZUFALL-FIX', family:'Seeded',    color:'#7b5ea7', motto:'seeded pseudo-random',       margin:1.2, greed:0.5,  reserve:0, jitter:3.2, adapt:0.1, passBelow:1 },
    { id:'ledger',  name:'LEDGER',     family:'Adaptive',  color:'#14532d', motto:'every unit accounted',       margin:1.6, greed:0.2,  reserve:8, jitter:0.2, adapt:0.4, passBelow:2 },
    { id:'sniper',  name:'SNIPER',     family:'Margin',    color:'#b91c1c', motto:'waits for whale orders',     margin:1.0, greed:0.65, reserve:10, jitter:0.3, adapt:0.2, passBelow:5 },
    { id:'hoarder', name:'HOARDER',    family:'Reserve',   color:'#92600a', motto:'capacity is king',           margin:1.8, greed:0.3,  reserve:12, jitter:0.2, adapt:0.65, passBelow:2 },
    { id:'gambler', name:'GAMBLER',    family:'Seeded',    color:'#be185d', motto:'all-in or pass',             margin:0.9, greed:0.8,  reserve:0, jitter:4.5, adapt:0.0, passBelow:1 },
    { id:'mirror',  name:'MIRROR',     family:'Adaptive',  color:'#0369a1', motto:'prices the ceiling',         margin:1.1, greed:0.35, reserve:3, jitter:0.8, adapt:0.35, passBelow:1 },
    { id:'anchor',  name:'ANCHOR',     family:'Margin',    color:'#334155', motto:'one price, every order',     margin:1.5, greed:0.0,  reserve:2, jitter:0.0, adapt:0.0, passBelow:2 },
    { id:'tempo',   name:'TEMPO',      family:'Volume',    color:'#65a30d', motto:'fast early, cheap late',     margin:1.3, greed:0.15, reserve:0, jitter:0.5, adapt:0.8, passBelow:1 },
    { id:'vault',   name:'VAULT',      family:'Reserve',   color:'#581c87', motto:'the last stamp wins',        margin:2.0, greed:0.4,  reserve:14, jitter:0.3, adapt:0.7, passBelow:3 }
  ];
  var BOTS = BOT_DEFS.map(makeBot);
  function botById(id) { for (var i = 0; i < BOTS.length; i++) if (BOTS[i].id === id) return BOTS[i]; return BOTS[0]; }
  function customBot(name, margin, greed, reserve) {
    return makeBot({ id:'custom-' + hashString(name + margin + greed + reserve), name:name || 'CUSTOM',
      family:'Custom', color:'#0f766e', motto:'your tuned strategy',
      margin:margin, greed:greed, reserve:reserve, jitter:0.4, adapt:0.4, passBelow:1 });
  }

  function ordersFor(seed, arena) {
    var rng = mulberry32(hashString('orders|' + seed + '|' + arena.id));
    var orders = [];
    for (var i = 0; i < 30; i++) {
      var size = 1 + Math.floor(rng() * 5) + (rng() < 0.25 ? arena.sizeBias : 0);
      size = Math.max(1, Math.min(5, size));
      var cost = 3 * size;
      var swing = arena.id === 'fog-signal' ? rng() * 14 : rng() * 9;
      var ceiling = Math.round(cost + 2 + swing + arena.bias);
      ceiling = Math.max(8, Math.min(28, Math.max(cost + 1, ceiling)));
      orders.push({ index:i, route:ROUTES[Math.floor(rng() * ROUTES.length)], size:size, ceiling:ceiling, cost:cost });
    }
    return orders;
  }

  /* One leg: botA/botB fixed identities; seat0 wins ties. overrides: {leg:idx: {a:bid|null}} */
  function runLeg(botA, botB, orders, seed, arena, leg, seat0Id, overrides) {
    var cap = {}, score = {};
    cap[botA.id] = 24; cap[botB.id] = 24; score[botA.id] = 0; score[botB.id] = 0;
    var rows = [];
    orders.forEach(function (o) {
      function ask(bot, seat) {
        var key = leg + ':' + o.index;
        if (overrides && overrides[key] && (bot.id in overrides[key])) return overrides[key][bot.id];
        return bot.bid({ orderIndex:o.index, ordersLeft:30 - o.index, size:o.size, ceiling:o.ceiling,
          cost:o.cost, capacityLeft:cap[bot.id], score:score[bot.id], seat:seat, leg:leg,
          seed:seed, arena:arena.id });
      }
      var bidA = ask(botA, seat0Id === botA.id ? 0 : 1);
      var bidB = ask(botB, seat0Id === botB.id ? 0 : 1);
      function valid(bid, bot) { return bid !== null && bid > o.cost && bid <= o.ceiling && o.size <= cap[bot.id]; }
      var vA = valid(bidA, botA), vB = valid(bidB, botB);
      var winner = null, reason = '';
      if (vA && vB) {
        if (bidA < bidB) { winner = botA; reason = 'lower sealed bid'; }
        else if (bidB < bidA) { winner = botB; reason = 'lower sealed bid'; }
        else { winner = seat0Id === botA.id ? botA : botB; reason = 'equal bids — seat priority'; }
      } else if (vA) { winner = botA; reason = bidB === null ? 'opponent passed' : 'opponent bid invalid'; }
      else if (vB) { winner = botB; reason = bidA === null ? 'opponent passed' : 'opponent bid invalid'; }
      else reason = 'both passed or invalid — order unfilled';
      var profit = 0;
      if (winner) {
        var wbid = winner === botA ? bidA : bidB;
        profit = wbid - o.cost;
        cap[winner.id] -= o.size; score[winner.id] += profit;
      }
      rows.push({ leg:leg, index:o.index, route:o.route, size:o.size, ceiling:o.ceiling, cost:o.cost,
        bidA:bidA, bidB:bidB, winnerId:winner ? winner.id : null, reason:reason, profit:profit,
        capA:cap[botA.id], capB:cap[botB.id], scoreA:score[botA.id], scoreB:score[botB.id] });
    });
    return { rows:rows, scoreA:score[botA.id], scoreB:score[botB.id] };
  }

  /* Full duel: same 30 orders twice, seats swapped. */
  function runDuel(botA, botB, seed, arena, overrides) {
    var orders = ordersFor(seed, arena);
    var leg1 = runLeg(botA, botB, orders, seed, arena, 1, botA.id, overrides);
    var leg2 = runLeg(botA, botB, orders, seed, arena, 2, botB.id, overrides);
    var totalA = leg1.scoreA + leg2.scoreA, totalB = leg1.scoreB + leg2.scoreB;
    var log = { app:'underbid-ledger', version:1, seed:String(seed), arena:arena.id,
      botA:botA.id, botB:botB.id, orders:orders, leg1:leg1.rows, leg2:leg2.rows,
      totalA:totalA, totalB:totalB,
      winnerId: totalA === totalB ? null : (totalA > totalB ? botA.id : botB.id) };
    log.hash = logHash(JSON.stringify([log.seed, log.arena, log.botA, log.botB, log.leg1, log.leg2]));
    return log;
  }

  /* Round-robin league: every pair, 3 seeds, both seat orders inside each duel. */
  function runLeague(seedBase) {
    var table = {};
    BOTS.forEach(function (b) { table[b.id] = { bot:b, w:0, d:0, l:0, pts:0, score:0, duels:0 }; });
    for (var i = 0; i < BOTS.length; i++) for (var j = i + 1; j < BOTS.length; j++) {
      for (var s = 0; s < 3; s++) {
        var arena = ARENAS[(i + j + s) % ARENAS.length];
        var log = runDuel(BOTS[i], BOTS[j], seedBase + '-' + i + '-' + j + '-' + s, arena);
        var A = table[BOTS[i].id], B = table[BOTS[j].id];
        A.duels++; B.duels++; A.score += log.totalA; B.score += log.totalB;
        if (!log.winnerId) { A.d++; B.d++; A.pts++; B.pts++; }
        else if (log.winnerId === BOTS[i].id) { A.w++; B.l++; A.pts += 3; }
        else { B.w++; A.l++; B.pts += 3; }
      }
    }
    return Object.keys(table).map(function (k) { return table[k]; })
      .sort(function (a, b) { return b.pts - a.pts || b.score - a.score; });
  }

  /* Version comparison: X and Y vs same 3 opponents, same seeds; list changed orders. */
  function compareVersions(botX, botY, opponents, seedBase, arena) {
    var rows = [], changed = [], totalX = 0, totalY = 0;
    opponents.forEach(function (opp) {
      var lx = runDuel(botX, opp, seedBase + '-' + opp.id, arena);
      var ly = runDuel(botY, opp, seedBase + '-' + opp.id, arena);
      totalX += lx.totalA; totalY += ly.totalA;
      rows.push({ opp:opp, xScore:lx.totalA, xOpp:lx.totalB, yScore:ly.totalA, yOpp:ly.totalB,
        xWin:lx.winnerId === botX.id, yWin:ly.winnerId === botY.id });
      [1, 2].forEach(function (leg) {
        var rx = leg === 1 ? lx.leg1 : lx.leg2, ry = leg === 1 ? ly.leg1 : ly.leg2;
        rx.forEach(function (r, idx) {
          var q = ry[idx];
          var xWon = r.winnerId === botX.id, yWon = q.winnerId === botY.id;
          if (xWon !== yWon || r.profit !== q.profit) {
            changed.push({ opp:opp.name, leg:leg, index:r.index, route:r.route, size:r.size,
              ceiling:r.ceiling, bidX:r.bidA, bidY:q.bidA, oppBid:r.bidB,
              xResult:xWon ? '+' + r.profit : 'lost', yResult:yWon ? '+' + q.profit : 'lost' });
          }
        });
      });
    });
    return { rows:rows, changed:changed, totalX:totalX, totalY:totalY, delta:totalY - totalX };
  }

  global.BotArenaEngine = { BOTS:BOTS, ARENAS:ARENAS, ROUTES:ROUTES, botById:botById,
    customBot:customBot, ordersFor:ordersFor, runDuel:runDuel, runLeague:runLeague,
    compareVersions:compareVersions, logHash:logHash, hashString:hashString };
})(typeof window !== 'undefined' ? window : globalThis);
