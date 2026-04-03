# 假3D实现文档 — DNF风格地面深度系统

## 一、什么是假3D

假3D（2.5D）是指：**使用2D精灵和2D渲染，但通过Y轴模拟深度（Z轴）**，营造出三维空间感的游戏表现方式。

DNF（地下城与勇士）是假3D的经典代表：
- 角色可以在地面上**上下左右**四方向移动
- "上" = 远离镜头（屏幕Y值减小）
- "下" = 靠近镜头（屏幕Y值增大）
- 跳跃时角色垂直弹起，但**空中不能改变深度位置**
- 攻击有**深度判定**——只有同一深度范围内的目标才能被打到

```
        屏幕 ↑ Y减小（远离镜头/远处）
             │
      [敌人B]│  ← 远处，打不到
             │
  [玩家]─────┼────[敌人A]  ← 同一深度，可以打到
             │
        [敌人C]│  ← 近处，打不到
             │
        屏幕 ↓ Y增大（靠近镜头/近处）
```

---

## 二、核心设计原理

### 2.1 坐标系映射

```
游戏世界坐标系：
  X轴 → 屏幕水平方向（左右）
  Y轴 → 屏幕垂直方向 + 深度（上下 = 远近）
  Z轴 → 不存在，用Y轴代替

深度 = Y值
  Y越小 → 越远（屏幕上方）
  Y越大 → 越近（屏幕下方）
```

### 2.2 地面区域

传统2D平台游戏：
```
地面是一条线：y = height - 40
角色只能在这条线上左右移动
```

假3D地面：
```
地面是一个矩形区域：
  groundTop    = height * 0.35   (最远处/屏幕上方)
  groundBottom = height - 40     (最近处/屏幕下方)

角色可以在这个区域内自由移动
```

### 2.3 深度排序（Y-Sorting）

为了让近处的物体遮挡远处的物体，需要根据Y值动态设置渲染深度：

```typescript
// 每帧更新所有实体的depth
player.setDepth(player.y);
enemy.setDepth(enemy.y);
npc.setDepth(npc.y);
```

Y值越大（越靠近屏幕下方）的物体，depth越大，渲染时覆盖在上方。

---

## 三、具体实现

### 3.1 Player.ts 关键改动

#### 地面区域管理
```typescript
public groundY: number = 0;      // 当前地面Y（跳跃后落回的位置）
public groundTop: number = 0;    // 地面区域上边界（最远处）
public groundBottom: number = 0; // 地面区域下边界（最近处）

setGroundArea(top: number, bottom: number) {
  this.groundTop = top;
  this.groundBottom = bottom;
  this.groundY = bottom;
  this.setY(bottom);
}
```

#### 四方向输入
```typescript
private moveDirX: 'left' | 'right' | null = null;  // 水平方向
private moveDirY: 'up' | 'down' | null = null;      // 深度方向

// W键 → 向上（远离镜头）
scene.input.keyboard!.on('keydown-W', () => this.handleVerticalPress('up'));
// S键 → 向下（靠近镜头）
scene.input.keyboard!.on('keydown-S', () => this.handleVerticalPress('down'));
```

#### 四方向移动
```typescript
private applyMovement(running: boolean) {
  const speed = running ? this.config.speed * 1.5 : this.config.speed;

  // 水平移动：使用物理速度
  if (this.moveDirX) {
    this.setVelocityX(this.moveDirX === 'left' ? -speed : speed);
  } else {
    this.setVelocityX(0);
  }

  // 深度移动：直接设置Y值（不受物理影响）
  if (this.moveDirY) {
    const newY = this.y + (this.moveDirY === 'up' ? -speed * 0.6 : speed * 0.6);
    this.setY(Phaser.Math.Clamp(newY, this.groundTop, this.groundBottom));
  }
}
```

#### 跳跃锁定深度
```typescript
// 跳跃状态
name: 'jump',
onEnter: () => {
  this.jumpPeak = false;
  this.setVelocityY(this.config.jumpForce);  // 垂直弹起
  this.anims?.play('player_jump', true);
},
onUpdate: () => {
  const body = this.body as Phaser.Physics.Arcade.Body;

  // 检测是否到达最高点并开始下落
  if (body.velocity.y > 0) {
    this.jumpPeak = true;
  }

  // 落地后回到地面Y
  if (this.jumpPeak && this.y >= this.groundY) {
    this.setY(this.groundY);
    this.setVelocityY(0);
    this.stateMachine.setState('idle');
  }

  // 空中可以水平移动，但不能改变深度
  if (this.moveDirX) {
    this.setVelocityX(this.moveDirX === 'left' ? -speed : speed);
  }
}
```

#### 深度攻击判定
```typescript
isInAttackRange(targetX: number, targetY: number, range: number): boolean {
  const dx = Math.abs(this.x - targetX);  // 水平距离
  const dy = Math.abs(this.y - targetY);  // 深度差
  const depthTolerance = 40;              // 深度容差（±40px）
  return dx < range && dy < depthTolerance;
}
```

### 3.2 GameScene.ts 关键改动

#### 地面从线变面
```typescript
// 旧：一条线
const ground = this.add.rectangle(width / 2, height - 40, width * 3, 80, 0x4a7c59);

// 新：一个面
this.groundTop = height * 0.35;
this.groundBottom = height - 40;
const ground = this.add.rectangle(
  width / 2,
  (this.groundTop + this.groundBottom) / 2,
  width * 3,
  this.groundBottom - this.groundTop,
  0x4a7c59
);
```

