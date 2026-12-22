import { Combat } from '../src/engine/combat';
import type { Hit, Unit } from '../src/engine/types';
import { warrior } from '../src/specs/warrior';
import { ARMS_STATS } from '../src/specs/warrior/data';
import { balanceOption } from '../src/specs/warrior/balance';
import { talentsFor } from '../src/specs/warrior/talents';

let checks = 0;
function check(ok: unknown, message: string): void {
  if (!ok) throw new Error('Arms regression: ' + message);
  checks++;
}
const close = (a: number, b: number) => Math.abs(a - b) < 0.001;
function yard(opts: Record<string, number | string | boolean> = {}): Combat {
  const c = new Combat(warrior, { build: 'arms-2h', ...opts });
  c.stats = structuredClone(ARMS_STATS);
  c.stats.mainHand = { name: 'Test axe', min: 100, max: 100, speed: 3.5, type: 'axe', twoHand: true };
  c.stats.attackPower = 0; c.stats.crit = 0; c.stats.hit = 0;
  c.random = () => 0.99;
  const u: Unit = { id: 1, name: 'Training dummy', level: 63, health: 1e6, maxHealth: 1e6,
    armor: 0, auras: new Map(), x: 0, z: 0, facing: 0, radius: 0.5 };
  c.targets = [u]; c.target = u; c.player.x = 0; c.player.z = -2; c.player.facing = 0;
  c.healthLocked = true;
  c.reset();
  return c;
}
const hit = (c: Combat, id: string) => c.meter.rows.get(id)?.total ?? 0;
{
  const c = yard();
  check(c.player.resource === 0, 'starts at zero Rage');
  check(c.cost(c.ability('spearingStrike')!) === 0, 'Spearing Strike free');
  check(c.use('spearingStrike'), 'Spearing Strike works at zero Rage');
  check(c.player.resource === 15, '15 Rage immediately');
  check(c.cooldownLeft('spearingStrike').left === 15, '15 sec cooldown');
  check(!c.use('spearingStrike'), 'cannot cast during cooldown');
  check(close(c.player.gcdEnd, 1.5), '1.5 sec GCD');
  c.stopAutoAttack(); c.update(1.5);
  check(!c.use('spearingStrike'), 'cannot bypass cooldown with GCD elapsed');
  c.reset(); check(c.player.resource === 0 && c.cooldownLeft('spearingStrike').left === 0, 'reset clears Rage and cooldown');
}
{
  const c = yard(); c.random = () => 0;
  check(c.use('spearingStrike') && c.player.resource === 15, 'avoided Spearing grants Rage');
  check(hit(c, 'spearingStrike') === 0, 'miss deals no damage');
}
{
  const c = yard(), g = yard({ giantDummy: true }), a = yard({ shieldedDummy: true });
  c.use('spearingStrike'); g.use('spearingStrike'); a.use('spearingStrike');
  check(Math.abs(hit(g, 'spearingStrike') - 2 * hit(c, 'spearingStrike')) <= 1, 'Giant damage doubled');
  check(hit(a, 'spearingStrike') === hit(g, 'spearingStrike'), 'physical absorb bonus matches Giant');
}
{
  const c = yard({ armsAdvanced: true, [balanceOption('spearingCost')]: 3, [balanceOption('spearingRage')]: 22,
    [balanceOption('spearingCooldown')]: 4, [balanceOption('spearingCoefficient')]: 1 });
  check(!c.use('spearingStrike'), 'override cost enforced');
  c.player.resource = 3;
  check(c.use('spearingStrike') && c.player.resource === 22 && c.cooldownLeft('spearingStrike').left === 4, 'override cost/gain/CD in engine');
  const base = yard(); base.use('spearingStrike');
  check(hit(c, 'spearingStrike') > hit(base, 'spearingStrike'), 'override coefficient changes actual hit');
  c.options.armsAdvanced = false; c.reset();
  check(c.use('spearingStrike') && c.player.resource === 15 && c.cooldownLeft('spearingStrike').left === 15, 'disabling restores defaults');
}
{
  const c = yard(); c.player.resource = 30; c.use('mortalStrike');
  check(c.player.resource === 0, 'Mortal Strike spends 30');
  check(c.cooldownLeft('mortalStrike').left === 6, 'Mortal Strike cooldown');
  check(hit(c, 'mortalStrike') === c.physicalDamage(c.target!, 'mortalStrike', (100 + 160) * 1.5, 'hit'), 'Mortal Strike 150% including rank 4 bonus (WoWSims)');
  check(!!c.aura(c.target!, 'mortalStrike'), 'healing-reduction visual debuff');
}
{
  const c = yard(); c.use('attack'); c.update(0.05); c.player.resource = 60;
  const before = c.swingLeft('main').left;
  check(c.use('slam') && close(c.player.gcdEnd - c.t, 1), 'Improved Slam GCD 1 sec');
  c.update(1.01);
  check(c.cooldownLeft('slam').left > 9.9, 'Improved Slam 10-sec cooldown');
  check(Math.abs(c.swingLeft('main').left - (before - 1.01)) < 0.06, 'Improved Slam leaves swing timer alone');
}
{
  const c = yard(); c.player.resource = 50;
  check(c.use('berserkerStance') && c.player.resource === 25, '3/3 Improved Tactical Mastery retains 25');
  check(!c.use('spearingStrike'), 'Battle Stance required');
  check(!c.use('battleStance'), 'stance swaps share lockout');
  c.update(1.01); check(c.use('battleStance'), 'can switch back after lockout');
}
{
  const c = yard(); c.use('attack'); c.update(0.05);
  c.player.resource = 50;
  check(c.use('heroicStrike') && c.player.resource === 50 && c.queuedSwing === 'heroicStrike', 'HS not paid when queued');
  check(c.use('heroicStrike') && c.queuedSwing === 'heroicStrike', 'repress does not cancel');
  check(c.use('cancelQueuedSwing') && c.queuedSwing === null && c.player.resource === 50, 'manual cancellation does not spend Rage');
  c.use('heroicStrike');
  const left = c.swingLeft('main').left;
  c.update(left + 0.01);
  check(c.queuedSwing === null && hit(c, 'heroicStrike') > 0, 'queued HS replaces swing');
  check(c.player.resource < 50, 'HS spends Rage on swing');
  c.player.resource = 50; c.use('cleave'); c.player.resource = 0;
  c.update(c.swingLeft('main').left + 0.01);
  check(c.queuedSwing === null && c.player.resource > 0, 'insufficient Rage drops queue and returns white swing Rage');
}
{
  const c = yard({ armsAdvanced: true, [balanceOption('bloodthrillChance')]: 50 });
  c.player.resource = 50; c.use('rend'); c.stopAutoAttack();
  c.random = () => 0.5;
  c.deal({ target: c.target!, source: 'melee_mh', outcome: 'hit', school: 'physical', amount: 100, white: true, hand: 'main', weaponStrike: true });
  check(!!c.aura(c.player, 'overpowerReady'), 'Rend and landed main-hand swing proc Bloodthrill');
  c.update(1.51); c.player.resource = 50; check(c.use('overpower'), 'Overpower usable from Bloodthrill');
  check(!c.aura(c.player, 'overpowerReady'), 'Overpower consumes proc');
}
{
  const c = yard({ armsAdvanced: true, [balanceOption('enrageChance')]: 100 });
  check(talentsFor('arms-2h').enrage === 5, 'current Arms preset has Enrage');
  const damage = (outcome: 'hit' | 'crit') => {
    for(const fn of c.onIncoming) fn({ attacker: c.target!, outcome, raw: 100, amount: 100, blocked: 0, absorbed: 0 });
  };
  damage('crit'); check(c.aura(c.player, 'enrage')?.damageDone === 1.25, 'critical hit always gives strong Enrage');
  c.update(1); damage('hit'); check(c.aura(c.player, 'enrage')?.damageDone === 1.25, 'weak proc does not overwrite strong early');
  c.update(8.1); damage('hit'); check(c.aura(c.player, 'enrage')?.damageDone === 1.1, 'weak proc replaces strong under 3 sec');
}
{
  const c = yard(); c.target!.health = 150000; c.player.resource = 50;
  check(c.use('execute'), 'Execute allowed at 15%'); check(c.player.resource === 0, 'landed Execute consumes extra Rage');
  c.reset(); c.target!.health = 150000; c.player.resource = 50; c.random = () => 0;
  check(c.use('execute') && c.player.resource === 40, 'avoided Execute retains extra Rage after improved base cost');
}
{
  const c = yard(); check(c.use('ragePotion') && c.player.resource === 60, 'Mighty Rage Potion grants 60');
  check(c.cooldownLeft('ragePotion').left === 120 && c.aura(c.player, 'ragePotion')?.attackPower === 120, 'potion cooldown and Strength');
}
{
  const c = yard(); let s = 32123;
  c.random = () => { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
  const casts: Record<string, number> = {};
  c.on('ability', ({ id }) => { casts[id] = (casts[id] ?? 0) + 1; });
  for (let i = 0; i < 3000; i++) {
    const id = c.casting ? null : warrior.suggest?.(c);
    if (id) c.use(id);
    c.update(0.05);
    check(c.player.resource >= 0 && c.player.resource <= 100, 'bounded Rage during 150 sec rotation');
  }
  for (const id of ['spearingStrike', 'mortalStrike', 'rend', 'slam', 'overpower']) check((casts[id] ?? 0) > 0, 'rotation casts ' + id);
  check(c.dps() > 0 && !!c.meter.rows.get('mortalStrike'), 'combat damage breakdown');
  console.log('Arms 150s rotation:', casts, 'sim DPS', Math.round(c.dps()));
}
console.log('Arms regression passed:', checks, 'checks (including 3000 Rage-bound checks).');
