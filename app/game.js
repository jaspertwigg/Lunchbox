// The rules of Lunchbox. No page code in here, so it can be tested on its own.
const Game = (() => {
  const ROUNDS = [
    { name: 'Describe it', rule: 'Say anything except the words on the card.' },
    { name: 'One word', rule: 'Say one word only for each card.' },
    { name: 'Act it out', rule: 'No words at all. Actions only.' },
  ];
  const TEAMS = [
    { name: 'Tomatoes', color: '#d22b23' },
    { name: 'Blueberries', color: '#2450c8' },
    { name: 'Kiwis', color: '#1a7541' },
    { name: 'Grapes', color: '#7433b0' },
    { name: 'Carrots', color: '#b34700' },
    { name: 'Radishes', color: '#bd2069' },
  ];
  const MIN_PLAYERS = 4, MAX_PLAYERS = 20;

  const shuffle = (list, rnd = Math.random) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const sum = a => a.reduce((x, y) => x + y, 0);

  const create = (old = {}) => ({
    v: 1, phase: 'home',
    names: old.names ? [...old.names] : ['', '', '', ''],
    cardsPer: old.cardsPer || 4, teamCount: old.teamCount || 2,
    secs: old.secs || 30, sound: old.sound !== false,
  });

  // Every team needs a reader and at least one guesser.
  const maxTeams = s => Math.min(TEAMS.length, Math.floor(s.names.length / 2));
  const nameOf = (s, i) => s.names[i].trim() || `Player ${i + 1}`;
  const duplicateName = s => {
    const seen = new Set();
    for (let i = 0; i < s.names.length; i++) {
      const n = nameOf(s, i), k = n.toLowerCase();
      if (seen.has(k)) return n;
      seen.add(k);
    }
    return null;
  };

  const startWriting = s => {
    s.names = s.names.map((_, i) => nameOf(s, i));
    s.teamCount = Math.min(s.teamCount, maxTeams(s));
    s.drafts = s.names.map(() => Array(s.cardsPer).fill(''));
    s.writer = 0; s.open = false; s.phase = 'write';
  };
  const doneWriting = (s, rnd) => {
    s.open = false;
    if (++s.writer < s.names.length) return;
    s.cards = s.drafts.flat().map(t => t.trim());
    delete s.drafts;
    allocate(s, rnd);
    s.phase = 'teams';
  };
  const allocate = (s, rnd) => {
    const order = shuffle(s.names.map((_, i) => i), rnd);
    s.teams = Array.from({ length: s.teamCount }, (_, t) => ({
      name: s.teams?.[t]?.name || TEAMS[t].name, color: TEAMS[t].color,
      players: order.filter((_, i) => i % s.teamCount === t), next: 0, scores: [0, 0, 0],
    }));
  };
  const movePlayer = (s, p) => {
    const from = s.teams.findIndex(t => t.players.includes(p));
    s.teams[from].players = s.teams[from].players.filter(x => x !== p);
    s.teams[(from + 1) % s.teams.length].players.push(p);
  };
  const teamsReady = s => s.teams.every(t => t.players.length >= 2);

  const fillBox = s => { s.box = s.cards.map((_, i) => i); };
  const startGame = s => { s.round = 0; s.turn = 0; fillBox(s); s.phase = 'ready'; };
  const reader = (s, t = s.turn) => s.teams[t].players[s.teams[t].next % s.teams[t].players.length];

  // Random card, leaving passed cards until the others have been seen.
  const draw = (s, rnd = Math.random) => {
    const t = s.t, others = s.box.filter(c => c !== t.cur);
    let pool = others.filter(c => !t.passed.includes(c));
    if (!pool.length) { t.passed = []; pool = others; }
    if (!pool.length) pool = s.box;
    t.cur = pool[Math.floor(rnd() * pool.length)];
  };
  const startTurn = (s, rnd) => {
    s.t = { got: [], passed: [], dropped: [], cur: null, left: s.secs * 1000, paused: false, buzzer: false };
    draw(s, rnd); s.phase = 'play';
  };
  const got = (s, rnd) => {
    const t = s.t;
    t.got.push(t.cur);
    s.box = s.box.filter(c => c !== t.cur);
    t.cur = null;
    if (s.box.length) draw(s, rnd); else endTurn(s);
  };
  const pass = (s, rnd) => {
    if (s.box.length < 2) return false;
    s.t.passed.push(s.t.cur); draw(s, rnd); return true;
  };
  const endTurn = s => { s.phase = 'review'; };
  const toggleDropped = (s, c) => {
    const d = s.t.dropped;
    s.t.dropped = d.includes(c) ? d.filter(x => x !== c) : [...d, c];
  };
  const turnScore = s => s.t.got.length - s.t.dropped.length + (s.t.buzzer ? 1 : 0);
  const finishTurn = s => {
    const t = s.t, team = s.teams[s.turn];
    team.scores[s.round] += turnScore(s);
    s.box.push(...t.dropped);
    if (t.buzzer) s.box = s.box.filter(c => c !== t.cur);
    team.next++;
    s.turn = (s.turn + 1) % s.teams.length;
    delete s.t;
    s.phase = s.box.length ? 'ready' : 'roundEnd';
  };
  const nextRound = s => {
    if (s.round === 2) { s.phase = 'final'; return; }
    s.round++; fillBox(s); s.phase = 'ready';
  };
  const total = t => sum(t.scores);
  const ranking = s => [...s.teams].sort((a, b) => total(b) - total(a));
  const winners = s => { const r = ranking(s); return r.filter(t => total(t) === total(r[0])); };

  return { ROUNDS, TEAMS, MIN_PLAYERS, MAX_PLAYERS, create, maxTeams, nameOf, duplicateName, startWriting,
    doneWriting, allocate, movePlayer, teamsReady, startGame, reader, startTurn, got, pass, endTurn,
    toggleDropped, turnScore, finishTurn, nextRound, total, ranking, winners };
})();
if (typeof module !== 'undefined') module.exports = Game;
