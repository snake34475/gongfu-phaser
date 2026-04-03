# GongFu Phaser 项目交接文档

> 2026-04-03 霜月整理

---

## 一、项目概览

复刻 4399 功夫派的 2D 横版动作游戏。玩家控制角色在假 3D 场景中四方向移动、战斗、接任务、和 NPC 交互。

**技术栈：** Phaser 3 + TypeScript + Vite

**运行端口：** 19847（开发中 / 生产构建后可用 Nginx 反代）

---

## 二、项目结构

```
gongfu-phaser/
├── src/
│   ├── main.ts                    # 游戏入口 & Phaser 配置
│   ├── scenes/
│   │   ├── BootScene.ts           # 资源预加载 + 动画注册
│   │   ├── LoginScene.ts          # 登录界面（纯前端，无后端）
│   │   ├── CharSelectScene.ts     # 角色选择（4选1，当前仅龙人解锁）
│   │   └── GameScene.ts           # 主游戏场景（地图+战斗+任务+NPC+HUD）
│   ├── entities/
│   │   ├── Player.ts              # 玩家（四方向+步模式+状态机+龙人件拼合）
│   │   └── Pet.ts                 # 宠物（跟随系统）
│   ├── systems/
│   │   ├── StateMachine.ts        # 通用状态机（8状态）
│   │   ├── QuestSystem.ts         # 任务系统（接取/进度/交付）
│   │   └── EquipmentSystem.ts     # 装备系统（6槽位+背包+属性加成）
│   └── data/
│       ├── CharacterData.ts       # 4角色属性
│       ├── SkillData.ts           # 4技能配置
│       ├── QuestData.ts           # 3任务配置
│       └── index.ts               # barrel export
├── public/assets/
│   ├── images/                    # 精灵图、角色帧
│   │   ├── dragon_parts/          # 龙人13个部件（拼合用）
│   │   └── player_sheet.png       # 角色帧动画精灵图
│   └── ...                        # spine/audio/maps 预留空目录
├── doc/                           # 文档
├── cache/shapes/                  # SVG+PNG（矢量图导出结果）
├── package.json
├── tsconfig.json
├── vite.config.ts
└── index.html
```

---

## 三、场景流程

```
BootScene（加载资源、注册8个动画）
    ↓
LoginScene（输入账号密码 → 点击登录，纯前端跳转）
    ↓
CharSelectScene（4卡片选角，仅dragon解锁）
    ↓
GameScene（核心：假3D地面+NPC+敌人+战斗+任务+HUD+宠物）
```

---

## 四、核心系统详解

### 4.1 玩家系统（Player.ts）

**继承关系：** `Player extends Phaser.GameObjects.Container`

**移动制：步进式移动（非连续速度）**
- 水平步进：4px/16ms，垂直步进：3px/16ms
- 双击A/D（300ms窗口内）→ 奔跑 ×1.5
- 四方向：W/S/Y轴（远近/深度），A/D/X轴（左右）

**跳跃系统：**
- Y轴重力 1200/帧，初始 `jumpForce` 按角色不同
- 起跳时记录 `jumpGroundY`，空中锁定深度 Y（不能改变远近）
- 跳跃标记：白色椭圆指示落点

**龙人拼合（13部件）：**
- 不是用 player_sheet 做角色，而是用 13 个 dragon_part PNG 拼出来的
- `bodySprite` 是不可见 sprite（用于物理体 + 碰撞检测）

**状态机 8 状态：**
```
idle, walk, run, jump, attack, skill, hit, dead
```
- 转换规则见下方矩阵
- attack 持续 400ms，skill 持续 500ms，hit 持续 300ms
- dead 后无法转换到任何状态

### 4.2 战斗系统（GameScene.ts）

**碰撞检测：**
```
physics.add.overlap(player.bodySprite, enemy)
  → 判断 isInAttackRange(tx, ty, range=80)
    → dx < 80 && |groundY - enemy.y| < 40
```
- 命中：敌人 destroy + 任务进度 +1
- 被碰：玩家扣 5HP + hit 状态

**攻击度判定：**
深度容差 ±40px，这是 DNF 风格的核心手感差异——不同深度的敌人打不到。

### 4.3 任务系统（QuestSystem.ts）

3 个任务链：
1. **初出茅庐** → 和村长对话 → 50EXP → 解锁 quest_2
2. **初次战斗** → 击杀 3 只敌人 → 100EXP + 剑 → 解锁 quest_3
3. **收集材料** → 5 个草药 → 150EXP + 布甲

NPC 头顶 `!` 标记仅在 `canAcceptQuest()` 为 true 时显示。

### 4.4 装备系统（EquipmentSystem.ts）

6 槽位：weapon / armor / hat / shoes / accessory

已有装备：铁剑(+5atk)、钢剑(+12atk)、布甲(+3def,+10hp)、皮甲(+8def,+25hp)、布帽(+1def)、皮靴(+2def,+10spd)

