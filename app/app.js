// Screens, timer and sound for Lunchbox. The rules are in game.js.
{
  const KEY = 'lunchbox-game', G = Game;
  const app = document.getElementById('app'), menu = document.getElementById('menu'), say = document.getElementById('say');
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const cards = n => `${n} card${n === 1 ? '' : 's'}`;
  let S, deadline = 0, ticker = 0, lastBeep = 0, lastTap = 0, audio, lock;

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

  /* ---------- picture ---------- */
  const lunchbox = (n, open = true) => {
    const slips = Array.from({ length: Math.min(n, 12) }, (_, i, a = Math.min(n, 12)) => {
      const x = a === 1 ? 142 : 56 + i * (172 / (a - 1)), y = 62 + (i * 37 % 34), r = (i * 53 % 31) - 15;
      return `<g transform="rotate(${r} ${x + 18} 120)"><rect x="${x}" y="${y}" width="38" height="80" rx="5" fill="${i % 3 ? '#fff' : '#ffe3dc'}"/><path d="M${x + 8} ${y + 13}h22M${x + 8} ${y + 22}h14" stroke="#20143a" stroke-width="3" stroke-linecap="round"/></g>`;
    }).join('');
    const lid = open
      ? `<path d="M118 30v-8q0-14 14-14h56q14 0 14 14v8" fill="none" stroke="#d22b23" stroke-width="11"/><path d="M52 50q2-24 26-24h164q24 0 26 24l14 74H38z" fill="#1c62e0"/><path d="M66 56q2-16 18-16h152q16 0 18 16l12 68H54z" fill="#123f9c"/>`
      : '';
    const shut = open ? '' : `<path d="M112 62V44q0-18 18-18h60q18 0 18 18v18" fill="none" stroke="#d22b23" stroke-width="13"/><path d="M30 126V92q0-34 34-34h192q34 0 34 34v34z" fill="#2f77f4"/><path d="M58 74q4-6 14-6h120" stroke="#8fb9ff" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    const latch = x => `<rect x="${x}" y="${open ? 120 : 108}" width="30" height="34" rx="7" fill="#d22b23"/><rect x="${x + 6}" y="${open ? 126 : 114}" width="18" height="7" rx="3.5" fill="#ff8d80"/>`;
    return `<svg viewBox="0 0 320 262" aria-hidden="true"><ellipse cx="160" cy="246" rx="146" ry="11" fill="#dfa60f"/>${lid}${slips}${shut}
      <path d="M30 122h260v92q0 30-30 30H60q-30 0-30-30z" fill="#1c62e0"/><path d="M290 122v92q0 30-30 30H60q-22 0-28-18h208q32 0 32-32v-72z" fill="#174fb8"/><path d="M30 122h260v7H30z" fill="#6ea4ff"/>
      ${latch(62)}${latch(228)}
      <circle cx="126" cy="178" r="11" fill="#fff"/><circle cx="194" cy="178" r="11" fill="#fff"/><circle cx="128" cy="${open ? 175 : 180}" r="6" fill="#20143a"/><circle cx="192" cy="${open ? 175 : 180}" r="6" fill="#20143a"/>
      <path d="M140 198q20 ${open ? 24 : 14} 40 0${open ? 'z' : ''}" fill="${open ? '#20143a' : 'none'}" stroke="#20143a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="104" cy="198" r="8" fill="#ff7c9c"/><circle cx="216" cy="198" r="8" fill="#ff7c9c"/></svg>`;
  };

  /* ---------- pieces ---------- */
  const bar = (left = '') => `<div class="bar"><span>${left}</span><button class="plain" data-do="menu">Menu</button></div>`;
  const btn = (act, label, cls = '', extra = '') => `<button class="${cls}" data-do="${act}" ${extra}>${label}</button>`;
  const roundList = () => `<ol class="rounds">${G.ROUNDS.map((r, i) => `<li><span class="num">${i + 1}</span><div><h2>${r.name}</h2><p>${r.rule}</p></div></li>`).join('')}</ol>`;
  const stepper = (key, label, hint, value, lo, hi) => `<div class="step"><span>${label}<small id="hint-${key}">${hint}</small></span>
    <button data-step="${key}" data-by="-1" aria-label="Fewer: ${label}" ${value <= lo ? 'disabled' : ''}>−</button><output class="num">${value}</output><button data-step="${key}" data-by="1" aria-label="More: ${label}" ${value >= hi ? 'disabled' : ''}>+</button></div>`;
  const secsStep = () => stepper('secs', 'Seconds per turn', '30 is the usual', S.secs, 10, 180);
  const scores = detail => {
    const top = Math.max(1, ...S.teams.map(G.total));
    return `<div class="panel score">${G.ranking(S).map(t => `<div style="--c:${t.color}"><b>${esc(t.name)}</b><span class="num">${G.total(t)}</span><div class="row"><i style="width:${G.total(t) / top * 100}%"></i></div>${detail ? `<small>${t.scores.slice(0, S.round + 1).map((n, i) => `Round ${i + 1}: ${n}`).join(', ')}</small>` : ''}</div>`).join('')}</div>`;
  };
  const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

  /* ---------- screens ---------- */
  const screens = {
    home: () => `<div class="scene"><div class="wrap"><h1>Lunchbox</h1>${lunchbox(9)}<p>Write cards, fill the lunchbox, and get your team to guess them. One phone, passed around.</p>${btn('setup', 'New game')}${btn('share', 'Share the app', 'plain')}</div></div>
      <div class="wrap"><div class="panel"><h2>Three rounds, same cards</h2>${roundList()}<p>Every card guessed is a point. Most points after three rounds wins.</p></div>
      ${navigator.standalone ? '' : `<div class="panel install"><h2>Add it to your phone</h2><ul><li>iPhone: in Safari, tap Share, then Add to Home Screen.</li><li>Android: in Chrome, tap the ⋮ menu, then Add to Home screen.</li></ul><p>It then opens like any other app and works without internet.</p></div>`}</div>`,

    setup: () => `${bar()}<div class="wrap grow"><h1>Who’s playing?</h1>
      <div class="panel">${S.names.map((n, i) => `<div class="name"><input id="name-${i}" data-name="${i}" value="${esc(n)}" maxlength="24" placeholder="Player ${i + 1}" aria-label="Name of player ${i + 1}" autocomplete="off" autocapitalize="words" enterkeyhint="next">${S.names.length > G.MIN_PLAYERS ? `<button data-remove="${i}" aria-label="Remove player ${i + 1}">×</button>` : ''}</div>`).join('')}
        ${S.names.length < G.MAX_PLAYERS ? btn('add', 'Add a player') : ''}</div>
      <div class="panel">${stepper('cardsPer', 'Cards each', `${S.names.length * S.cardsPer} in the lunchbox`, S.cardsPer, 1, 20)}
        ${stepper('teamCount', 'Teams', 'Two or three works well', S.teamCount, 2, G.maxTeams(S))}${secsStep()}</div>
      <div class="end"><p class="warn" role="alert" id="warn"></p>${btn('write', 'Write the cards')}</div></div>`,

    write: () => {
      const who = esc(S.names[S.writer]);
      return S.open
        ? `${bar(`${S.writer + 1} of ${S.names.length}`)}<div class="wrap grow"><h1>${who}’s cards</h1><p>Write anything you like. Only you can see these.</p>
          ${S.drafts[S.writer].map((c, i) => `<label class="slip" for="card-${i}">Card ${i + 1}<textarea id="card-${i}" data-card="${i}" rows="2" maxlength="140" autocomplete="off">${esc(c)}</textarea></label>`).join('')}
          <div class="end"><p class="warn" role="alert" id="warn"></p>${btn('packed', 'Put them in the lunchbox')}</div></div>`
        : `<div class="scene">${bar(`${S.writer + 1} of ${S.names.length}`)}${lunchbox(S.writer * S.cardsPer, S.writer > 0)}</div><div class="wrap grow mid"><h1>Pass the phone to ${who}</h1><p>Everyone else, no peeking.</p>
          <div class="end">${btn('open', `I’m ${who}`)}${S.writer ? btn('back', `Go back to ${esc(S.names[S.writer - 1])}`, 'plain') : ''}</div></div>`;
    },

    teams: () => `${bar(`${cards(S.cards.length)} in the lunchbox`)}<div class="wrap grow"><h1>Here are the teams</h1><p>Tap a player to move them to the next team, or tap a team name to change it.</p>
      ${S.teams.map((t, i) => `<div class="tcard" style="--c:${t.color}"><input id="team-${i}" data-team="${i}" value="${esc(t.name)}" maxlength="24" aria-label="Name of team ${i + 1}" autocomplete="off"><div class="chips">${t.players.map(p => `<button data-move="${p}">${esc(S.names[p])}</button>`).join('') || '<span>Nobody yet</span>'}</div></div>`).join('')}
      <div class="end"><p class="warn">${G.teamsReady(S) ? '' : 'Every team needs at least two players.'}</p>${btn('start', 'Start round 1', '', G.teamsReady(S) ? '' : 'disabled')}${btn('shuffle', 'Shuffle the teams', 'plain')}</div></div>`,

    ready: () => {
      const r = G.ROUNDS[S.round], who = esc(S.names[G.reader(S)]);
      return `<div class="scene">${bar(`Round ${S.round + 1}: ${r.name}`)}${lunchbox(S.box.length)}<p style="padding:0 20px 12px">${cards(S.box.length)} left</p></div>
        <div class="wrap grow mid"><p><b>Up now: ${esc(S.teams[S.turn].name)}</b></p><h1>Pass the phone to ${who}</h1><p>${r.rule} ${S.secs} seconds on the clock.</p>
        <p>${S.teams.map(t => `${esc(t.name)} ${G.total(t)}`).join(' · ')}</p>
        <div class="end">${btn('go', `I’m ${who}, start the clock`, 'light')}</div></div>`;
    },

    play: () => {
      const r = G.ROUNDS[S.round], text = S.cards[S.t.cur], longest = Math.max(...text.split(/\s+/).map(w => w.length));
      const size = text.length > 60 || longest > 17 ? 'l' : text.length > 24 || longest > 9 ? 'm' : '';
      return `${bar(r.rule)}<div class="wrap grow"><div class="clock" id="clock"><div><span class="num" id="secs" role="timer"></span><span>${S.t.got.length} guessed</span></div><div class="track"><i id="fill"></i></div></div>
        <div class="card big ${size}"><span>${esc(text)}</span></div>
        <div class="two">${btn('pass', 'Pass', 'pass', S.box.length < 2 ? 'disabled' : '')}${btn('got', 'Got it', 'got')}</div></div>`;
    },

    review: () => {
      const t = S.t, n = G.turnScore(S);
      return `${bar(`Round ${S.round + 1}: ${G.ROUNDS[S.round].name}`)}<div class="wrap grow"><h1>${t.cur === null ? 'Lunchbox empty!' : 'Time’s up!'}</h1><p>${esc(S.teams[S.turn].name)} guessed ${cards(n)}.</p>
        ${t.got.length || t.cur !== null ? `<div class="panel">${t.got.length ? `<p>Untick any that shouldn’t count. They go back in the lunchbox.</p>` : ''}${t.got.map(c => `<label class="check"><input type="checkbox" id="got-${c}" data-got="${c}" ${t.dropped.includes(c) ? '' : 'checked'}><span>${esc(S.cards[c])}</span></label>`).join('')}
        ${t.cur !== null ? `<label class="check"><input type="checkbox" id="buzzer" ${t.buzzer ? 'checked' : ''}><span>They got the last card right on the buzzer</span></label>` : ''}</div>` : ''}
        <div class="end">${btn('finish', 'Save the score', 'light')}</div></div>`;
    },

    roundEnd: () => `<div class="scene">${bar(`Round ${S.round + 1}: ${G.ROUNDS[S.round].name}`)}${lunchbox(0, false)}</div><div class="wrap grow"><h1>Round ${S.round + 1} is over</h1>${scores(true)}
      ${S.round < 2 ? `<div><h2>Next: ${G.ROUNDS[S.round + 1].name}</h2><p>All ${cards(S.cards.length)} go back in the lunchbox. ${G.ROUNDS[S.round + 1].rule}</p></div>` : ''}
      <div class="end">${btn('next', S.round < 2 ? `Start round ${S.round + 2}` : 'See who won')}</div></div>`,

    final: () => {
      const w = G.winners(S), names = esc(list(w.map(t => t.name)));
      return `<div class="scene">${bar()}${lunchbox(12)}</div><div class="wrap grow"><div class="mid"><h1>${w.length > 1 ? `It’s a tie: ${names}` : `${names} win!`}</h1><p>${w.map(t => esc(list(t.players.map(p => S.names[p])))).join(' and ')}</p></div>${scores(true)}
        <div class="end">${btn('again', 'Play again with new cards')}</div></div>`;
    },
  };

  let shown = '';
  const render = () => {
    const teamed = ['ready', 'play', 'review'].includes(S.phase);
    app.className = `${teamed ? 'team' : ''} ${S.phase}`;
    app.style.setProperty('--team', teamed ? S.teams[S.turn].color : 'var(--sun)');
    app.innerHTML = screens[S.phase]();
    const now = [S.phase, S.writer, S.open].join();
    if (now !== shown) {
      scrollTo(0, 0);
      const h = app.querySelector('h1');
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
    shown = now;
    if (S.phase === 'play') paint();
    save();
  };

  /* ---------- clock and sound ---------- */
  const tone = (freq, len, at = 0) => {
    if (!S.sound || !audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.frequency.value = freq; o.type = 'triangle';
    g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  };
  const wake = () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.()?.catch?.(() => {}); } catch {} };
  const keepAwake = async on => {
    try { if (on) lock = await navigator.wakeLock?.request('screen'); else { await lock?.release(); lock = null; } } catch {}
  };
  const paint = () => {
    const left = S.t.left, secs = Math.ceil(left / 1000);
    document.getElementById('secs').textContent = secs;
    document.getElementById('fill').style.transform = `scaleX(${Math.min(1, left / (S.secs * 1000))})`;
    document.getElementById('clock').classList.toggle('low', secs <= 5);
    return secs;
  };
  const tick = () => {
    S.t.left = Math.max(0, deadline - Date.now());
    const secs = paint();
    if (S.t.left <= 0) {
      stop(); G.endTurn(S);
      tone(330, .35); tone(220, .6, .3);
      try { navigator.vibrate?.([200, 80, 300]); } catch {}
      lastTap = Date.now();
      render();
    } else if (secs !== lastBeep) { lastBeep = secs; if (secs <= 5) tone(880, .1); save(); }
  };
  const stop = () => { clearInterval(ticker); ticker = 0; };
  const run = () => { S.t.paused = false; deadline = Date.now() + S.t.left; lastBeep = Math.ceil(S.t.left / 1000); stop(); ticker = setInterval(tick, 100); keepAwake(true); };
  const pause = () => {
    if (S.phase !== 'play') return;
    if (ticker) S.t.left = Math.max(1, deadline - Date.now());
    stop(); S.t.paused = true; save();
  };

  /* ---------- menu ---------- */
  const openMenu = quitting => {
    pause();
    const playing = S.phase === 'play', inGame = !['home', 'setup'].includes(S.phase);
    menu.innerHTML = quitting
      ? `<h2 id="menu-title">End this game?</h2><p>The cards and scores will be lost. Player names are kept.</p>${btn('quit-yes', 'End the game')}${btn('close', 'Keep playing', 'plain')}`
      : `<h2 id="menu-title">${playing ? 'Paused' : 'Menu'}</h2>${btn('close', playing ? 'Carry on' : 'Close')}${roundList()}
        ${inGame ? secsStep() + (playing ? '<p>A new time starts from the next turn.</p>' : '') : ''}<label class="check"><input type="checkbox" id="sound" ${S.sound ? 'checked' : ''}><span>Sound</span></label>
        ${inGame ? btn('quit', 'End this game', 'plain') : S.phase === 'setup' ? btn('quit-yes', 'Back to the start', 'plain') : ''}`;
    if (!menu.open) menu.showModal();
  };
  menu.addEventListener('close', () => { if (S.phase === 'play') { wake(); run(); } else render(); });

  /* ---------- actions ---------- */
  const warn = text => { document.getElementById('warn').textContent = text; };
  const acts = {
    menu: () => openMenu(), close: () => menu.close(), quit: () => openMenu(true),
    'quit-yes': () => { stop(); keepAwake(false); S = G.create(S); menu.close(); },
    share: async () => {
      const url = location.href.split('#')[0], b = app.querySelector('[data-do=share]');
      try {
        if (navigator.share) await navigator.share({ title: 'Lunchbox', text: 'Lunchbox: a party game for one phone.', url });
        else { await navigator.clipboard.writeText(url); b.textContent = say.textContent = 'Link copied'; }
      } catch (e) { if (e.name !== 'AbortError') b.textContent = say.textContent = url; }
    },
    setup: () => { S.phase = 'setup'; render(); },
    add: () => { S.names.push(''); render(); document.getElementById(`name-${S.names.length - 1}`).focus(); },
    write: () => {
      const d = G.duplicateName(S);
      if (d) return warn(`Two players are called ${d}. Change one so you can tell them apart.`);
      G.startWriting(S); render();
    },
    open: () => { S.open = true; render(); },
    back: () => { S.writer--; S.open = false; render(); },
    packed: () => {
      const blank = S.drafts[S.writer].findIndex(c => !c.trim());
      app.querySelectorAll('.slip').forEach((e, i) => e.classList.toggle('miss', !S.drafts[S.writer][i].trim()));
      if (blank >= 0) { warn(`Card ${blank + 1} is still empty.`); return document.getElementById(`card-${blank}`).focus(); }
      G.doneWriting(S); render();
    },
    shuffle: () => { G.allocate(S); render(); },
    start: () => { G.startGame(S); render(); },
    go: () => { wake(); G.startTurn(S); run(); render(); },
    got: () => { G.got(S); tone(660, .12); tone(990, .16, .09); if (S.phase !== 'play') stop(); render(); },
    pass: () => { G.pass(S); render(); },
    finish: () => { G.finishTurn(S); render(); },
    next: () => { G.nextRound(S); if (S.phase === 'final') keepAwake(false); render(); },
    again: () => { S = G.create(S); S.phase = 'setup'; render(); },
  };
  const step = b => {
    const k = b.dataset.step, by = +b.dataset.by;
    S[k] = k === 'secs' ? Math.min(180, Math.max(10, S.secs + by * 5)) : S[k] + by;
    const again = `[data-step="${k}"][data-by="${by}"]`, inMenu = menu.open;
    if (inMenu) { save(); openMenu(); } else render();
    (inMenu ? menu : app).querySelector(again).focus();
    say.textContent = S[k];
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.step) return step(b);
    if (d.remove) { S.names.splice(+d.remove, 1); S.teamCount = Math.min(S.teamCount, G.maxTeams(S)); return render(); }
    if (d.move) { G.movePlayer(S, +d.move); return render(); }
    // Ignore the second half of a double tap, which would land on the next card or screen.
    if (['got', 'pass', 'go', 'finish', 'next', 'open', 'packed'].includes(d.do)) {
      if (Date.now() - lastTap < 350) return;
      lastTap = Date.now();
    }
    acts[d.do]?.();
  });
  document.addEventListener('input', e => {
    const d = e.target.dataset, v = e.target.value;
    if (d.name) S.names[d.name] = v;
    else if (d.card) { S.drafts[S.writer][d.card] = v; if (v.trim()) e.target.closest('.slip').classList.remove('miss'); }
    else if (d.team) S.teams[d.team].name = v.trim() || G.TEAMS[d.team].name;
    else return;
    save();
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.got) { G.toggleDropped(S, +t.dataset.got); render(); document.getElementById(t.id).focus(); }
    else if (t.id === 'buzzer') { S.t.buzzer = t.checked; render(); document.getElementById('buzzer').focus(); }
    else if (t.id === 'sound') { S.sound = t.checked; save(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.dataset?.name || e.isComposing) return;
    const next = document.getElementById(`name-${+e.target.dataset.name + 1}`);
    if (next) next.focus(); else if (S.names.length < G.MAX_PLAYERS) acts.add();
  });
  // Leaving the page mid-turn pauses it and hides the card.
  document.addEventListener('visibilitychange', () => { if (document.hidden && S?.phase === 'play' && !menu.open) openMenu(); });

  const old = load();
  S = old?.v === 1 && screens[old.phase] ? old : G.create();
  if (S.phase === 'write') S.open = false;
  render();
  if (S.phase === 'play') openMenu();
}
