// Arms practice tuning values. Defaults come from the Dec 15/16 hotfix and upstream research.
import type { Combat } from '../../engine/combat';
import { DATA as D } from './data';
export const WARRIOR_PATCH_DATE = '16 Dec 2026 (EU), checked 22 Dec 2026';
export const BALANCE_FIELDS = {
  spearingCost: { label: 'Spearing Strike cost', value: D.spearingStrike.cost, max: 100, step: 1 },
  spearingRage: { label: 'Spearing Strike Rage generation', value: D.spearingStrike.rage, max: 100, step: 1 },
  spearingCooldown: { label: 'Spearing Strike cooldown (s)', value: D.spearingStrike.cooldown, max: 300, step: 0.5 },
  spearingCoefficient: { label: 'Spearing Strike weapon coefficient', value: D.spearingStrike.percent, max: 10, step: 0.05 },
  mortalCost: { label: 'Mortal Strike Rage cost', value: D.mortalStrike.cost, max: 100, step: 1 },
  mortalCooldown: { label: 'Mortal Strike cooldown (s)', value: D.mortalStrike.cooldown, max: 300, step: 0.5 },
  mortalCoefficient: { label: 'Mortal Strike weapon coefficient', value: D.mortalStrike.percent, max: 10, step: 0.05 },
  mortalBonus: { label: 'Mortal Strike flat damage', value: D.mortalStrike.bonus, max: 5000, step: 1 },
  slamCost: { label: 'Slam Rage cost', value: D.slam.cost, max: 100, step: 1 },
  slamCooldown: { label: 'Slam base cooldown (s, before talents)', value: D.slam.cooldown, max: 300, step: 0.5 },
  slamBonus: { label: 'Slam flat damage', value: D.slam.bonus, max: 5000, step: 1 },
  overpowerCost: { label: 'Overpower Rage cost', value: D.overpower.cost, max: 100, step: 1 },
  overpowerCooldown: { label: 'Overpower cooldown (s)', value: D.overpower.cooldown, max: 300, step: 0.5 },
  overpowerBonus: { label: 'Overpower flat damage', value: D.overpower.bonus, max: 5000, step: 1 },
  rendCost: { label: 'Rend Rage cost', value: D.rend.cost, max: 100, step: 1 },
  rendAP: { label: 'Rend AP per tick (provisional)', value: D.rend.apRatio, max: 2, step: 0.005 },
  heroicCost: { label: 'Heroic Strike base cost (before talents)', value: D.heroicStrike.cost, max: 100, step: 1 },
  cleaveCost: { label: 'Cleave base cost (before talents)', value: D.cleave.cost, max: 100, step: 1 },
  executeCost: { label: 'Execute base cost (before talents)', value: D.execute.cost, max: 100, step: 1 },
  executePerRage: { label: 'Execute damage per extra Rage', value: D.execute.perRage, max: 100, step: 1 },
  twoHandRage: { label: 'Two-handed swing Rage per weapon second', value: D.rage.twoHandPerSpeed, max: 50, step: 0.05 },
  bloodrageNow: { label: 'Bloodrage instant base Rage', value: D.bloodrage.now, max: 100, step: 1 },
  bloodrageCooldown: { label: 'Bloodrage cooldown (s)', value: D.bloodrage.cooldown, max: 300, step: 1 },
  bloodthrillChance: { label: 'Bloodthrill chance per rank (%)', value: D.bloodthrill.chance, max: 50, step: 1 },
  bloodthrillDuration: { label: 'Bloodthrill opportunity (s)', value: D.bloodthrill.window, max: 30, step: 0.5 },
  enrageChance: { label: 'Enrage normal-hit chance (%)', value: D.enrage.chance, max: 100, step: 1 },
  enrageDuration: { label: 'Enrage duration (s)', value: D.enrage.duration, max: 60, step: 0.5 },
};
export type BalanceKey = keyof typeof BALANCE_FIELDS;
export const balanceOption = (key: BalanceKey) => 'armsBalance:' + key;
export function balanceValue(c: Combat, key: BalanceKey): number {
  const info = BALANCE_FIELDS[key];
  const n = c.options[balanceOption(key)];
  return c.options.armsAdvanced === true && typeof n === 'number' && Number.isFinite(n)
    ? Math.max(0, Math.min(info.max, n)) : info.value;
}
