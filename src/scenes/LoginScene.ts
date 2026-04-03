import Phaser from 'phaser';

export class LoginScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LoginScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    this.add.rectangle(0, 0, width * 2, height * 2, 0x1a1a2e).setOrigin(0);

    this.add.text(width / 2, 120, '功夫派', {
      fontSize: '64px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, 200, 'GongFu Phaser', {
      fontSize: '24px',
      color: '#aaaaaa',
    }).setOrigin(0.5);

    this.createInputField(width / 2, 300, '输入账号', () => {});
    this.createInputField(width / 2, 360, '输入密码', () => {}, true);

    const loginBtn = this.add.text(width / 2, 440, '登录游戏', {
      fontSize: '28px',
      color: '#ffffff',
      backgroundColor: '#4a90d9',
      padding: { x: 40, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    loginBtn.on('pointerover', () => loginBtn.setStyle({ backgroundColor: '#5ba0e9' }));
    loginBtn.on('pointerout', () => loginBtn.setStyle({ backgroundColor: '#4a90d9' }));
    loginBtn.on('pointerdown', () => {
      this.scene.start('CharSelectScene');
    });
  }

  private createInputField(x: number, y: number, placeholder: string, onChange: (value: string) => void, _password = false) {
    const bg = this.add.rectangle(x, y, 300, 40, 0x333355).setOrigin(0.5).setInteractive();
    const text = this.add.text(x, y, placeholder, {
      fontSize: '18px',
      color: '#888888',
    }).setOrigin(0.5);

    bg.on('pointerdown', () => {
      this.input.keyboard!.once('keydown', (event: KeyboardEvent) => {
        if (event.key === 'Enter') return;
        if (event.key === 'Backspace') {
          text.text = text.text.slice(0, -1) || placeholder;
        } else if (event.key.length === 1) {
          if (text.text === placeholder) text.text = '';
          text.text += event.key;
        }
        onChange(text.text);
      });
    });
  }
}
