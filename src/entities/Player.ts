import Phaser from 'phaser';
import { StateMachine } from '../systems/StateMachine';
import type { CharacterConfig } from '../data/CharacterData';
import { SKILLS } from '../data/SkillData';

type Dir = 'up' | 'down' | 'left' | 'right';

interface DirTapInfo {
  lastTap: number;
  isHeld: boolean;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  public stateMachine: StateMachine;
  public config: CharacterConfig;
  public hp: number;
  public mp: number;
  public maxHp: number;
  public maxMp: number;
  public exp: number = 0;
  public level: number = 1;

  public groundTop: number = 0;
  public groundBottom: number = 0;

  private skillCooldowns: Map<string, number> = new Map();

  private dirTaps: Record<Dir, DirTapInfo> = {
    up: { lastTap: 0, isHeld: false },
    down: { lastTap: 0, isHeld: false },
    left: { lastTap: 0, isHeld: false },
    right: { lastTap: 0, isHeld: false },
  };

  private doubleTapWindow: number = 300;
  private isRunning: boolean = false;

  private moveStepX: number = 4;
  private moveStepY: number = 3;
  private moveInterval: number = 16;
  private moveTimerX: number = 0;
  private moveTimerY: number = 0;

  private jumpGroundY: number = 0;
  private jumpVelY: number = 0;
  private jumpPeak: boolean = false;
  private jumpMarker: Phaser.GameObjects.Graphics | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, config: CharacterConfig) {
    super(scene, x, y, 'player');
    this.config = config;
    this.hp = config.hp;
    this.mp = config.mp;
    this.maxHp = config.hp;
    this.maxMp = config.mp;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = false;

    this.setCollideWorldBounds(true);
    this.setDepth(10);

    this.stateMachine = new StateMachine();
    this.setupStates();
    this.stateMachine.setState('idle');

    this.setupInput();
  }

  setGroundArea(top: number, bottom: number) {
    this.groundTop = top;
    this.groundBottom = bottom;
    this.jumpGroundY = bottom;
    this.setY(bottom);
  }

  setMoveConfig(stepX: number, stepY: number, interval: number) {
    this.moveStepX = stepX;
    this.moveStepY = stepY;
    this.moveInterval = interval;
  }

  private createJumpMarker() {
    this.jumpMarker = this.scene.add.graphics();
    this.jumpMarker.setDepth(1);
    this.drawJumpMarker();
  }

  private drawJumpMarker() {
    if (!this.jumpMarker) return;
    this.jumpMarker.clear();
    this.jumpMarker.lineStyle(2, 0xffffff, 0.6);
    this.jumpMarker.strokeEllipse(this.x, this.jumpGroundY, 30, 10);
    this.jumpMarker.fillStyle(0xffffff, 0.15);
    this.jumpMarker.fillEllipse(this.x, this.jumpGroundY, 30, 10);
  }

  private destroyJumpMarker() {
    if (this.jumpMarker) {
      this.jumpMarker.destroy();
      this.jumpMarker = null;
    }
  }

  private setupStates() {
    this.stateMachine.add({
      name: 'idle',
      onEnter: () => {
        this.jumpVelY = 0;
        this.setVelocityY(0);
        this.anims?.play('player_idle', true);
      },
    });

    this.stateMachine.add({
      name: 'walk',
      onEnter: () => {
        this.jumpVelY = 0;
        this.setVelocityY(0);
        this.anims?.play('player_walk', true);
      },
    });

    this.stateMachine.add({
      name: 'run',
      onEnter: () => {
        this.jumpVelY = 0;
        this.setVelocityY(0);
        this.anims?.play('player_run', true);
      },
    });

    this.stateMachine.add({
      name: 'jump',
      onEnter: () => {
        this.jumpGroundY = this.y;
        this.jumpVelY = this.config.jumpForce;
        this.jumpPeak = false;
        this.createJumpMarker();
        this.anims?.play('player_jump', true);
      },
      onUpdate: (dt: number) => {
        this.jumpVelY += 1200 * dt;
        this.setY(this.y + this.jumpVelY * dt);

        if (this.jumpVelY > 0) {
          this.jumpPeak = true;
        }

        if (this.jumpPeak && this.y >= this.jumpGroundY) {
          this.setY(this.jumpGroundY);
          this.jumpVelY = 0;
          this.destroyJumpMarker();
          this.onJumpLand();
        }

        if (this.jumpMarker) {
          this.drawJumpMarker();
        }
      },
    });

    this.stateMachine.add({
      name: 'attack',
      onEnter: () => {
        this.anims?.play('player_attack', true);
        this.on('animationcomplete', this.onAnimationComplete);
      },
    });

    this.stateMachine.add({
      name: 'skill',
      onEnter: () => {
        this.anims?.play('player_skill', true);
        this.on('animationcomplete', this.onAnimationComplete);
      },
    });

    this.stateMachine.add({
      name: 'hit',
      onEnter: () => {
        this.anims?.play('player_hit', true);
        this.scene.time.delayedCall(300, () => {
          if (this.stateMachine.currentState === 'hit') {
            this.onHitEnd();
          }
        });
      },
    });

    this.stateMachine.add({
      name: 'dead',
      onEnter: () => {
        this.jumpVelY = 0;
        this.anims?.play('player_dead', true);
        this.disableBody(true, true);
      },
    });
  }

  private onAnimationComplete() {
    this.off('animationcomplete', this.onAnimationComplete);
    const state = this.stateMachine.currentState;
    if (state === 'attack' || state === 'skill') {
      this.onActionEnd();
    }
  }

  private getActiveDirs(): Dir[] {
    const dirs: Dir[] = [];
    if (this.dirTaps.up.isHeld) dirs.push('up');
    if (this.dirTaps.down.isHeld) dirs.push('down');
    if (this.dirTaps.left.isHeld) dirs.push('left');
    if (this.dirTaps.right.isHeld) dirs.push('right');
    return dirs;
  }

  private resolveMovementState(): 'idle' | 'walk' | 'run' {
    const active = this.getActiveDirs();
    if (active.length === 0) return 'idle';
    return this.isRunning ? 'run' : 'walk';
  }

  private transitionToMovementState() {
    const target = this.resolveMovementState();
    if (this.stateMachine.canTransition(target)) {
      this.stateMachine.setState(target);
    }
  }

  private onJumpLand() {
    this.transitionToMovementState();
  }

  private onActionEnd() {
    this.transitionToMovementState();
  }

  private onHitEnd() {
    this.transitionToMovementState();
  }

  private setupInput() {
    const scene = this.scene;

    scene.input.keyboard!.on('keydown-W', () => this.handleDirDown('up'));
    scene.input.keyboard!.on('keydown-A', () => this.handleDirDown('left'));
    scene.input.keyboard!.on('keydown-S', () => this.handleDirDown('down'));
    scene.input.keyboard!.on('keydown-D', () => this.handleDirDown('right'));
    scene.input.keyboard!.on('keyup-W', () => this.handleDirUp('up'));
    scene.input.keyboard!.on('keyup-A', () => this.handleDirUp('left'));
    scene.input.keyboard!.on('keyup-S', () => this.handleDirUp('down'));
    scene.input.keyboard!.on('keyup-D', () => this.handleDirUp('right'));

    scene.input.keyboard!.on('keydown-J', () => this.handleAttack());
    scene.input.keyboard!.on('keydown-K', () => this.handleJump());
    scene.input.keyboard!.on('keydown-U', () => this.handleSkill('skill_u'));
    scene.input.keyboard!.on('keydown-I', () => this.handleSkill('skill_i'));
    scene.input.keyboard!.on('keydown-O', () => this.handleSkill('skill_o'));
  }

  private handleDirDown(dir: Dir) {
    const now = this.scene.time.now;
    const tapInfo = this.dirTaps[dir];
    const isDoubleTap = now - tapInfo.lastTap < this.doubleTapWindow;

    tapInfo.lastTap = now;
    tapInfo.isHeld = true;

    if (dir === 'left') this.setFlipX(true);
    else if (dir === 'right') this.setFlipX(false);

    if (isDoubleTap) {
      this.isRunning = true;
    }

    if (this.stateMachine.currentState === 'jump' || this.stateMachine.currentState === 'attack' || this.stateMachine.currentState === 'skill') {
      return;
    }

    this.transitionToMovementState();
  }

  private handleDirUp(dir: Dir) {
    this.dirTaps[dir].isHeld = false;

    const anyHeld = this.dirTaps.up.isHeld || this.dirTaps.down.isHeld || this.dirTaps.left.isHeld || this.dirTaps.right.isHeld;
    if (!anyHeld) {
      this.isRunning = false;
    }

    if (this.stateMachine.currentState === 'jump' || this.stateMachine.currentState === 'attack' || this.stateMachine.currentState === 'skill') {
      return;
    }

    this.transitionToMovementState();
  }

  private applyStepMovement(dt: number, running: boolean) {
    const activeDirs = this.getActiveDirs();
    if (activeDirs.length === 0) return;

    const hasH = this.dirTaps.left.isHeld || this.dirTaps.right.isHeld;
    const hasV = this.dirTaps.up.isHeld || this.dirTaps.down.isHeld;

    this.moveTimerX += dt * 1000;
    this.moveTimerY += dt * 1000;

    if (hasH && this.moveTimerX >= this.moveInterval) {
      const step = this.moveStepX * (running ? 1.5 : 1);
      const dir = this.dirTaps.left.isHeld ? 'left' : 'right';
      this.setX(this.x + (dir === 'left' ? -step : step));
      this.moveTimerX = 0;
    }

    if (hasV && this.moveTimerY >= this.moveInterval) {
      const step = this.moveStepY * (running ? 1.5 : 1);
      const dir = this.dirTaps.up.isHeld ? 'up' : 'down';
      const newY = this.y + (dir === 'up' ? -step : step);
      this.setY(Phaser.Math.Clamp(newY, this.groundTop, this.groundBottom));
      this.jumpGroundY = this.y;
      this.moveTimerY = 0;
    }

    if (!hasH) this.moveTimerX = 0;
    if (!hasV) this.moveTimerY = 0;
  }

  private applyJumpMovement(dt: number) {
    const hasH = this.dirTaps.left.isHeld || this.dirTaps.right.isHeld;
    const hasV = this.dirTaps.up.isHeld || this.dirTaps.down.isHeld;

    this.moveTimerX += dt * 1000;
    this.moveTimerY += dt * 1000;

    if (hasH && this.moveTimerX >= this.moveInterval) {
      const step = this.moveStepX;
      const dir = this.dirTaps.left.isHeld ? 'left' : 'right';
      this.setX(this.x + (dir === 'left' ? -step : step));
      this.moveTimerX = 0;
    }

    if (hasV && this.moveTimerY >= this.moveInterval) {
      const step = this.moveStepY;
      const dir = this.dirTaps.up.isHeld ? 'up' : 'down';
      const newY = this.y + (dir === 'up' ? -step : step);
      this.setY(Phaser.Math.Clamp(newY, this.groundTop, this.groundBottom));
      this.moveTimerY = 0;
    }

    if (!hasH) this.moveTimerX = 0;
    if (!hasV) this.moveTimerY = 0;
  }

  private handleAttack() {
    if (this.stateMachine.canTransition('attack')) {
      this.stateMachine.setState('attack');
    }
  }

  private handleJump() {
    if (this.stateMachine.canTransition('jump')) {
      this.stateMachine.setState('jump');
    }
  }

  private handleSkill(skillId: string) {
    const skill = SKILLS[skillId];
    if (!skill) return;

    const now = this.scene.time.now;
    const cd = this.skillCooldowns.get(skillId) ?? 0;
    if (now < cd) return;
    if (this.mp < skill.mpCost) return;
    if (!this.stateMachine.canTransition('skill')) return;

    this.mp -= skill.mpCost;
    this.skillCooldowns.set(skillId, now + skill.cd * 1000);
    this.stateMachine.setState('skill');
  }

  takeDamage(amount: number) {
    if (this.stateMachine.currentState === 'dead') return;
    this.hp = Math.max(0, this.hp - amount);
    if (this.stateMachine.canTransition('hit')) {
      this.stateMachine.setState('hit');
    }
    if (this.hp <= 0) {
      this.stateMachine.setState('dead');
    }
  }

  getAttackDepthY(): number {
    return this.jumpGroundY;
  }

  isInAttackRange(targetX: number, targetY: number, range: number): boolean {
    const attackY = this.getAttackDepthY();
    const dx = Math.abs(this.x - targetX);
    const dy = Math.abs(attackY - targetY);
    const depthTolerance = 40;
    return dx < range && dy < depthTolerance;
  }

  update(_time: number, delta: number) {
    const state = this.stateMachine.currentState;

    if (state === 'walk' || state === 'run') {
      this.applyStepMovement(delta, state === 'run');
    } else if (state === 'jump') {
      this.applyJumpMovement(delta);
    }

    this.stateMachine.update(delta / 1000);
  }
}
