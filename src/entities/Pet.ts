import Phaser from 'phaser';

export class Pet extends Phaser.Physics.Arcade.Sprite {
  private target: Phaser.GameObjects.GameObject;
  private followDistance: number = 80;
  private speed: number = 150;
  public attackDamage: number = 5;

  constructor(scene: Phaser.Scene, x: number, y: number, target: Phaser.GameObjects.GameObject) {
    super(scene, x, y, 'player');
    this.target = target;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.setDepth(9);
    this.setScale(0.6);
  }

  update(_time: number, _delta: number) {
    if (!this.target || !this.target.active) return;

    const targetPos = this.getGameObjectPosition(this.target);
    if (!targetPos) return;

    const dx = targetPos.x - this.x;
    const dy = targetPos.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > this.followDistance) {
      const angle = Math.atan2(dy, dx);
      this.setVelocity(Math.cos(angle) * this.speed, Math.sin(angle) * this.speed);

      if (dx > 5) this.setFlipX(false);
      else if (dx < -5) this.setFlipX(true);

      this.anims?.play('player_walk', true);
    } else {
      this.setVelocityX(0);
      this.setVelocityY(0);
      this.anims?.play('player_idle', true);
    }
  }

  private getGameObjectPosition(obj: Phaser.GameObjects.GameObject): { x: number; y: number } | null {
    if ('x' in obj && 'y' in obj) {
      return { x: (obj as any).x as number, y: (obj as any).y as number };
    }
    return null;
  }

  setTarget(target: Phaser.GameObjects.GameObject) {
    this.target = target;
  }

  setStats(damage: number, speed: number) {
    this.attackDamage = damage;
    this.speed = speed;
  }
}
