// Challenge games + game log, headless: node tests/challenge-ui.mjs <url> [shotDir]
import { check } from '../tools/challenge-check.mjs';
const noThanks = async (p) => { const no = p.getByText('No thanks', { exact: true }); if (await no.isVisible().catch(() => false)) await no.click(); };
// one tap on screen: roll once, then take the first open row
const tap = (p) => p.evaluate(() => {
  const A = window.YachtApp, s = A.G && A.G.s; if (!s || s.over) return true; if (A.busy) return false;
  const back = document.querySelector('.sheet-back [data-act=close]'); if (back) { back.click(); return false; }
  const score = document.querySelector('[data-act=score]:not(:disabled)'), row = document.querySelector('.sheet .lab.open'), roll = document.querySelector('[data-act=roll]:not(:disabled)');
  if (s.roll === 0) { if (roll) roll.click(); } else if (score) score.click(); else if (row) row.click();
  return false;
});
await check({
  game: 'yacht-dice', url: process.argv[2], out: process.argv[3],
  init: () => { try { if (!localStorage.getItem('yacht:settings')) localStorage.setItem('yacht:settings', JSON.stringify({ rules: 'generala', people: 1, computers: 1, level: 'easy', speed: 'fast' })); } catch (e) {} },
  ready: async (p) => { await p.waitForTimeout(400); await noThanks(p); },
  start: async (p) => { await p.waitForTimeout(300); await noThanks(p); await p.click('[data-act="play"]'); await p.waitForTimeout(300); },
  off: (p) => p.evaluate(() => !document.querySelector('.sheet .hd.adv') && !document.querySelector('.dslot.rec') && /advice is off|^$/.test((document.querySelector('.advice .l1') || {}).textContent || '')),
  move: async (p) => { for (let i = 0; i < 8; i++) { await tap(p); await p.waitForTimeout(150); } },
  resume: async () => {},
  leave: async (p) => { await p.click('#tabs [data-tab="settings"]'); await p.click('#v-settings [data-act="quit"]'); },
  home: async (p) => { await p.click('#tabs [data-tab="play"]'); await p.waitForTimeout(300); },
  lost: () => localStorage.removeItem('yacht:game'),
  finish: async (p) => { await p.click('#tabs [data-tab="play"]'); for (let i = 0; i < 1500; i++) { if (await tap(p)) return; await p.waitForTimeout(80); } },
  finishMs: 8000, need: ['n', 'k', 'l', 'v', 'o', 'sc', 'os'], x: [],
  verify: (g, p) => p.evaluate((g) => { const A = YachtApp, s = A.G.s, t = s.sheets.map((sh) => sh.reduce((a, b) => a + (b || 0), 0)); return g.sc === t[0] && g.n === 2 && g.os[0] === t[1] && g.x && (g.x.lost == null || g.x.lost >= 0) ? true : JSON.stringify([t, g]); }, g),
});
