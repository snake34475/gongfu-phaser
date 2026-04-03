export interface CharacterConfig {
  id: string;
  name: string;
  hp: number;
  mp: number;
  atk: number;
  def: number;
  speed: number;
  jumpForce: number;
  color: number;
}

export const CHARACTERS: Record<string, CharacterConfig> = {
  dragon: {
    id: 'dragon', name: '龙', hp: 120, mp: 80, atk: 15, def: 12, speed: 200, jumpForce: -600, color: 0xff4444,
  },
  monkey: {
    id: 'monkey', name: '猴', hp: 90, mp: 100, atk: 12, def: 8, speed: 260, jumpForce: -650, color: 0xffaa00,
  },
  rabbit: {
    id: 'rabbit', name: '兔', hp: 80, mp: 120, atk: 10, def: 6, speed: 280, jumpForce: -700, color: 0xff88cc,
  },
  panda: {
    id: 'panda', name: '熊猫', hp: 150, mp: 60, atk: 18, def: 15, speed: 160, jumpForce: -550, color: 0x888888,
  },
};
