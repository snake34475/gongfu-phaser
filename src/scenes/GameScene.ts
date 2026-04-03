import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Pet } from '../entities/Pet';
import { CHARACTERS } from '../data/CharacterData';
import { QUESTS } from '../data/QuestData';
import { EquipmentSystem } from '../systems/EquipmentSystem';
import { QuestSystem } from '../systems/QuestSystem';
import { MobileControls } from '../systems/MobileControls';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private pet!: Pet;
  private hpBar!: Phaser.GameObjects.Rectangle;
  private mpBar!: Phaser.GameObjects.Rectangle;
  private levelText!: Phaser.GameObjects.Text;
  private questText!: Phaser.GameObjects.Text;
  private questSystem: QuestSystem = new QuestSystem();
  private equipmentSystem: EquipmentSystem = new EquipmentSystem();
  private dialogBox: Phaser.GameObjects.Container | null = null;
  private npcs: Phaser.GameObjects.Rectangle[] = [];
  private enemies: Phaser.Physics.Arcade.Sprite[] = [];
  private groundTop: number = 0;
  private groundBottom: number = 0;
  private mobileControls: MobileControls | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    this.add.rectangle(0, 0, width * 3, height * 2, 0x87ceeb).setOrigin(0);

    this.groundTop = height * 0.35;
    this.groundBottom = height - 40;

    this.add.rectangle(width / 2, (this.groundTop + this.groundBottom) / 2, width * 3, this.groundBottom - this.groundTop, 0x4a7c59).setOrigin(0.5);

    const selectedChar = this.registry.get('selectedChar') ?? 'dragon';
    const charConfig = CHARACTERS[selectedChar];

    // Mobile controls
    if (MobileControls.isMobile()) {
      this.mobileControls = new MobileControls(this);
      this.mobileControls.create();
      this.player = new Player(this, 200, this.groundBottom, charConfig, this.mobileControls);
    } else {
      this.player = new Player(this, 200, this.groundBottom, charConfig);
    }
    this.player.setGroundArea(this.groundTop, this.groundBottom);

    this.pet = new Pet(this, 150, this.groundBottom, this.player);

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setBounds(0, 0, width * 3, height);

    this.createHUD();
    this.createNPC(600, this.groundBottom - 20, '村长', 'quest_1');
    this.createNPC(1200, this.groundBottom - 50, '铁匠', null);

    this.createEnemy(900, this.groundBottom - 10);
    this.createEnemy(1400, this.groundBottom - 80);
    this.createEnemy(1800, this.groundBottom - 40);
    this.createEnemy(2200, this.groundBottom - 120);
    this.createEnemy(2600, this.groundBottom - 60);

    this.add.text(width / 2, height - 30, 'WASD四方向移动 | 双击A/D奔跑 | J:普攻 K:跳跃 U/I/O:技能 | E:交互', {
      fontSize: '14px',
      color: '#888888',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(100);

    this.input.keyboard!.on('keydown-E', () => this.handleInteract());
  }

  private createHUD() {
    this.add.rectangle(30, 30, 204, 24, 0x333333).setOrigin(0).setScrollFactor(0).setDepth(100);
    this.hpBar = this.add.rectangle(32, 32, 200, 20, 0xff4444).setOrigin(0).setScrollFactor(0).setDepth(101);

    this.add.rectangle(30, 60, 204, 24, 0x333333).setOrigin(0).setScrollFactor(0).setDepth(100);
    this.mpBar = this.add.rectangle(32, 62, 200, 20, 0x4444ff).setOrigin(0).setScrollFactor(0).setDepth(101);

    this.levelText = this.add.text(30, 95, 'Lv.1', {
      fontSize: '18px',
      color: '#ffd700',
    }).setScrollFactor(0).setDepth(100);

    this.questText = this.add.text(this.cameras.main.width - 20, 30, '', {
      fontSize: '14px',
      color: '#ffffff',
      backgroundColor: '#33333388',
      padding: { x: 10, y: 6 },
      align: 'right',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);
  }

  private createNPC(x: number, y: number, name: string, questId: string | null) {
    const npc = this.add.rectangle(x, y, 40, 60, 0xffaa00).setOrigin(0.5);
    this.physics.add.existing(npc, true);
    this.npcs.push(npc);

    this.add.text(x, y - 50, name, {
      fontSize: '16px',
      color: '#ffd700',
      backgroundColor: '#33333388',
      padding: { x: 6, y: 3 },
    }).setOrigin(0.5);

    if (questId) {
      const quest = QUESTS[questId];
      if (quest && this.questSystem.canAcceptQuest(questId)) {
        this.add.text(x, y - 70, '!', {
          fontSize: '24px',
          color: '#ff4444',
          fontStyle: 'bold',
        }).setOrigin(0.5);
      }
    }

    (npc as any).npcName = name;
    (npc as any).questId = questId;
  }

  private createEnemy(x: number, y: number) {
    const enemy = this.physics.add.sprite(x, y, 'player').setOrigin(0.5).setTint(0xff4444).setScale(0.6, 0.75);
    const enemyBody = enemy.body as Phaser.Physics.Arcade.Body;
    enemyBody.allowGravity = false;
    this.enemies.push(enemy);

    this.physics.add.overlap(this.player.getBodySprite(), enemy, (_player, _enemy) => {
      const state = this.player.stateMachine.currentState;
      if (state === 'attack' || state === 'skill') {
        if (this.player.isInAttackRange(enemy.x, enemy.y, 80)) {
          enemy.destroy();
          this.questSystem.updateProgress('quest_2');
        }
      } else {
        this.player.takeDamage(5);
      }
    });
  }

  private handleInteract() {
    if (this.dialogBox) {
      this.closeDialog();
      return;
    }

    for (const npc of this.npcs) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.x, npc.y);
      if (dist < 80) {
        const questId = (npc as any).questId;
        if (questId) {
          this.showDialog(npc, questId);
        }
        return;
      }
    }
  }

  private showDialog(_npc: Phaser.GameObjects.Rectangle, questId: string) {
    const quest = QUESTS[questId];
    if (!quest) return;

    const { width, height } = this.cameras.main;

    this.dialogBox = this.add.container(width / 2, height / 2 + 100).setDepth(200).setScrollFactor(0);

    const bg = this.add.rectangle(0, 0, 600, 150, 0x1a1a2e, 0.95).setInteractive();
    const border = this.add.rectangle(0, 0, 604, 154, 0xffd700, 0.5);

    const titleText = this.add.text(-280, -55, quest.title, {
      fontSize: '20px',
      color: '#ffd700',
      fontStyle: 'bold',
    });

    const descText = this.add.text(-280, -25, quest.description, {
      fontSize: '16px',
      color: '#ffffff',
      wordWrap: { width: 560 },
    });

    const progress = this.questSystem.getActiveQuests().find(q => q.questId === questId);
    const statusText = progress
      ? `进度: ${progress.currentCount}/${quest.targetCount}`
      : '点击接取任务';
    const status = this.add.text(-280, 15, statusText, {
      fontSize: '14px',
      color: '#aaaaaa',
    });

    const actionBtn = this.add.text(200, 40, progress && progress.completed ? '交付' : '接取', {
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#4a90d9',
      padding: { x: 20, y: 8 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    actionBtn.on('pointerdown', () => {
      if (progress && progress.completed) {
        this.questSystem.turnIn(questId);
        if (quest.rewardItems) {
          quest.rewardItems.forEach(id => this.equipmentSystem.addItem(id));
        }
        this.closeDialog();
      } else {
        this.questSystem.acceptQuest(questId);
        status.setText(`进度: 0/${quest.targetCount}`);
        actionBtn.setText('追踪中...');
        actionBtn.disableInteractive();
      }
    });

    this.dialogBox.add([bg, border, titleText, descText, status, actionBtn]);

    bg.on('pointerdown', () => this.closeDialog());
  }

  private closeDialog() {
    if (this.dialogBox) {
      this.dialogBox.destroy();
      this.dialogBox = null;
    }
  }

  update(_time: number, delta: number) {
    this.player.update(_time, delta);
    this.pet.update(_time, delta);
    this.updateHUD();
    this.updateQuestDisplay();
    this.updateDepthSorting();
  }

  private updateHUD() {
    const hpRatio = this.player.hp / this.player.maxHp;
    this.hpBar.setSize(200 * hpRatio, 20);

    const mpRatio = this.player.mp / this.player.maxMp;
    this.mpBar.setSize(200 * mpRatio, 20);

    this.levelText.setText(`Lv.${this.player.level}`);
  }

  private updateQuestDisplay() {
    const active = this.questSystem.getActiveQuests();
    if (active.length === 0) {
      this.questText.setText('');
      return;
    }

    const lines = active.map(q => {
      const quest = QUESTS[q.questId];
      if (!quest) return '';
      const status = q.completed ? '[可交付]' : '';
      return `${quest.title}: ${q.currentCount}/${quest.targetCount} ${status}`;
    }).filter(Boolean);

    this.questText.setText(lines.join('\n'));
  }

  private updateDepthSorting() {
    this.player.setDepth(this.player.y);
    this.pet.setDepth(this.pet.y - 1);

    for (const enemy of this.enemies) {
      if (enemy.active) {
        enemy.setDepth(enemy.y);
      }
    }

    for (const npc of this.npcs) {
      npc.setDepth(npc.y);
    }
  }
}
