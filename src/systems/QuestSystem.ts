import type { QuestConfig } from '../data/QuestData';

export interface QuestProgress {
  questId: string;
  currentCount: number;
  completed: boolean;
  turnedIn: boolean;
}

export class QuestSystem {
  private activeQuests: Map<string, QuestProgress> = new Map();
  private completedQuests: Set<string> = new Set();

  acceptQuest(questId: string) {
    if (this.completedQuests.has(questId) || this.activeQuests.has(questId)) return;
    this.activeQuests.set(questId, {
      questId,
      currentCount: 0,
      completed: false,
      turnedIn: false,
    });
  }

  updateProgress(questId: string, amount: number = 1) {
    const progress = this.activeQuests.get(questId);
    if (!progress || progress.completed) return;
    progress.currentCount += amount;
  }

  checkCompletion(quest: QuestConfig): boolean {
    const progress = this.activeQuests.get(quest.id);
    if (!progress) return false;
    if (progress.currentCount >= quest.targetCount) {
      progress.completed = true;
      return true;
    }
    return false;
  }

  turnIn(questId: string): { exp: number; items?: string[] } | null {
    const progress = this.activeQuests.get(questId);
    if (!progress || !progress.completed || progress.turnedIn) return null;
    progress.turnedIn = true;
    this.completedQuests.add(questId);
    this.activeQuests.delete(questId);
    return { exp: 0, items: [] };
  }

  getActiveQuests(): QuestProgress[] {
    return Array.from(this.activeQuests.values());
  }

  isQuestCompleted(questId: string): boolean {
    return this.completedQuests.has(questId);
  }

  canAcceptQuest(questId: string): boolean {
    return !this.completedQuests.has(questId) && !this.activeQuests.has(questId);
  }
}
