/* UNDERBID LEDGER app: Arena duel, seed Replay with ghost flip, 198-duel League,
   Version comparison on identical seeds, Developer page (bot interface, log export/import). */
(function () {
  'use strict';
  var E = window.BotArenaEngine;
  var $ = function (id) { return document.getElementById(id); };
  var extraBots = [];
  function allBots() { return E.BOTS.concat(extraBots); }
  function findBot(id) { var bs = allBots(); for (var i = 0; i < bs.length; i++) if (bs[i].id === id) return bs[i]; return E.botById(id); }

  var state = { log:null, cursor:17, playing:false, timer:null, screen:'arena' };

  function fillBotSelect(sel, selectedId) {
    sel.innerHTML = allBots().map(function (b) {
      return '<option value="' + b.id + '"' + (b.id === selectedId ? ' selected' : '') + '>' +
        b.name + ' · ' + b.family + '</option>';
    }).join('');
  }
  function fillArenaSelect(sel, selectedId) {
    sel.innerHTML = E.ARENAS.map(function (a) {
      return '<option value="' + a.id + '"' + (a.id === selectedId ? ' selected' : '') + '>' +
        a.name + ' — ' + a.note + '</option>';
    }).join('');
  }
  function arenaById(id) { for (var i = 0; i < E.ARENAS.length; i++) if (E.ARENAS[i].id === id) return E.ARENAS[i]; return E.ARENAS[0]; }

  function newDuel() {
    var a = findBot($('botA').value), b = findBot($('botB').value);
    state.log = E.runDuel(a, b, $('seedInput').value || 'ledger-42', arenaById($('arenaSel').value));
    render();
  }
  function rows() { return state.log.leg1.concat(state.log.leg2); }
  function botName(id) { return id ? findBot(id).name : '—'; }

  function panelHTML(bot, score, cap, bid, isWinner) {
    return '<div class="bot-name" style="color:' + bot.color + '">' + bot.name + '</div>' +
      '<div class="family">' + bot.family + ' family · “' + bot.motto + '”</div>' +
      '<div class="big-score">' + score + '</div><div>points</div>' +
      '<div class="capbar"><div class="capfill" style="width:' + (cap / 24 * 100) + '%"></div></div>' +
      '<div>capacity left <b>' + cap + ' / 24</b></div>' +
      '<div class="bid-now">sealed bid: <b>' + (bid === null ? 'PASS' : bid) + '</b>' +
      (isWinner ? ' 🏆' : '') + '</div>';
  }
  function orderHTML(r, log) {
    var parcels = ''; for (var i = 0; i < r.size; i++) parcels += '📦';
    var winnerText = r.winnerId
      ? botName(r.winnerId) + ' wins +' + r.profit + ' — ' + r.reason
      : 'Unfilled — ' + r.reason;
    return '<div class="route">#' + (r.index + 1) + ' · ' + r.route + '</div>' +
      '<div class="parcels">' + parcels + '</div>' +
      '<div class="order-meta">needs <b>' + r.size + ' capacity</b> · cost <b>' + r.cost + '</b> pts</div>' +
      '<span class="ceiling">CEILING ' + r.ceiling + ' pts</span>' +
      '<div class="verdict">' + winnerText + '</div>' +
      '<div class="hint">Leg ' + r.leg + ' of 2 · seats ' + (r.leg === 1 ? 'A priority' : 'swapped, B priority') +
      ' · seed ' + log.seed + ' · hash ' + log.hash + '</div>';
  }
  function ledgerHTML(log, cursor, clickable) {
    return rows().map(function (r, i) {
      var cls = 'lrow' + (i === cursor ? ' current' : i > cursor ? ' future' : '');
      var win = r.winnerId === log.botA ? '<span class="win-a">' + botName(r.winnerId) + ' +' + r.profit + '</span>'
        : r.winnerId === log.botB ? '<span class="win-b">' + botName(r.winnerId) + ' +' + r.profit + '</span>'
        : '<span>unfilled</span>';
      return '<div class="' + cls + '" data-i="' + i + '"><span>L' + r.leg + ' #' + (r.index + 1) + ' ' + r.route +
        ' · ' + r.size + 'u ≤' + r.ceiling + '</span><span>' +
        (r.bidA === null ? 'pass' : r.bidA) + ' vs ' + (r.bidB === null ? 'pass' : r.bidB) + ' → ' + win +
        ' · ' + r.scoreA + ':' + r.scoreB + '</span></div>';
    }).join('');
  }

  function render() {
    var log = state.log; if (!log) return;
    var r = rows()[state.cursor];
    var a = findBot(log.botA), b = findBot(log.botB);
    $('seedHash').textContent = 'seed ' + log.seed + ' · hash ' + log.hash;
    $('panelA').style.borderTopColor = a.color; $('panelB').style.borderTopColor = b.color;
    $('panelA').innerHTML = panelHTML(a, r.scoreA, r.capA, r.bidA, r.winnerId === a.id);
    $('panelB').innerHTML = panelHTML(b, r.scoreB, r.capB, r.bidB, r.winnerId === b.id);
    $('panelA').classList.toggle('winner-glow', r.winnerId === a.id);
    $('panelB').classList.toggle('winner-glow', r.winnerId === b.id);
    $('orderCard').innerHTML = orderHTML(r, log);
    $('legLabel').textContent = r.leg;
    $('ledger').innerHTML = ledgerHTML(log, state.cursor);
    $('scrub').value = state.cursor;
    var done = state.cursor >= 59;
    $('duelStatus').textContent = done
      ? (log.winnerId ? '🏆 ' + botName(log.winnerId) + ' wins the duel ' + log.totalA + ' : ' + log.totalB
                       : 'Draw ' + log.totalA + ' : ' + log.totalB)
      : 'Order ' + (state.cursor + 1) + ' of 60 sealed bids';
    /* replay mirrors the same cursor */
    $('replaySeed').textContent = 'SEED ' + log.seed;
    $('replayHash').textContent = 'HASH ' + log.hash;
    $('repPanelA').style.borderTopColor = a.color; $('repPanelB').style.borderTopColor = b.color;
    $('repPanelA').innerHTML = panelHTML(a, r.scoreA, r.capA, r.bidA, r.winnerId === a.id);
    $('repPanelB').innerHTML = panelHTML(b, r.scoreB, r.capB, r.bidB, r.winnerId === b.id);
    $('repOrder').innerHTML = orderHTML(r, log) +
      '<div class="verdict">Why: ' + r.reason + (r.winnerId ? ' · profit = bid − cost = +' + r.profit : '') + '</div>';
    $('repLedger').innerHTML = ledgerHTML(log, state.cursor);
    bindLedgerClicks();
  }
  function bindLedgerClicks() {
    document.querySelectorAll('.lrow').forEach(function (el) {
      el.onclick = function () { state.cursor = +el.getAttribute('data-i'); render(); };
    });
  }
  function setPlaying(on) {
    state.playing = on;
    $('playBtn').textContent = on ? '⏸ Pause' : '▶ Play';
    $('repPlay').textContent = on ? '⏸ Pause' : '▶ Play replay';
    clearInterval(state.timer);
    if (on) state.timer = setInterval(function () {
      if (state.cursor >= 59) { setPlaying(false); return; }
      state.cursor++; render();
    }, 650);
  }

  function runLeague() {
    var table = E.runLeague($('leagueSeed').value || 'league-1');
    var medals = ['🥇','🥈','🥉'];
    $('leagueTable').innerHTML = '<tr><th>#</th><th>Bot</th><th>Family</th><th>W</th><th>D</th><th>L</th>' +
      '<th>League pts</th><th>Avg score / duel</th><th>Medal</th></tr>' +
      table.map(function (r, i) {
        return '<tr><td>' + (i + 1) + '</td><td><span class="dot" style="background:' + r.bot.color + '"></span><b>' +
          r.bot.name + '</b></td><td>' + r.bot.family + '</td><td>' + r.w + '</td><td>' + r.d + '</td><td>' + r.l +
          '</td><td><b>' + r.pts + '</b></td><td>' + (r.score / r.duels).toFixed(1) + '</td><td>' +
          (medals[i] || '') + '</td></tr>';
      }).join('');
    var champ = table[0], scorer = table.slice().sort(function (x, y) { return y.score - x.score; })[0];
    $('medals').innerHTML =
      '<span>🏆 Champion: <b>' + champ.bot.name + '</b> ' + champ.pts + ' pts</span>' +
      '<span>🎯 Top scorer: <b>' + scorer.bot.name + '</b> avg ' + (scorer.score / scorer.duels).toFixed(1) + '</span>' +
      '<span>⚖ 198 duels · 11,880 sealed bids · 0 seat-priority titles</span>' +
      '<span>🔁 Every duel replayable from its seed</span>';
  }

  function runCompare() {
    var x = findBot($('verX').value), y = findBot($('verY').value);
    var opps = [E.botById('sprint'), E.botById('marge'), E.botById('sniper')];
    var cmp = E.compareVersions(x, y, opps, $('cmpSeed').value || 'cmp-7', arenaById($('cmpArena').value));
    $('cmpSummary').textContent = y.name + ' vs ' + x.name + ': total ' + cmp.totalY + ' vs ' + cmp.totalX +
      ' (' + (cmp.delta >= 0 ? '+' : '') + cmp.delta + ') across 3 opponents × 60 orders · ' +
      cmp.changed.length + ' orders changed';
    $('cmpTable').innerHTML = '<tr><th>Opponent</th><th>' + x.name + ' (X)</th><th>' + y.name + ' (Y)</th><th>Verdict</th></tr>' +
      cmp.rows.map(function (r) {
        return '<tr><td><b>' + r.opp.name + '</b></td><td>' + r.xScore + ' : ' + r.xOpp + (r.xWin ? ' 🏆' : '') +
          '</td><td>' + r.yScore + ' : ' + r.yOpp + (r.yWin ? ' 🏆' : '') + '</td><td>' +
          (r.yScore > r.xScore ? 'Y ahead +' + (r.yScore - r.xScore) : r.yScore < r.xScore ? 'X ahead +' + (r.xScore - r.yScore) : 'level') +
          '</td></tr>';
      }).join('');
    $('cmpChanged').innerHTML = cmp.changed.slice(0, 24).map(function (c) {
      return '<div class="lrow"><span>vs ' + c.opp + ' L' + c.leg + ' #' + (c.index + 1) + ' ' + c.route +
        ' · ' + c.size + 'u ≤' + c.ceiling + ' · opp bid ' + (c.oppBid === null ? 'pass' : c.oppBid) + '</span>' +
        '<span>X bid ' + (c.bidX === null ? 'pass' : c.bidX) + ' → ' + c.xResult +
        ' · Y bid ' + (c.bidY === null ? 'pass' : c.bidY) + ' → ' + c.yResult + '</span></div>';
    }).join('') || '<div class="hint">No orders changed — versions are behaviourally identical on these seeds.</div>';
  }

  function switchScreen(name) {
    state.screen = name;
    document.querySelectorAll('#tabs button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-screen') === name);
    });
    document.querySelectorAll('.screen').forEach(function (s) {
      s.classList.toggle('active', s.id === 'screen-' + name);
    });
    if (name === 'league' && !$('leagueTable').innerHTML) runLeague();
    if (name === 'compare' && !$('cmpTable').innerHTML) runCompare();
  }

  function init() {
    fillBotSelect($('botA'), 'taktik'); fillBotSelect($('botB'), 'ledger');
    fillBotSelect($('verX'), 'taktik');
    extraBots.push(E.customBot('TAKTIK v2', 1.9, 0.3, 10));
    fillBotSelect($('verY'), extraBots[0].id);
    fillBotSelect($('ghostBot'), 'taktik');
    fillArenaSelect($('arenaSel'), 'harbor-dawn'); fillArenaSelect($('cmpArena'), 'final-stamp');
    $('botRoster').innerHTML = E.BOTS.map(function (b) {
      return '<div><span class="dot" style="background:' + b.color + '"></span><b>' + b.name + '</b> · ' +
        b.family + ' — ' + b.motto + '</div>';
    }).join('');

    document.querySelectorAll('#tabs button').forEach(function (b) {
      b.onclick = function () { switchScreen(b.getAttribute('data-screen')); };
    });
    $('newDuel').onclick = function () { state.cursor = 0; newDuel(); };
    $('botA').onchange = $('botB').onchange = $('arenaSel').onchange = newDuel;
    $('playBtn').onclick = $('repPlay').onclick = function () {
      if (state.cursor >= 59) state.cursor = 0;
      setPlaying(!state.playing);
    };
    $('stepFwd').onclick = $('repFwd').onclick = function () { state.cursor = Math.min(59, state.cursor + 1); render(); };
    $('stepBack').onclick = $('repBack').onclick = function () { state.cursor = Math.max(0, state.cursor - 1); render(); };
    $('scrub').oninput = function () { state.cursor = +$('scrub').value; render(); };
    $('openReplay').onclick = function () {
      $('seedInput').value = $('replaySeedInput').value; state.cursor = 0; newDuel();
    };
    $('ghostBid').oninput = function () { $('ghostBidVal').textContent = $('ghostBid').value; };
    $('ghostRun').onclick = function () {
      var log = state.log, r = rows()[state.cursor];
      var overrides = {}; var key = r.leg + ':' + r.index;
      overrides[key] = {}; overrides[key][$('ghostBot').value] = +$('ghostBid').value;
      var ghost = E.runDuel(findBot(log.botA), findBot(log.botB), log.seed, arenaById(log.arena), overrides);
      $('ghostResult').textContent = 'Ghost: ' + ghost.totalA + ' : ' + ghost.totalB + ' (was ' +
        log.totalA + ' : ' + log.totalB + ') · ' +
        (ghost.winnerId ? botName(ghost.winnerId) + ' wins' : 'draw') + ' · ghost hash ' + ghost.hash;
    };
    $('runLeague').onclick = runLeague;
    $('runCompare').onclick = runCompare;
    $('exportLog').onclick = function () { $('logText').value = JSON.stringify(state.log, null, 1); };
    $('importLog').onclick = function () {
      try {
        var log = JSON.parse($('logText').value);
        var check = E.logHash(JSON.stringify([log.seed, log.arena, log.botA, log.botB, log.leg1, log.leg2]));
        if (check !== log.hash) { $('importStatus').textContent = '✗ Hash mismatch — log was altered'; return; }
        state.log = log; state.cursor = 59; render();
        $('importStatus').textContent = '✓ Hash verified ' + log.hash + ' — replay loaded';
      } catch (e) { $('importStatus').textContent = '✗ Not a valid duel log JSON'; }
    };
    function bindRange(id, out, fmt) {
      $(id).oninput = function () { $(out).textContent = fmt(+$(id).value); };
    }
    bindRange('customMargin', 'customMarginVal', function (v) { return (v / 10).toFixed(1); });
    bindRange('customGreed', 'customGreedVal', function (v) { return (v / 100).toFixed(2); });
    bindRange('customReserve', 'customReserveVal', function (v) { return v; });
    $('addCustom').onclick = function () {
      var bot = E.customBot($('customName').value || 'MY-BOT',
        +$('customMargin').value / 10, +$('customGreed').value / 100, +$('customReserve').value);
      extraBots.push(bot);
      fillBotSelect($('botA'), bot.id); fillBotSelect($('botB'), $('botB').value);
      fillBotSelect($('verX'), $('verX').value); fillBotSelect($('verY'), bot.id);
      state.cursor = 17; newDuel(); switchScreen('arena');
    };

    document.addEventListener('keydown', function (e) {
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (e.key === ' ') { e.preventDefault(); $('playBtn').click(); }
      if (e.key === 'ArrowRight') { state.cursor = Math.min(59, state.cursor + 1); render(); }
      if (e.key === 'ArrowLeft') { state.cursor = Math.max(0, state.cursor - 1); render(); }
      var screens = ['arena', 'replay', 'league', 'compare', 'dev'];
      if (e.key >= '1' && e.key <= '5') switchScreen(screens[+e.key - 1]);
    });

    newDuel();
    /* Screenshot / automation hooks: ?shot=1..4, ?auto=1 */
    var q = new URLSearchParams(location.search);
    var shot = q.get('shot');
    if (shot === '1') { state.cursor = 8; switchScreen('arena'); }
    if (shot === '2') { state.cursor = 41; switchScreen('replay'); $('ghostRun').click(); }
    if (shot === '3') { switchScreen('league'); }
    if (shot === '4') { switchScreen('compare'); }
    if (q.get('auto') === '1') { state.cursor = 0; setPlaying(true); }
    render();
    window.__game = { engine:E, state:state, newDuel:newDuel, switchScreen:switchScreen,
      runLeague:runLeague, runCompare:runCompare };
  }
  document.addEventListener('DOMContentLoaded', init);
})();
