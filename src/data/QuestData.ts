export interface QuestConfig {
  id: string;
  title: string;
  description: string;
  type: 'dialog' | 'kill' | 'collect';
  target: string;
  targetCount: number;
  rewardExp: number;
  rewardItems?: string[];
  nextQuestId?: string;
}

export const QUESTS: Record<string, QuestConfig> = {
  quest_1: {
    id: 'quest_1', title: '初出茅庐', description: '与村长对话', type: 'dialog',
    target: 'village_elder', targetCount: 1, rewardExp: 50, nextQuestId: 'quest_2',
  },
  quest_2: {
    id: 'quest_2', title: '初次战斗', description: '击败3只史莱姆', type: 'kill',
    target: 'slime', targetCount: 3, rewardExp: 100, rewardItems: ['iron_sword'], nextQuestId: 'quest_3',
  },
  quest_3: {
    id: 'quest_3', title: '收集材料', description: '收集5个草药', type: 'collect',
    target: 'herb', targetCount: 5, rewardExp: 150, rewardItems: ['cloth_armor'],
  },
};
