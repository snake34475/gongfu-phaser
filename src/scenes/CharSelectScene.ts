import Phaser from 'phaser';
import { CHARACTERS } from '../data/CharacterData';

export class CharSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CharSelectScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    this.add.rectangle(0, 0, width * 2, height * 2, 0x16213e).setOrigin(0);

    this.add.text(width / 2, 60, '选择角色', {
      fontSize: '42px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const chars = Object.values(CHARACTERS);
    const spacing = 240;
    const startX = width / 2 - ((chars.length - 1) * spacing) / 2;

    chars.forEach((char, i) => {
      const x = startX + i * spacing;
      const y = 280;

      const card = this.add.rectangle(x, y, 180, 320, 0x2a2a4a, 0.8).setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      const border = this.add.rectangle(x, y, 184, 324, char.color, 0.3).setOrigin(0.5);

      this.add.text(x, y - 120, char.name, {
        fontSize: '32px',
        color: '#ffffff',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      this.add.rectangle(x, y - 30, 64, 64, char.color).setOrigin(0.5);

      const stats = [
        `HP: ${char.hp}`,
        `MP: ${char.mp}`,
        `ATK: ${char.atk}`,
        `DEF: ${char.def}`,
        `SPD: ${char.speed}`,
      ];

      stats.forEach((stat, j) => {
        this.add.text(x, y + 60 + j * 24, stat, {
          fontSize: '16px',
          color: '#cccccc',
        }).setOrigin(0.5);
      });

      card.on('pointerover', () => {
        card.setFillStyle(0x3a3a6a, 0.9);
        border.setFillStyle(char.color, 0.8);
      });
      card.on('pointerout', () => {
        card.setFillStyle(0x2a2a4a, 0.8);
        border.setFillStyle(char.color, 0.3);
      });
      card.on('pointerdown', () => {
        this.registry.set('selectedChar', char.id);
        this.scene.start('GameScene');
      });
    });

    this.add.text(width / 2, height - 40, '点击角色卡片进入游戏', {
      fontSize: '16px',
      color: '#888888',
    }).setOrigin(0.5);
  }
}
