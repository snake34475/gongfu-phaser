# 移动系统实现文档

## 一、移动模式概述

游戏采用 **步进式移动（Step-based Movement）** + **独立方向追踪**，而非传统的物理速度驱动。

### 核心设计原则

1. **每个方向独立追踪** — W/A/S/D 各自有独立的按下时间和按住状态
2. **双键速度不叠加** — WA同时按速度 = 1，不是 √2
3. **同轴双击奔跑** — 同一方向快速按两次进入奔跑
4. **跳跃中可水平移动** — 空中可以A/D移动，W/S无效
5. **落地自动恢复** — 跳跃落地后根据当前按键自动恢复移动

---

## 二、方向追踪系统

### 2.1 数据结构

```typescript
interface DirTapInfo {
  lastTap: number;   // 最后一次按下的时间戳
  isHeld: boolean;   // 当前是否按住
}

private dirTaps: Record<Dir, DirTapInfo> = {
  up:    { lastTap: 0, isHeld: false },
  down:  { lastTap: 0, isHeld: false },
  left:  { lastTap: 0, isHeld: false },
  right: { lastTap: 0, isHeld: false },
};
```

### 2.2 按键按下

```typescript
private handleDirDown(dir: Dir) {
  const now = this.scene.time.now;
  const tapInfo = this.dirTaps[dir];
  const isDoubleTap = now - tapInfo.lastTap < this.doubleTapWindow; // 300ms

  tapInfo.lastTap = now;
  tapInfo.isHeld = true;

  // 翻转朝向
  if (dir === 'left') this.setFlipX(true);
  else if (dir === 'right') this.setFlipX(false);

  // 同轴双击 → 奔跑
  if (isDoubleTap) {
    this.isRunning = true;
  }

  // 切换到对应移动状态
  this.transitionToMovementState();
}
```

### 2.3 按键松开

```typescript
private handleDirUp(dir: Dir) {
  this.dirTaps[dir].isHeld = false;

  // 没有任何键按住 → 取消奔跑
  const anyHeld = Object.values(this.dirTaps).some(d => d.isHeld);
  if (!anyHeld) {
    this.isRunning = false;
  }

  this.transitionToMovementState();
}
```

---

## 三、奔跑系统

### 3.1 触发规则

| 场景 | 操作 | 结果 |
|------|------|------|
| 静止 | 双击A | 向左奔跑 |
| 静止 | 双击W | 向上奔跑 |
| 行走中 | 再按A | 向左奔跑（同轴双击） |
| 行走中 | 按D | 向右行走（反轴，改方向） |
| 行走中 | 按W | 向左上行走（不同轴，不改状态） |
| 奔跑中 | 按S | 向左下奔跑（保持奔跑，改方向） |
| 奔跑中 | 松开所有键 | 停止，取消奔跑 |

### 3.2 核心逻辑

```
时间轴:  |---tap---|<--300ms-->|---tap---|
         ↓ 第一次按A           ↓ 第二次按A → 触发奔跑

状态:    walk ────────────────→ run
```

### 3.3 奔跑状态保持

```typescript
// 奔跑中按其他方向 → 保持奔跑
this.isRunning = true;  // 双击设置

// 松开所有键 → 取消奔跑
if (!anyHeld) {
  this.isRunning = false;
}
```

---

## 四、步进移动

### 4.1 默认配置

```typescript
private moveStepX: number = 4;      // 水平每步像素
private moveStepY: number = 3;      // 垂直每步像素
private moveInterval: number = 16;  // 每步间隔（毫秒）
private doubleTapWindow: number = 300; // 双击判定窗口（毫秒）
```

### 4.2 核心算法

```typescript
private applyStepMovement(dt: number, running: boolean) {
  const hasH = this.dirTaps.left.isHeld || this.dirTaps.right.isHeld;
  const hasV = this.dirTaps.up.isHeld || this.dirTaps.down.isHeld;

  // 水平轴独立计时
  this.moveTimerX += dt * 1000;
  if (hasH && this.moveTimerX >= this.moveInterval) {
    const step = this.moveStepX * (running ? 1.5 : 1);
    const dir = this.dirTaps.left.isHeld ? 'left' : 'right';
    this.setX(this.x + (dir === 'left' ? -step : step));
    this.moveTimerX = 0;
  }

  // 垂直轴独立计时
  this.moveTimerY += dt * 1000;
  if (hasV && this.moveTimerY >= this.moveInterval) {
    const step = this.moveStepY * (running ? 1.5 : 1);
    const dir = this.dirTaps.up.isHeld ? 'up' : 'down';
    this.setY(Phaser.Math.Clamp(newY, this.groundTop, this.groundBottom));
    this.moveTimerY = 0;
  }
}
```

### 4.3 对角线速度控制

**关键设计**：水平轴和垂直轴有**独立的计时器**，所以：

```
只按A:  每16ms水平移动4px  → 水平速度 ~250px/s
只按W:  每16ms垂直移动3px  → 垂直速度 ~187px/s
按WA:   水平每16ms移4px + 垂直每16ms移3px
        但每个轴的速度不变！不会叠加！
```

这保证了 **对角线移动的速度 = 各轴速度，不是向量合成**。

---

## 五、跳跃系统

### 5.1 跳跃中移动

```typescript
private applyJumpMovement(dt: number) {
  // 跳跃中只允许水平移动
  const hasH = this.dirTaps.left.isHeld || this.dirTaps.right.isHeld;
  if (!hasH) return;

  this.moveTimerX += dt * 1000;
  if (this.moveTimerX >= this.moveInterval) {
    const step = this.moveStepX;  // 跳跃中不加速
    const dir = this.dirTaps.left.isHeld ? 'left' : 'right';
    this.setX(this.x + (dir === 'left' ? -step : step));
    this.moveTimerX = 0;
  }
}
```

