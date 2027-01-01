const test = require('node:test'), assert = require('node:assert');
const G = require('../app/game.js');

const ready = (players, teams, per) => {
  const s = G.create({ names: Array(players).fill(''), teamCount: teams, cardsPer: per });
  G.startWriting(s);
  for (let p = 0; p < players; p++) { s.drafts[p] = s.drafts[p].map((_, c) => `p${p}c${c}`); G.doneWriting(s); }
  G.startGame(s);
  return s;
};

for (const [players, teams, per] of [[4, 2, 1], [7, 3, 4], [12, 6, 3]])
  test(`full random game: ${players} players, ${teams} teams, ${per} cards`, () => {
    const s = ready(players, teams, per), all = players * per;
    assert.equal(s.cards.length, all);
    let lastTeam = -1; const lastReader = {};
    while (s.phase !== 'final') {
      if (s.phase === 'roundEnd') {
        assert.equal(s.teams.reduce((n, t) => n + t.scores[s.round], 0), all);
        G.nextRound(s); continue;
      }
      assert.notEqual(s.turn, lastTeam); lastTeam = s.turn;
      assert.notEqual(G.reader(s), lastReader[s.turn]); lastReader[s.turn] = G.reader(s);
      G.startTurn(s);
      for (let i = 0; i < 4 && s.phase === 'play'; i++) Math.random() < .5 ? G.got(s) : G.pass(s);
      if (s.phase === 'play') { G.endTurn(s); s.t.buzzer = Math.random() < .3; }
      if (s.t.got.length && Math.random() < .3) G.toggleDropped(s, s.t.got[0]);
      G.finishTurn(s);
      assert.equal(new Set(s.box).size, s.box.length);
    }
    assert.equal(s.teams.reduce((n, t) => n + G.total(t), 0), all * 3);
  });

test('passing shows every other card before repeating one', () => {
  const s = ready(4, 2, 2); G.startTurn(s);
  const seen = [s.t.cur];
  for (let i = 0; i < 7; i++) { G.pass(s); seen.push(s.t.cur); }
  assert.equal(new Set(seen).size, 8);
  const last = s.t.cur; G.pass(s); assert.notEqual(s.t.cur, last);
});
test('the only card left cannot be passed', () => {
  const s = ready(4, 2, 1); G.startTurn(s); G.got(s); G.got(s); G.got(s);
  assert.equal(G.pass(s), false);
});
test('un-ticking the last card keeps the round going', () => {
  const s = ready(4, 2, 1); G.startTurn(s); for (let i = 0; i < 4; i++) G.got(s);
  assert.equal(s.phase, 'review'); G.toggleDropped(s, s.t.got[3]); G.finishTurn(s);
  assert.equal(s.phase, 'ready'); assert.equal(s.box.length, 1);
});
test('every team needs two players, and ties share the win', () => {
  const s = ready(4, 2, 1); assert.ok(G.teamsReady(s)); assert.equal(G.winners(s).length, 2);
  G.movePlayer(s, s.teams[0].players[0]); assert.ok(!G.teamsReady(s));
});
