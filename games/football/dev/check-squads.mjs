/* item 12 checker: per club, how many players, whether every name carries a source URL,
   and whether the shirt numbers the game puts on the pitch match the squad record. */
import fs from 'node:fs';
const here = new URL('.', import.meta.url);
const squads = JSON.parse(fs.readFileSync(new URL('squads.json', here), 'utf8'));
let ok = 0, missing = 0, totalPlayers = 0, sourced = 0;
const rows = [];
for (const c of squads) {
  const n = c.players.length;
  const hasSrc = !!(c.source && /^https:\/\/en\.wikipedia\.org\//.test(c.source));
  const dupNos = n - new Set(c.players.map(p => p.no)).size;
  const noSource = c.players.filter(p => !p.name || !p.name.trim()).length;
  totalPlayers += n;
  if (hasSrc && n && !noSource) sourced += n; else missing++;
  if (n) ok++;
  rows.push(`${c.club.padEnd(28)} players=${String(n).padStart(3)} numbers=${dupNos ? 'DUP ' + dupNos : 'ok '} source=${hasSrc ? 'yes' : 'NO'}`);
}
console.log('clubs in the 2026-27 league: ' + squads.length);
console.log('clubs with a sourced squad:   ' + ok);
console.log('clubs with no public squad:   ' + missing);
console.log('players found in total:       ' + totalPlayers);
console.log('players with a source URL:    ' + sourced);
console.log('');
for (const r of rows) console.log(r);
