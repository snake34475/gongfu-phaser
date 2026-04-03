import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    const { width, height } = this.cameras.main;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 15, 320, 30);

    const loadingText = this.add.text(width / 2, height / 2 - 40, '加载中...', {
      fontSize: '24px',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0x4a90d9, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 10, 300 * value, 20);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    this.load.image('player', 'assets/images/player.png');
    this.load.spritesheet('player_sheet', 'assets/images/player_sheet.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.image('dragon_part_1', 'assets/images/dragon_parts/1.png');
    this.load.image('dragon_part_3', 'assets/images/dragon_parts/3.png');
    this.load.image('dragon_part_5', 'assets/images/dragon_parts/5.png');
    this.load.image('dragon_part_7', 'assets/images/dragon_parts/7.png');
    this.load.image('dragon_part_9', 'assets/images/dragon_parts/9.png');
    this.load.image('dragon_part_11', 'assets/images/dragon_parts/11.png');
    this.load.image('dragon_part_13', 'assets/images/dragon_parts/13.png');
    this.load.image('dragon_part_15', 'assets/images/dragon_parts/15.png');
    this.load.image('dragon_part_17', 'assets/images/dragon_parts/17.png');
    this.load.image('dragon_part_20', 'assets/images/dragon_parts/20.png');
    this.load.image('dragon_part_22', 'assets/images/dragon_parts/22.png');
    this.load.image('dragon_part_24', 'assets/images/dragon_parts/24.png');
    this.load.image('dragon_part_26', 'assets/images/dragon_parts/26.png');
    this.load.image('dragon_part_28', 'assets/images/dragon_parts/28.png');
    this.load.image('npc', 'assets/images/npc.png');
    this.load.image('tileset', 'assets/images/tileset.png');
  }

  create() {
    this.createAnimations();
    this.scene.start('LoginScene');
  }

  private createAnimations() {
    const sheetKey = 'player_sheet';
    const texture = this.textures.get(sheetKey);
    const source = texture.getSourceImage();
    const cols = Math.floor(source.width / 64);
    const rows = Math.floor(source.height / 64);
    const totalFrames = cols * rows;

    const safeFrames = (start: number, end: number) => {
      const clampedEnd = Math.min(end, totalFrames - 1);
      if (start > clampedEnd) {
        return this.anims.generateFrameNumbers(sheetKey, { start: 0, end: 0 });
      }
      return this.anims.generateFrameNumbers(sheetKey, { start, end: clampedEnd });
    };

    this.anims.create({
      key: 'player_idle',
      frames: safeFrames(0, 3),
      frameRate: 8,
      repeat: -1,
    });

    this.anims.create({
      key: 'player_walk',
      frames: safeFrames(4, 11),
      frameRate: 12,
      repeat: -1,
    });

    this.anims.create({
      key: 'player_run',
      frames: safeFrames(12, 19),
      frameRate: 16,
      repeat: -1,
    });

    this.anims.create({
      key: 'player_jump',
      frames: this.anims.generateFrameNumbers(sheetKey, { start: 0, end: 0 }),
      frameRate: 1,
    });

    this.anims.create({
      key: 'player_attack',
      frames: safeFrames(21, 25),
      frameRate: 15,
      repeat: 0,
    });

    this.anims.create({
      key: 'player_skill',
      frames: safeFrames(26, 32),
      frameRate: 15,
      repeat: 0,
    });

    this.anims.create({
      key: 'player_hit',
      frames: safeFrames(33, 35),
      frameRate: 10,
      repeat: 0,
    });

    this.anims.create({
      key: 'player_dead',
      frames: safeFrames(36, 40),
      frameRate: 8,
      repeat: 0,
    });
  }
}
