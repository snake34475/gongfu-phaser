import Phaser from 'phaser';

export type MobileAction = 'attack' | 'jump' | 'skill_u' | 'skill_i' | 'skill_o';
export type MoveDir = 'up' | 'down' | 'left' | 'right';

export interface MobileInputState {
  dirHeld: Record<MoveDir, boolean>;
  consumed: Record<MobileAction, boolean>;
}

export class MobileControls {
  private scene: Phaser.Scene;
  private dirHeld: Record<MoveDir, boolean>;
  private actionFired: Record<MobileAction, boolean>;
  private joyBase: Phaser.GameObjects.Ellipse | null = null;
  private joyKnob: Phaser.GameObjects.Ellipse | null = null;
  private joyPointer: Phaser.Input.Pointer | null = null;
  private joyCenter = { x: 120, y: 600 };
  private actionBtns: { key: MobileAction; el: Phaser.GameObjects.Ellipse; text: Phaser.GameObjects.Text }[] = [];
  private depth = 10000;
  private visible = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const { width, height } = scene.cameras.main;
    this.joyCenter = { x: 120, y: height - 120 };
    this.dirHeld = { up: false, down: false, left: false, right: false };
    this.actionFired = { attack: false, jump: false, skill_u: false, skill_i: false, skill_o: false };
  }

  static isMobile(): boolean {
    if (typeof navigator === 'undefined') return false;
    return (
      ('ontouchstart' in window) ||
      (navigator.maxTouchPoints > 0) ||
      /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    );
  }

  create(): void {
    const { width, height } = this.scene.cameras.main;
    this.joyCenter = { x: 120, y: height - 120 };

    // ---- Joystick ----
    this.joyBase = this.scene.add.ellipse(this.joyCenter.x, this.joyCenter.y, 160, 160, 0x000000, 0.25);
    this.joyBase.setDepth(this.depth).setScrollFactor(0).setInteractive({ useHandCursor: false });

    this.joyKnob = this.scene.add.ellipse(this.joyCenter.x, this.joyCenter.y, 56, 56, 0xffffff, 0.35);
    this.joyKnob.setDepth(this.depth + 1).setScrollFactor(0);

    // Joystick pointer events
    this.joyBase.on('pointerdown', (p: Phaser.Input.Pointer) => { this.joyPointer = p; this.updateJoy(p); });
    this.scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p === this.joyPointer) this.updateJoy(p); });
    const clearJoy = () => { this.joyPointer = null; Object.keys(this.dirHeld).forEach(d => this.dirHeld[d as MoveDir] = false); if (this.joyKnob) { this.joyKnob.x = this.joyCenter.x; this.joyKnob.y = this.joyCenter.y; } };
    this.scene.input.on('pointerup', (p: Phaser.Input.Pointer) => { if (p === this.joyPointer) clearJoy(); });

    // ---- Buttons ----
    const btnDefs: { key: MobileAction; label: string; ox: number; oy: number; color: number }[] = [
      { key: 'jump',    label: '跳', ox: -80,  oy: -100, color: 0x4488ff },
      { key: 'attack',  label: '攻', ox: -170, oy: -55,  color: 0xff4444 },
      { key: 'skill_u', label: 'U',  ox: -80,  oy: -190, color: 0xffaa00 },
      { key: 'skill_i', label: 'I',  ox: -170, oy: -145, color: 0xaa44ff },
      { key: 'skill_o', label: 'O',  ox: -260, oy: -100, color: 0x44ffaa },
    ];

    btnDefs.forEach(b => {
      const cx = width + b.ox;
      const cy = height + b.oy;
      const el = this.scene.add.ellipse(cx, cy, 64, 64, b.color, 0.35);
      el.setDepth(this.depth).setScrollFactor(0).setInteractive({ useHandCursor: false });

      const txt = this.scene.add.text(cx, cy, b.label, { fontSize: '22px', color: '#ffffff', fontStyle: 'bold' });
      txt.setOrigin(0.5).setDepth(this.depth + 1).setScrollFactor(0);

      el.on('pointerdown', () => { this.actionFired[b.key] = true; el.setFillStyle(b.color, 0.65); });
      el.on('pointerup', () => { this.actionFired[b.key] = false; el.setFillStyle(b.color, 0.35); });
      el.on('pointerout', () => { this.actionFired[b.key] = false; el.setFillStyle(b.color, 0.35); });

      this.actionBtns.push({ key: b.key, el, text: txt });
    });

    this.visible = true;
  }

  private updateJoy(pointer: Phaser.Input.Pointer): void {
    if (!this.joyKnob) return;
    const deadzone = 15;
    const maxDist = 50;

    let dx = pointer.x - this.joyCenter.x;
    let dy = pointer.y - this.joyCenter.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > maxDist) { dx *= maxDist / dist; dy *= maxDist / dist; }
    this.joyKnob.x = this.joyCenter.x + dx;
    this.joyKnob.y = this.joyCenter.y + dy;

    this.dirHeld.right  = dx > deadzone;
    this.dirHeld.left   = dx < -deadzone;
    this.dirHeld.down   = dy > deadzone;
    this.dirHeld.up     = dy < -deadzone;
  }

  /** Get current inputs. Consumed action flags are returned and immediately reset. */
  getInput(): MobileInputState {
    const consumed = { ...this.actionFired };
    Object.keys(this.actionFired).forEach(k => { this.actionFired[k as MobileAction] = false; });
    return { dirHeld: { ...this.dirHeld }, consumed };
  }

  destroy(): void {
    this.joyBase?.destroy();
    this.joyKnob?.destroy();
    this.actionBtns.forEach(b => { b.el.destroy(); b.text.destroy(); });
    this.visible = false;
  }

  get isVisible(): boolean { return this.visible; }
}
