# 代码参考手册 — GongFu Phaser

> 逐文件逐关键代码行梳理，供后续开发时快速查找。

---

## 一、入口 `src/main.ts`

```ts
Phaser.AUTO, 1280×720, #1a1a2e
Scale.FIT + CENTER_BOTH
Physics: Arcade, gravity {x:0, y:1200}
Scene 顺序: BootScene → LoginScene → CharSelectScene → GameScene
```

---

## 二、数据层 `src/data/`

### 2.1 `CharacterData.ts`

| 角色 | HP | MP | ATK | DEF | SPD | 跳跃力 | 颜色 |
|------|----|----|-----|-----|-----|--------|------|
| 龙 (dragon) | 120 | 80 | 15 | 12 | 200 | -600 | 0xff4444 |
| 猴 (monkey) | 90 | 100 | 12 | 8 | 260 | -650 | 0xffaa00 |
| 兔 (rabbit) | 80 | 120 | 10 | 6 | 280 | -700 | 0xff88cc |
| 熊猫 (panda) | 150 | 60 | 18 | 15 | 160 | -550 | 0x888888 |

- `CHARACTERS: Record<string, CharacterConfig>` — 以 `id` 为 key
- 当前只有 dragon 在 CharSelectScene 中解锁（`isUnlocked` 硬编码）

### 2.2 `SkillData.ts`

| 技能 | key | 伤害 | 蓝耗 | CD(s) | 范围 | 类型 |
|------|-----|------|------|-------|------|------|
| basic_attack | J | 10 | 0 | 0.3 | 60 | melee |
| skill_u | U | 25 | 15 | 3 | 100 | melee |
| skill_i | I | 35 | 25 | 5 | 200 | ranged |
| skill_o | O | 50 | 40 | 8 | 150 | aoe |

### 2.3 `QuestData.ts`

| 任务 | 类型 | 目标 | 目标数 | 经验 | 奖励 | 下一任务 |
|------|------|------|--------|------|------|----------|
| quest_1 初出茅庐 | dialog | village_elder | 1 | 50 | 无 | quest_2 |
| quest_2 初次战斗 | kill | slime | 3 | 100 | iron_sword | quest_3 |
| quest_3 收集材料 | collect | herb | 5 | 150 | cloth_armor | 无 |

### 2.4 `index.ts` — 空 barrel file，仅 `export *`

### 2.5 `EquipmentData.ts`

| ID | 名称 | 槽位 | 属性 |
|----|------|------|------|
| iron_sword | 铁剑 | weapon | ATK+5 |
| steel_sword | 钢剑 | weapon | ATK+12 |
| cloth_armor | 布甲 | armor | DEF+3, HP+10 |
| leather_armor | 皮甲 | armor | DEF+8, HP+25 |
| cloth_hat | 布帽 | hat | DEF+1 |
| leather_boots | 皮靴 | shoes | DEF+2, SPD+10 |

槽位类型：`weapon | armor | hat | shoes | accessory`

---

## 三、场景 `src/scenes/`

### 3.1 `BootScene.ts`

**preload() 加载列表：**
- 图片：player, npc, tileset, player_sheet (64×64 帧)
- 龙人部件（13 个）：dragon_part_1/3/5/7/9/11/13/15/17/20/22/24/26/28

**createAnimations() 动画注册（从 player_sheet）：**

| 动画 key | 帧范围 | 帧率 | 循环 |
|-----------|--------|------|------|
| player_idle | 0-3 | 8 | 循环 |
| player_walk | 4-11 | 12 | 循环 |
| player_run | 12-19 | 16 | 循环 |
| player_jump | 0-0 | 1 | - |
| player_attack | 21-25 | 15 | 一次 |
| player_skill | 26-32 | 15 | 一次 |
| player_hit | 33-35 | 10 | 一次 |
| player_dead | 36-40 | 8 | 一次 |

- `safeFrames(start, end)` 函数保证帧范围不超过纹理实际帧数，防止溢出
- 完成后自动跳转到 `LoginScene`