### 5.2 跳跃物理

```typescript
onUpdate: (dt: number) => {
  this.jumpVelY += 1200 * dt;  // 重力 1200 px/s²
  this.setY(this.y + this.jumpVelY * dt);

  if (this.jumpVelY > 0) {
    this.jumpPeak = true;  // 开始下落
  }

  if (this.jumpPeak && this.y >= this.jumpGroundY) {
    this.setY(this.jumpGroundY);
    this.jumpVelY = 0;
    this.destroyJumpMarker();
    this.onJumpLand();  // 落地处理
  }
}
```

### 5.3 落地恢复

```typescript
private onJumpLand() {
  this.transitionToMovementState();
}

private transitionToMovementState() {
  const target = this.resolveMovementState();
  if (this.stateMachine.canTransition(target)) {
    this.stateMachine.setState(target);
  }
}

private resolveMovementState(): 'idle' | 'walk' | 'run' {
  const active = this.getActiveDirs();
  if (active.length === 0) return 'idle';
  return this.isRunning ? 'run' : 'walk';
}
```

**落地时自动检查当前按住的键**：
- 没按键 → idle
- 有按键 → walk（或run，如果之前触发了奔跑）

### 5.4 跳跃标记

```
        玩家（空中）
           ↑
           │ 跳跃轨迹
           │
    ┌──────┴──────┐
    │   标记椭圆   │ ← jumpGroundY（起跳点Y）
    └─────────────┘
```

### 5.5 攻击深度判定

```typescript
getAttackDepthY(): number {
  return this.jumpGroundY;  // 基于起跳点，不是当前空中Y
}

isInAttackRange(targetX: number, targetY: number, range: number): boolean {
  const attackY = this.getAttackDepthY();  // 起跳点Y
  const dx = Math.abs(this.x - targetX);
  const dy = Math.abs(attackY - targetY);  // 与起跳点的深度差
  const depthTolerance = 40;
  return dx < range && dy < depthTolerance;
}
```

### 5.6 跳跃特性

| 特性 | 说明 |
|------|------|
| 起跳点记录 | 跳跃瞬间记录Y值 |
| 地面标记 | 白色椭圆标记起跳位置 |
| 手动重力 | jumpVelY += 1200 * dt，不依赖物理引擎 |
| 落地归位 | 落回起跳点Y，不会偏移 |
| 攻击判定 | 基于起跳点Y，不是空中Y |
| 空中水平移动 | 跳跃中可以按A/D水平移动 |
| 空中不能改变深度 | W/S在跳跃中无效 |
| 落地自动恢复 | 根据当前按住键自动恢复walk/run/idle |

---

## 六、状态转换表

```
idle ←→ walk ←→ run
  ↑      ↑       ↑
  │      │       │
  └── jump ──────┘
        ↓
    attack/skill/hit
```

| 当前状态 | 可转换到 | 移动 |
|----------|----------|------|
| idle | walk, run, jump, attack, skill, hit | ❌ |
| walk | idle, run, jump, attack, hit | ✅ |
| run | idle, walk, jump, attack, hit | ✅ (×1.5) |
| jump | attack, skill, hit | ✅ (仅水平) |
| attack | idle, hit | ❌ |
| skill | idle, hit | ❌ |
| hit | idle | ❌ |

---

## 七、update 循环

```typescript
update(_time: number, delta: number) {
  const state = this.stateMachine.currentState;

  if (state === 'walk' || state === 'run') {
    this.applyStepMovement(delta, state === 'run');
  } else if (state === 'jump') {
    this.applyJumpMovement(delta);
  }

  this.stateMachine.update(delta / 1000);
}
```

---

## 八、调参建议

### 8.1 速度参考

| 配置 | stepX | stepY | interval | 水平速度 | 垂直速度 |
|------|-------|-------|----------|----------|----------|
| 慢速 | 3 | 2 | 16 | ~187px/s | ~125px/s |
| 标准 | 4 | 3 | 16 | ~250px/s | ~187px/s |
| 快速 | 6 | 4 | 16 | ~375px/s | ~250px/s |

### 8.2 奔跑倍率

```typescript
const speedMul = running ? 1.5 : 1;  // 当前1.5倍
```

### 8.3 双击窗口

```typescript
private doubleTapWindow: number = 300;  // 300ms内双击触发奔跑
```

### 8.4 动态调整

```typescript
player.setMoveConfig(stepX, stepY, interval);
```

---

## 九、常见问题

### Q: 为什么跳跃后落地会卡死？
A: 旧版本落地后强制进入idle，不检查当前按键。改为 `onJumpLand()` 调用 `transitionToMovementState()`，根据当前按住的键自动恢复。

### Q: 为什么WA同时按速度不是√2？
A: 水平轴和垂直轴有独立的计时器（moveTimerX / moveTimerY），各轴按自己的节奏步进，不会向量叠加。

### Q: 行走中按W会改变状态吗？
A: 不会。行走中按W只是增加一个垂直方向输入，仍然保持walk状态。只有**同轴双击**才会触发run。

### Q: 奔跑中按反方向会怎样？
A: 会改方向但保持奔跑。例如向左奔跑时按D，会改为向右奔跑。

### Q: 跳跃中能放技能吗？
A: 可以。jump → skill 是合法的转换。

### Q: 帧率波动会影响移动速度吗？
A: 不会。步进式基于累积时间（`moveTimer += dt * 1000`），帧率低时一步跨更多步，总速度不变。
