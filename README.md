# TypeScript GSAP3 PixiJS8 火箭+火箭 十字消除

## 简介

本 Demo 演示在 PixiJS 8 中使用 GSAP 3 实现火箭+火箭组合的十字消除效果。当两个火箭相互交换时，会触发十字形的全屏消除特效，同时消除整行和整列上的所有宝石。

## 快速开始

### 环境要求

- Node.js 16+
- npm

### 运行

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

然后在浏览器中打开 http://localhost:5173

## 核心概念

### PixiJS 8 异步初始化

```typescript
import { Application, Graphics, Container } from 'pixi.js';

const app = new Application();
await app.init({
  width: 800,
  height: 600,
  backgroundColor: 0x1a1a2e,
});

document.querySelector<HTMLDivElement>('#app')!.appendChild(app.canvas as HTMLCanvasElement);
```

PixiJS 8 使用 `await app.init()` 替代旧版的构造函数参数配置。

### GSAP 3 补间动画

```typescript
import { gsap } from 'gsap';

// 位置动画
gsap.to(object, {
  x: 100,
  y: 200,
  duration: 0.4,
  ease: 'power2.inOut',
});

// 缩放动画
gsap.to(object.scale, {
  x: 1.15,
  y: 1.15,
  duration: 0.2,
  ease: 'power2.out',
});

// 时间线序列
const timeline = gsap.timeline({
  onComplete: () => { /* 完成后回调 */ }
});
timeline.to(obj1, { x: 100, duration: 0.4 }, 0);
timeline.to(obj2, { x: 200, duration: 0.4 }, 0);
```

### 火箭道具

本 Demo 中有两种火箭：

- **水平火箭（红色）**：带有左右箭头，清除整行
- **垂直火箭（青色）**：带有上下箭头，清除整列

```typescript
function createRocketH(): Graphics {
  const g = new Graphics();
  // 火箭身体
  g.roundRect(-CELL_SIZE * 0.4, -CELL_SIZE * 0.15, CELL_SIZE * 0.8, CELL_SIZE * 0.3, 8);
  g.fill(0xff6b6b);
  // 左右箭头...
  return g;
}
```

### 交换动画

当点击两个宝石时，它们会交换位置：

```typescript
const timeline = gsap.timeline({
  onComplete: () => {
    // 更新网格数据
    const tempRow = cell1.row;
    cell1.row = cell2.row;
    cell2.row = tempRow;
  }
});

timeline.to(cell1.container, {
  x: cell2.container.x,
  y: cell2.container.y,
  duration: 0.4,
  ease: 'power2.inOut',
}, 0);

timeline.to(cell2.container, {
  x: cell1.container.x,
  y: cell1.container.y,
  duration: 0.4,
  ease: 'power2.inOut',
}, 0);
```

### 火箭+火箭组合

当两个火箭交换相遇时，触发十字消除：

```typescript
function triggerRocketRocketCombo(cell1: Cell, cell2: Cell) {
  // 找到交叉点
  const intersectRow = cell2.row;
  const intersectCol = cell2.col;

  // 收集需要消除的宝石
  const cellsToClear: Cell[] = [];

  // 整行
  for (let col = 0; col < GRID_COLS; col++) {
    if (grid[intersectRow][col]) {
      cellsToClear.push(grid[intersectRow][col]!);
    }
  }

  // 整列（排除已添加的）
  for (let row = 0; row < GRID_ROWS; row++) {
    if (grid[row][intersectCol] && !cellsToClear.includes(grid[row][intersectCol]!)) {
      cellsToClear.push(grid[row][intersectCol]!);
    }
  }

  // 先播放十字光线特效
  animateCrossEffect(intersectRow, intersectCol, () => {
    // 然后逐个消除宝石
    cellsToClear.forEach((cell, index) => {
      createExplosion(cell.x, cell.y, cell.color, 'cross');
      gsap.to(cell.container, {
        alpha: 0,
        scale: 1.8,
        duration: 0.4,
        delay: index * 0.04,
        // ...
      });
    });
  });
}
```

### 十字光线特效

```typescript
function animateCrossEffect(row: number, col: number, onComplete: () => void) {
  // 水平线
  const hLine = new Graphics();
  hLine.rect(0, 0, GRID_COLS * CELL_SIZE, 10);
  hLine.fill({ color: 0xffffff, alpha: 0.8 });
  mainContainer.addChild(hLine);

  // 垂直线
  const vLine = new Graphics();
  vLine.rect(0, 0, 10, GRID_ROWS * CELL_SIZE);
  vLine.fill({ color: 0xffffff, alpha: 0.8 });
  mainContainer.addChild(vLine);

  // 动画出现
  gsap.fromTo(hLine, { alpha: 0, scaleX: 0 }, {
    alpha: 1, scaleX: 1, duration: 0.15, ease: 'power2.out'
  });

  gsap.fromTo(vLine, { alpha: 0, scaleY: 0 }, {
    alpha: 1, scaleY: 1, duration: 0.15, ease: 'power2.out',
    onComplete: () => {
      // 消失
      gsap.to([hLine, vLine], {
        alpha: 0, duration: 0.2, ease: 'power2.out',
        onComplete: () => {
          hLine.destroy();
          vLine.destroy();
          onComplete();
        }
      });
    }
  });
}
```

## 完整代码

核心逻辑完整流程：

1. 创建带箭头标识的水平/垂直火箭
2. 点击第一个火箭高亮选中
3. 点击第二个火箭触发交换动画
4. 交换完成后检查是否两个都是火箭
5. 如果是火箭组合，触发十字消除特效
6. 十字光线先出现，然后宝石依次爆炸消失
7. 动画完成后重置网格

## 注意事项

- 本 Demo 使用 PixiJS 8，API 与 v7 有较大变化
- GSAP 3 与 PixiJS 8 配合良好，动画流畅
- 粒子效果注意及时销毁对象，避免内存泄漏
- 十字消除是行+列同时消除，宝石数量较多
