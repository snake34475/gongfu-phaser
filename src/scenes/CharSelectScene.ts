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
      const isUnlocked = char.id === 'dragon';

      const card = this.add.rectangle(x, y, 180, 320, isUnlocked ? 0x2a2a4a : 0x1a1a2a, 0.8).setOrigin(0.5)
        .setInteractive({ useHandCursor: isUnlocked });

      const border = this.add.rectangle(x, y, 184, 324, char.color, isUnlocked ? 0.3 : 0.1).setOrigin(0.5);

      this.add.text(x, y - 120, char.name, {
        fontSize: '32px',
        color: isUnlocked ? '#ffffff' : '#666666',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const preview = this.add.rectangle(x, y - 30, 64, 64, char.color).setOrigin(0.5);
      preview.setAlpha(isUnlocked ? 1 : 0.3);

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
          color: isUnlocked ? '#cccccc' : '#444444',
        }).setOrigin(0.5);
      });

      if (!isUnlocked) {
        this.add.text(x, y + 140, '未解锁', {
          fontSize: '18px',
          color: '#888888',
          backgroundColor: '#33333388',
          padding: { x: 8, y: 4 },
        }).setOrigin(0.5);
      }

      if (isUnlocked) {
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
      }
    });

    this.add.text(width / 2, height - 40, '当前仅开放龙人角色', {
      fontSize: '16px',
      color: '#888888',
    }).setOrigin(0.5);
  }
}
