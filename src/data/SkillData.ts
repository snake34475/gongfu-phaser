export interface SkillConfig {
  id: string;
  name: string;
  key: string;
  damage: number;
  mpCost: number;
  cd: number;
  range: number;
  type: 'melee' | 'ranged' | 'aoe';
}

export const SKILLS: Record<string, SkillConfig> = {
  basic_attack: { id: 'basic_attack', name: '普攻', key: 'j', damage: 10, mpCost: 0, cd: 0.3, range: 60, type: 'melee' },
  skill_u: { id: 'skill_u', name: '技能1', key: 'u', damage: 25, mpCost: 15, cd: 3, range: 100, type: 'melee' },
  skill_i: { id: 'skill_i', name: '技能2', key: 'i', damage: 35, mpCost: 25, cd: 5, range: 200, type: 'ranged' },
  skill_o: { id: 'skill_o', name: '技能3', key: 'o', damage: 50, mpCost: 40, cd: 8, range: 150, type: 'aoe' },
};
