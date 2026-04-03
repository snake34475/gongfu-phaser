export interface EquipmentSlot {
  weapon?: string;
  armor?: string;
  hat?: string;
  shoes?: string;
  accessory?: string;
}

export interface EquipmentData {
  id: string;
  name: string;
  slot: keyof EquipmentSlot;
  atk?: number;
  def?: number;
  hp?: number;
  mp?: number;
  speed?: number;
  spriteKey?: string;
}

export const EQUIPMENT: Record<string, EquipmentData> = {
  iron_sword: { id: 'iron_sword', name: '铁剑', slot: 'weapon', atk: 5, spriteKey: 'equip_iron_sword' },
  steel_sword: { id: 'steel_sword', name: '钢剑', slot: 'weapon', atk: 12, spriteKey: 'equip_steel_sword' },
  cloth_armor: { id: 'cloth_armor', name: '布甲', slot: 'armor', def: 3, hp: 10, spriteKey: 'equip_cloth_armor' },
  leather_armor: { id: 'leather_armor', name: '皮甲', slot: 'armor', def: 8, hp: 25, spriteKey: 'equip_leather_armor' },
  cloth_hat: { id: 'cloth_hat', name: '布帽', slot: 'hat', def: 1, spriteKey: 'equip_cloth_hat' },
  leather_boots: { id: 'leather_boots', name: '皮靴', slot: 'shoes', def: 2, speed: 10, spriteKey: 'equip_leather_boots' },
};

export class EquipmentSystem {
  private slots: EquipmentSlot = {};
  private inventory: Map<string, number> = new Map();

  addItem(itemId: string, count: number = 1) {
    const current = this.inventory.get(itemId) ?? 0;
    this.inventory.set(itemId, current + count);
  }

  equip(itemId: string): boolean {
    const equip = EQUIPMENT[itemId];
    if (!equip) return false;
    if ((this.inventory.get(itemId) ?? 0) <= 0) return false;
    this.slots[equip.slot] = itemId;
    return true;
  }

  unequip(slot: keyof EquipmentSlot): boolean {
    const itemId = this.slots[slot];
    if (!itemId) return false;
    this.addItem(itemId);
    delete this.slots[slot];
    return true;
  }

  getEquipped(slot: keyof EquipmentSlot): EquipmentData | null {
    const itemId = this.slots[slot];
    if (!itemId) return null;
    return EQUIPMENT[itemId] ?? null;
  }

  getStats(): { atk: number; def: number; hp: number; mp: number; speed: number } {
    const stats = { atk: 0, def: 0, hp: 0, mp: 0, speed: 0 };
    for (const slot of Object.values(this.slots)) {
      if (!slot) continue;
      const equip = EQUIPMENT[slot];
      if (!equip) continue;
      if (equip.atk) stats.atk += equip.atk;
      if (equip.def) stats.def += equip.def;
      if (equip.hp) stats.hp += equip.hp;
      if (equip.mp) stats.mp += equip.mp;
      if (equip.speed) stats.speed += equip.speed;
    }
    return stats;
  }

  getInventory(): Map<string, number> {
    return this.inventory;
  }

  getSlots(): EquipmentSlot {
    return { ...this.slots };
  }
}
