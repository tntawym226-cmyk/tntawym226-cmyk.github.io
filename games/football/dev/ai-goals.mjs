/* how often the AI actually scores: N matches, scoreline of each, three runs per configuration */
import fs from 'node:fs';
const root = new URL('../', import.meta.url);
globalThis.window = globalThis;
for (const f of ['data.js', 'engine.js']) (0, eval)(fs.readFileSync(new URL(f, root), 'utf8'));
const FB = globalThis.FB;
const N = +(process.argv[2] || 10), HALF = +(process.argv[3] || 180);
const DIFF = process.argv[4] || 'normal', HUMAN = process.argv[5] === 'human';
const TAG = process.argv[6] || '';
let goals = 0, shots = 0, onTarget = 0, saves = 0, zero = 0, draws = 0;
const lines = [];
for (let i = 0; i < N; i++) {
  const home = i % FB.TEAMS.length, away = (i + 3) % FB.TEAMS.length;
  const m = FB.createMatch({ home, away, difficulty: DIFF, halfLen: HALF, human: HUMAN, mode: 'quick' });
  let guard = 0;
  while (!m.done && guard < 90000) { m.paused = false; FB.step(m, 1 / 60); guard++; }
  const sc = m.score[0] + '-' + m.score[1];
  goals += m.score[0] + m.score[1];
  shots += m.stats.shots[0] + m.stats.shots[1];
  onTarget += m.stats.onTarget[0] + m.stats.onTarget[1];
  saves += (m.stats.saves ? m.stats.saves[0] + m.stats.saves[1] : 0);
  if (m.score[0] === 0 && m.score[1] === 0) zero++;
  if (m.score[0] === m.score[1]) draws++;
  lines.push(`${FB.TEAMS[home].en} v ${FB.TEAMS[away].en}: ${sc}  shots ${m.stats.shots[0]}/${m.stats.shots[1]}  on ${m.stats.onTarget[0]}/${m.stats.onTarget[1]}`);
}
console.log(`== ${TAG} half=${HALF} diff=${DIFF} human=${HUMAN}`);
console.log(lines.join('\n'));
console.log(`${N} matches: ${goals} goals (${(goals / N).toFixed(2)}/match), ${(shots / N).toFixed(1)} shots, ${(onTarget / N).toFixed(1)} on target, ${(saves / N).toFixed(1)} saves, ${zero} goalless, ${draws} drawn\n`);
