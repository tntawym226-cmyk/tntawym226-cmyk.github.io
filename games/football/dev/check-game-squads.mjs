/* item 12 checker against what the game ships: per club, the players in the squad record,
   whether every name carries a source URL, and whether every number the engine puts on
   the pitch is a number from that record. */
import fs from 'node:fs';
const here = new URL('.', import.meta.url);
const root = new URL('../', here);
globalThis.window = globalThis;
function load(f) { (0, eval)(fs.readFileSync(new URL(f, root), 'utf8')); }
load('data.js');
let engineOK = true, engineErr = '';
try { load('engine.js'); } catch (e) { engineOK = false; engineErr = e.message; }
const FB = globalThis.FB;

const rows = [];
let sourcedClubs = 0, sourcedPlayers = 0, ownClubs = 0, ownPlayers = 0, badNumbers = 0, dups = 0;
for (let i = 0; i < FB.TEAMS.length; i++) {
  const club = FB.TEAMS[i];
  const squad = FB.squad(i, 16);
  const src = (FB.SQUAD_SRC || {})[club.id];
  const real = squad.filter(p => p.real).length;
  const nos = squad.filter(p => p.real && p.no).map(p => p.no);
  const dup = nos.length - new Set(nos).size;
  if (src && real) { sourcedClubs++; sourcedPlayers += real; } else { ownClubs++; ownPlayers += squad.length; }
  dups += dup;
  let onPitch = '', mismatch = 0;
  if (engineOK && FB.createMatch) {
    const m = FB.createMatch({ home: i, away: (i + 1) % FB.TEAMS.length, difficulty: 'normal', halfLen: 1, human: false, mode: 'quick' });
    const nums = m.players.filter(p => p.team === 0).map(p => p.num);
    onPitch = nums.join(',');
    if (nos.length) {
      const rec = new Set(nos);
      mismatch = nums.filter(n => !rec.has(n)).length;
      badNumbers += mismatch;
    }
  }
  rows.push(
    (club.en || club.ar).padEnd(24) +
    ' squad=' + String(squad.length).padStart(2) +
    ' sourced=' + String(real).padStart(2) +
    ' source=' + (src ? 'yes' : 'no ') +
    ' dupNos=' + (dup || 0) +
    ' pitch=' + (onPitch || '-') +
    (mismatch ? ' MISMATCH=' + mismatch : '')
  );
}
console.log('clubs in the league:        ' + FB.TEAMS.length);
console.log('clubs with a real squad:    ' + sourcedClubs + '  (' + sourcedPlayers + ' players with a source URL)');
console.log("clubs on the game's own XI: " + ownClubs + '  (' + ownPlayers + ' generated players)');
console.log('duplicate shirt numbers:    ' + dups);
console.log('pitch numbers not in the squad record: ' + (engineOK ? badNumbers : 'engine not loaded: ' + engineErr));
console.log('');
for (const r of rows) console.log(r);