#### 敌人分布在不同深度
```typescript
this.createEnemy(900,  this.groundBottom - 10);   // 近处
this.createEnemy(1400, this.groundBottom - 80);   // 远处
this.createEnemy(1800, this.groundBottom - 40);   // 中间
this.createEnemy(2200, this.groundBottom - 120);  // 最远
this.createEnemy(2600, this.groundBottom - 60);   // 中远
```

#### 深度排序
```typescript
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
```

#### 攻击时深度判定
```typescript
this.physics.add.overlap(this.player, enemy, (_player, _enemy) => {
  if (this.player.stateMachine.currentState === 'attack' ||
      this.player.stateMachine.currentState === 'skill') {
    // 不仅检测重叠，还要检测深度差
    if (this.player.isInAttackRange(enemy.x, enemy.y, 80)) {
      enemy.destroy();
      this.questSystem.updateProgress('quest_2');
    }
  }
});
```

### 3.3 Pet.ts 四方向跟随

```typescript
update(_time: number, _delta: number) {
  const dx = targetPos.x - this.x;
  const dy = targetPos.y - this.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > this.followDistance) {
    const angle = Math.atan2(dy, dx);
    // 四方向跟随（X和Y同时移动）
    this.setVelocity(Math.cos(angle) * this.speed, Math.sin(angle) * this.speed);
  } else {
    this.setVelocityX(0);
    this.setVelocityY(0);
  }
}
```

---

## 四、关键设计决策

### 4.1 为什么深度移动不用物理速度？

```typescript
// 深度移动：直接设置Y
this.setY(newY);

// 而不是：
this.setVelocityY(speed);
```

原因：
1. **避免与重力冲突** — 如果使用 `setVelocityY`，会和跳跃的重力系统冲突
2. **精确控制** — `setY` 可以精确限制在地面区域内（`groundTop ~ groundBottom`）
3. **物理分离** — 水平移动用物理引擎（碰撞/反弹），深度移动是纯位置设置

### 4.2 深度容差为什么是 ±40px？

- **太小（±10px）**：太严格，玩家很难打到同一深度的目标，手感差
- **太大（±80px）**：太宽松，失去了"错位"的玩法意义
- **±40px**：适中，允许轻微错位但需要玩家注意深度对齐

### 4.3 跳跃为什么锁定深度？

这是DNF的核心手感：
- 跳跃是为了**躲避攻击**或**跨越障碍**
- 如果空中能改变深度，就失去了"错位"的策略性
- 落地后自动回到起跳时的深度，保持操作连贯性

---

## 五、视觉效果模拟

### 5.1 深度透视（可选增强）

```typescript
// 远处的物体缩小
const depthScale = Phaser.Math.Clamp(
  0.6 + (this.y - this.groundTop) / (this.groundBottom - this.groundTop) * 0.4,
  0.6, 1.0
);
this.setScale(depthScale);
```

### 5.2 深度阴影（可选增强）

```typescript
// 近处的物体阴影更大
const shadowSize = Phaser.Math.Clamp(
  (this.y - this.groundTop) / (this.groundBottom - this.groundTop) * 20,
  5, 20
);
```

### 5.3 地面网格线（可选增强）

在地图上绘制透视网格线，增强深度感：
```typescript
// 水平线（等间距）
for (let y = groundTop; y <= groundBottom; y += 40) {
  this.add.line(0, y, 0, 0, worldWidth, 0, 0x000000, 0.1);
}
// 垂直线（透视收敛）
for (let x = 0; x <= worldWidth; x += 80) {
  this.add.line(x, groundTop, x, groundTop, x, groundBottom, 0x000000, 0.1);
}
```

---

## 六、后续优化方向

| 优化项 | 说明 | 优先级 |
|--------|------|--------|
| Tiled地图 | 使用Tiled制作带深度的地图，多层背景 | 高 |
| 深度阴影 | 角色脚下根据深度显示不同大小的阴影 | 中 |
| 透视缩放 | 远处的角色/敌人自动缩小 | 中 |
| 敌人AI | 敌人也会在不同深度间移动 | 高 |
| 技能深度效果 | AOE技能可以覆盖多个深度层 | 中 |
| 多层背景视差 | 远景/中景/近景不同速度滚动 | 高 |
| 跳跃阴影 | 跳跃时地面显示分离的阴影 | 低 |

---

## 七、常见问题

### Q: 为什么不直接用3D引擎？
A: 假3D保留了2D的美术风格（像素/手绘精灵），同时提供了深度玩法。3D引擎需要完全不同的美术管线。

### Q: 如何处理角色和敌人的碰撞？
A: 碰撞检测仍然使用Phaser Arcade Physics的重叠检测，但攻击判定额外加上深度差检测。

### Q: 跳跃时能攻击吗？
A: 可以。跳跃状态允许转换到attack/skill状态，攻击判定仍然检查深度差。

### Q: 如何实现"跳劈"（跳跃+攻击）？
A: 在跳跃状态的 `onUpdate` 中检测攻击输入，如果触发了攻击，可以额外增加伤害或范围。