### 4.5 宠物系统（Pet.ts）

- 跟随距离 80px，速度 150
- 超过距离自动跟随，自动翻转方向
- 攻击力 5（目前未在战斗中使用）

---

## 五、状态转换矩阵

| 从\到 | idle | walk | run | jump | attack | skill | hit | dead |
|-------|------|------|-----|------|--------|-------|-----|------|
| idle | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| walk | ✓ | ✗ | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ |
| run | ✓ | ✓ | ✗ | ✓ | ✓ | ✗ | ✓ | ✓ |
| jump | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ✓ |
| attack | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✓ |
| skill | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✓ |
| hit | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ |
| dead | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

**关键：** walk/run 不能直接转 skill（必须先 idle 再 skill）；attack/skill 过程中不能转 walk/run/skill，必须等动画结束自动回 idle。

---

## 六、角色 & 技能数据

### 角色
| 角色 | HP | MP | ATK | DEF | SPD | 跳跃力 |
|------|----|----|-----|-----|-----|--------|
| 龙 | 120 | 80 | 15 | 12 | 200 | -600 |
| 猴 | 90 | 100 | 12 | 8 | 260 | -650 |
| 兔 | 80 | 120 | 10 | 6 | 280 | -700 |
| 熊猫 | 150 | 60 | 18 | 15 | 160 | -550 |

### 技能
| 技能 | 按键 | 伤害 | 蓝耗 | CD | 范围 | 类型 |
|------|------|------|------|----|------|------|
| 普攻 | J | 10 | 0 | 0.3s | 60 | 近战 |
| 技能1 | U | 25 | 15 | 3s | 100 | 近战 |
| 技能2 | I | 35 | 25 | 5s | 200 | 远程 |
| 技能3 | O | 50 | 40 | 8s | 150 | AOE |

---

## 七、控制

| 按键 | 功能 |
|------|------|
| WASD | 四方向移动（W向上远, S向下近） |
| 双击A/D | 奔跑 |
| J | 普攻 |
| K | 跳跃 |
| U / I / O | 技能 1 / 2 / 3 |
| E | 与 NPC 交互（接取/交付任务） |

---

## 八、已知 Bug 及修复状态

### 🔧 已修复
- **[P0] 角色动画不播放** — setupStates() 中各状态 onEnter 没有调用 `bodySprite.anims.play()`。已补全所有 8 个状态的动画播放。

### ⚠️ 待修复
- **[P1] task turnIn 奖励未正确传递** — QuestSystem.turnIn() 返回 `{exp:0, items:[]}` 而非任务配置中的实际奖励。
- **[P1] 经验/升级无逻辑** — Player 有 exp & level 字段，但 exp 从未增加，无升级逻辑。
- **[P1] 装备系统未接入** — EquipmentSystem 在 GameScene 中实例化了，但只有 `addItem()` 被调用（无 equip/unequip 操作、无背包 UI）。
- **[P2] 怪物无 AI/血条** — 5 只怪物只是红色 tint 的静止方块，不会移动也不会还手。
- **[P2] 登录无后端** — LoginScene 纯前端，任何输入都直接跳过。
- **[P2] 仅龙人可玩** — CharSelectScene 只有 dragon 解锁，其他 3 角色显示"未解锁"。

### 📋 待开发（P7+）
- P7: Tiled 地图集成（tileset.png 已加载但 GameScene 用的是绿色填充矩形）
- P8: 副本系统
- P9: 美术资源替换（当前全是占位色块和简易精灵图）
- P10: 服务端对接（WebSocket）

---

## 九、运行 & 部署

### 开发
```bash
cd /home/openclaw/.openclaw/workspace/gongfu-phaser
npm install    # 已完成
npm run dev    # Vite 开发服务器
```

### 当前状态
- ✅ 代码已 clone 到 `/home/openclaw/.openclaw/workspace/gongfu-phaser`
- ✅ 依赖已安装
- ✅ Vite 开发服务运行在端口 **19847**
- ⚠️ 修复了 Player 动画 bug 后，Vite HMR 已自动重载

### 生产构建
```bash
npm run build   # 生成 dist/ 目录
npm run preview # 预览构建结果
```

---

## 十、龙人部件

角色不是用 player_sheet 渲染的，而是用 13 个 dragon_part PNG 拼合而成：

```
├── 1.png    头部
├── 3.png    躯干
├── 5.png    腰部
├── 7.png    上臂
├── 9.png    前臂
├── 11.png   手部
├── 13.png   角/冠
├── 15.png   颈部
├── 17.png   大腿
├── 20.png   小腿
├── 22.png   护甲/饰品
├── 24.png   脚部
├── 26.png   尾巴/翅膀
└── 28.png   脚饰
```

各部件坐标定义在 Player.ts 的 `DRAGON_PARTS` 数组中。bodySprite 是不可见 sprite，用于 Phaser Arcade Physics 碰撞检测。
