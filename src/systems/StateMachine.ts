export type StateName = 'idle' | 'walk' | 'run' | 'jump' | 'attack' | 'skill' | 'hit' | 'dead';

export interface State {
  name: StateName;
  onEnter?: () => void;
  onUpdate?: (dt: number) => void;
  onExit?: () => void;
}

export class StateMachine {
  private states: Map<StateName, State> = new Map();
  private current: State | null = null;

  add(state: State) {
    this.states.set(state.name, state);
  }

  setState(name: StateName) {
    const state = this.states.get(name);
    if (!state || state === this.current) return;
    this.current?.onExit?.();
    this.current = state;
    this.current.onEnter?.();
  }

  update(dt: number) {
    this.current?.onUpdate?.(dt);
  }

  get currentState(): StateName | null {
    return this.current?.name ?? null;
  }

  canTransition(to: StateName): boolean {
    const transitions: Record<StateName, StateName[]> = {
      idle: ['walk', 'run', 'jump', 'attack', 'skill', 'hit', 'dead'],
      walk: ['idle', 'run', 'jump', 'attack', 'hit', 'dead'],
      run: ['idle', 'walk', 'jump', 'attack', 'hit', 'dead'],
      jump: ['idle', 'walk', 'run', 'attack', 'skill', 'hit', 'dead'],
      attack: ['idle', 'hit', 'dead'],
      skill: ['idle', 'hit', 'dead'],
      hit: ['idle', 'dead'],
      dead: [],
    };
    return transitions[this.current?.name ?? 'idle']?.includes(to) ?? false;
  }
}