### 3.2 `LoginScene.ts`

- 标题 "功夫派" (64px, #ffd700) + 副标题 "GongFu Phaser" (24px, #aaaaaa)
- 两个输入框（账号/密码），点击时监听 `keydown` 事件
- 登录按钮点击后直接跳转到 `CharSelectScene`（无后端认证）

### 3.3 `CharSelectScene.ts`

- 四张角色卡片横向排列，间距 240px
- 仅 dragon 的 `isUnlocked = true`，其他三个显示"未解锁"
- 点击 dragon 卡片 → `registry.set('selectedChar', 'dragon')` → 进入 `GameScene`

### 3.4 `GameScene.ts`（核心场景）

**世界：**
- 背景：天空色矩形 (0x87ceeb, 宽3×屏幕)
- 地面：绿色矩形，groundTop = height×0.35, groundBottom = height-40

**实体创建：**
- Player at (200, groundBottom)
- Pet at (150, groundBottom) — 跟随玩家
- Camera: 跟随玩家，缓动 0.08/0.08，世界宽度 3×屏幕
- NPC: 村长 (600, groundBottom-20, quest_1), 铁匠 (1200, groundBottom-50, 无任务)
- 敌人: 5 个，分布在不同深度 (900~2600 的 X, 不同 Y)

**HUD：**
- HP/MP 条 (左上角, 200px 宽)
- 等级文字 (左上角, "Lv.1")
- 任务进度 (右上角)
- 操作提示 (底部, 固定 ScrollFactor=0)

**NPC 交互：**
- 头顶显示 `!` 标识（当 `questSystem.canAcceptQuest` 为 true 时）
- 按 E 键触发 `handleInteract()`，查找 80px 范围内的 NPC
- 弹出对话框容器（600×150 的半透明框），显示任务标题/描述/进度/按钮
- 按钮行为：接取 → 追踪中... → 交付（含物品奖励）

**战斗：**
- `physics.add.overlap(player_body_sprite, enemy)` 触发碰撞
- 攻击态：深度范围内（±40px）且 80px 距离内 → 消灭敌人 + 更新任务进度
- 非攻击态：玩家扣 5 点 HP

**update 循环：**
1. player.update(time, delta)
2. pet.update(time, delta)
3. HUD 同步 (HP/MP/Level)
4. 任务显示刷新
5. 深度排序 (Y-sorting)

---

## 四、实体 `src/entities/`

### 4.1 `Player.ts`

**继承关系：** `Player extends Phaser.GameObjects.Container`

**核心属性：**
- `stateMachine: StateMachine` — 8 种状态
- `hp/mp/maxHp/maxMp/exp/level` — 角色属性 (level=1, exp 从不用，无升级逻辑)
- `groundTop/groundBottom` — 地面区域边界
- `config: CharacterConfig` — 角色配置

**龙人拼合系统 (DragonParts)：**
- 13 个 sprite 拼合组成龙人角色
- 坐标以 (28.35, 0) 为基准偏移
- `setPartsAlpha()` 可整体调整透明度（死亡时 0.5）

**移动系统 — 步进式 (Stepping)：**
- `moveStepX = 4px, moveStepY = 3px, moveInterval = 16ms`
- 每 16ms 沿水平/垂直方向各步进一次
- 奔跑时 ×1.5 速度
- 水平/垂直方向分别计时，解耦

**双击奔跑：**
- `doubleTapWindow = 300ms`
- 同一方向两次 keydown 间隔 <300ms → 进入奔跑状态
- 任一方向释放后且无其他方向按住 → 退出奔跑

**跳跃系统：**
- 跳跃时 Y 轴模拟重力：`jumpVelY += 1200 * dt`
- 初始速度 = `config.jumpForce`（-550 ~ -700）
- `jumpPeak` 标记：当 velocity > 0 时（开始下落）设为 true
- 落地条件：`jumpPeak && y >= jumpGroundY` → 回到起跳 Y
- `jumpMarker`: 起跳时在地面画白色椭圆标记
- 跳跃期间仍可步进式水平/垂直移动（空中移动）

**输入映射：**
| 按键 | 功能 |
|------|------|
| W | up 方向按住 |
| A | left 方向按住 |
| S | down 方向按住 |
| D | right 方向按住 |
| J | 普攻 |
| K | 跳跃 |
| U | skill_u |
| I | skill_i |
| O | skill_o |

**技能冷却：**
- `Map<string, number>` — key: skillId, value: 下次可用时间戳
- 检查：`now < cd` → 跳过

**攻击范围判定 `isInAttackRange(targetX, targetY, range)`:**
- 使用 `jumpGroundY`（起跳/当前地面 Y）作为攻击深度
- `dx = |player.x - targetX|`, `dy = |groundY - target.y|`
- 命中条件：`dx < range && dy < 40`

**状态与动画映射（setupInput → stateMachine）：**
- 输入触发状态转换
- 动画播放依赖 `Player.bodySprite`（不可见的物理体 sprite），但实际代码中没有显式调用 `anims.play()`
- ⚠️ **代码中动画未被手动触发** — 动画的播放依赖于 bodySprite 的 anim，但 Player 构造函数中 bodySprite 可见性为 false，且没有在状态变化中手动播放动画

### 4.2 `Pet.ts`

- `Pet extends Phaser.Physics.Arcade.Sprite`
- 跟随目标（Player），距离 > 80px 时移动
- `followDistance = 80, speed = 150, attackDamage = 5`
- 使用 `atan2` 计算角度，直接 `setVelocity(x, y)`
- 根据 dx 自动翻转方向
- 移动时播放 `player_walk` 动画，停止时 `player_idle`

---

## 五、系统 `src/systems/`

### 5.1 `StateMachine.ts`

**可用状态：** `idle | walk | run | jump | attack | skill | hit | dead`

**转换规则矩阵：**

```
从 \ 到  | idle | walk | run | jump | attack | skill | hit | dead
---------|------|------|-----|------|--------|-------|-----|-----
idle     |  x   |  ✓   |  ✓  |  ✓   |   ✓    |   ✓   |  ✓  |  ✓
walk     |  ✓   |  x   |  ✓  |  ✓   |   ✓    |   x   |  ✓  |  ✓
run      |  ✓   |  ✓   |  x  |  ✓   |   ✓    |   x   |  ✓  |  ✓
jump     |  ✓   |  ✓   |  ✓  |  x   |   ✓    |   ✓   |  ✓  |  ✓
attack   |  ✓   |  x   |  x  |  x   |   x    |   x   |  ✓  |  ✓
skill    |  ✓   |  x   |  x  |  x   |   x    |   x   |  ✓  |  ✓
hit      |  ✓   |  x   |  x  |  x   |   x    |   x   |  x  |  ✓
dead     |  x   |  x   |  x  |  x   |   x    |   x   |  x  |  x
```

**关键规则：**
- `canTransition()` 是唯一的转换器，返回 boolean
- `setState()` 内部调用 `current.onExit()` → 切换 current → 调用新状态 `onEnter()`
- `update(dt)` 转发给当前状态的 `onUpdate()`
- dead 状态不可转换到任何状态

### 5.2 `QuestSystem.ts`

**内部结构：**
- `activeQuests: Map<string, QuestProgress>` — 当前进行中的任务
- `completedQuests: Set<string>` — 已完成的任务

**流程：**
1. `canAcceptQuest(id)` 检查 → 不在 active 且不在 completed 中
2. `acceptQuest(id)` → 创建 QuestProgress(currentCount=0)
3. `updateProgress(id, amount=1)` → currentCount += amount
4. `checkCompletion(quest)` → currentCount >= targetCount → completed=true
5. `turnIn(id)` → 标记 turnedIn → 移至 completed → 返回奖励

**⚠️ bug：** `turnIn()` 返回 `{exp: 0, items: []}` — 没有正确传递任务奖励

### 5.3 `EquipmentSystem.ts`

**槽位：** `weapon | armor | hat | shoes | accessory`

**方法：**
| 方法 | 说明 |
|------|------|
| `addItem(id, count=1)` | 添加到背包 |
| `equip(id)` → boolean | 装备到对应槽位 |
| `unequip(slot)` → boolean | 卸下，物品回背包 |
| `getEquipped(slot)` → EquipmentData|null | 查看槽位装备 |
| `getStats()` | 汇总所有装备属性 |
| `getInventory()` | 返回背包 Map |
| `getSlots()` | 返回当前装备槽位 |

**⚠️ 未使用：** GameScene 中创建了 EquipmentSystem 实例但没有调用 equip/unequip，任务奖励只调用了 `addItem()` 放入背包，没有自动装备

---

## 六、龙人部件坐标表

| 部件 | 文件名 | x 偏移 | y | 说明（推测） |
|------|--------|--------|---|-------------|
| 1 | dragon_part_1.png | +4.65 | 136.4 | - |
| 3 | dragon_part_3.png | -26.85 | 101.8 | - |
| 5 | dragon_part_5.png | -26.85 | 136.45 | - |
| 7 | dragon_part_7.png | -2.3 | 63.75 | 头部？ |
| 9 | dragon_part_9.png | -7.05 | 93.3 | 躯干？ |
| 11 | dragon_part_11.png | +16.15 | 100.0 | - |
| 13 | dragon_part_13.png | -26.3 | 0.05 | 最高处（头部顶？） |
| 15 | dragon_part_15.png | -15.75 | 76.3 | - |
| 17 | dragon_part_17.png | +9.55 | 136.95 | - |
| 20 | dragon_part_20.png | -7.2 | 138.85 | 脚部？ |
| 22 | dragon_part_22.png | -11.0 | 98.0 | - |
| 24 | dragon_part_24.png | -28.4 | 185.65 | 最低处（脚？） |
| 26 | dragon_part_26.png | +28.4 | 129.8 | 右侧突出（尾巴/武器？） |
| 28 | dragon_part_28.png | -24.45 | 133.7 | - |

---

## 七、资源清单

### 已加载
| 键名 | 源文件 | 用途 |
|------|--------|------|
| player | assets/images/player.png | 敌人/NPC/宠物精灵图 |
| player_sheet | assets/images/player_sheet.png (64×64帧) | 角色动画帧 |
| dragon_part_1~28 | assets/images/dragon_parts/*.png | 龙人拼合部件 |
| npc | assets/images/npc.png | NPC |
| tileset | assets/images/tileset.png | 未使用（预留） |

### 预留但未加载
- assets/spine/ — 骨骼动画目录
- assets/audio/ — 音效/BGM目录
- assets/maps/ — Tiled 地图目录

---

## 八、已知 Bug 与 TODO

| 优先级 | 问题 | 位置 | 说明 |
|--------|------|------|------|
| P0 | 动画未显式播放 | Player.ts | 状态变化中没有 `bodySprite.anims.play()`，角色不会播放动画 |
| P1 | turnIn 奖励不传递 | QuestSystem.ts | 返回 `{exp:0, items:[]}`，应返回任务配置的 rewardExp/rewardItems |
| P1 | 经验/升级未实现 | Player.ts/GameScene.ts | exp 字段存在但从未增加，无升级逻辑 |
| P1 | 装备系统未接入 | GameScene.ts | EquipmentSystem 创建了但没用 equip/unequip |
| P2 | 怪物没有血条/AI | GameScene.ts:createEnemy | 怪物只是红色 tint 的 player 图片，无移动/AI |
| P2 | 登录无后端 | LoginScene.ts | 纯前端跳转，无认证 |
| P2 | 只有龙人解锁 | CharSelectScene.ts | `isUnlocked = char.id === 'dragon'` 硬编码 |
| P3 | 装备无 UI | GameScene.ts | 无背包/装备界面展示 |
