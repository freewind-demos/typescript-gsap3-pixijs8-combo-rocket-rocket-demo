import './style.css';
import { Application, Graphics, Container, Text, TextStyle } from 'pixi.js';
import { gsap } from 'gsap';

// Grid configuration
const GRID_COLS = 5;
const GRID_ROWS = 5;
const CELL_SIZE = 70;
const GRID_OFFSET_X = 100;
const GRID_OFFSET_Y = 100;

// Cell types
type CellType = 'normal' | 'rocket-h' | 'rocket-v';

// Cell data
interface Cell {
  type: CellType;
  color: number;
  graphics: Graphics;
  container: Container;
  row: number;
  col: number;
}

// Create application
const app = new Application();
await app.init({
  width: GRID_COLS * CELL_SIZE + GRID_OFFSET_X * 2,
  height: GRID_ROWS * CELL_SIZE + GRID_OFFSET_Y * 2 + 60,
  backgroundColor: 0x1a1a2e,
});

// Mount to DOM
document.querySelector<HTMLDivElement>('#app')!.appendChild(app.canvas as HTMLCanvasElement);

// Grid data
const grid: (Cell | null)[][] = [];

// Main container
const mainContainer = new Container();
app.stage.addChild(mainContainer);

// Selected cell for swapping
let selectedCell: Cell | null = null;
let isAnimating = false;

// Create horizontal rocket
function createRocketH(): Graphics {
  const g = new Graphics();

  // Body - red horizontal rocket
  g.roundRect(-CELL_SIZE * 0.4, -CELL_SIZE * 0.15, CELL_SIZE * 0.8, CELL_SIZE * 0.3, 8);
  g.fill(0xff6b6b);

  // Arrow left
  g.moveTo(-CELL_SIZE * 0.3, 0);
  g.lineTo(-CELL_SIZE * 0.15, -CELL_SIZE * 0.12);
  g.lineTo(-CELL_SIZE * 0.15, CELL_SIZE * 0.12);
  g.closePath();
  g.fill(0xffffff);

  // Arrow right
  g.moveTo(CELL_SIZE * 0.3, 0);
  g.lineTo(CELL_SIZE * 0.15, -CELL_SIZE * 0.12);
  g.lineTo(CELL_SIZE * 0.15, CELL_SIZE * 0.12);
  g.closePath();
  g.fill(0xffffff);

  return g;
}

// Create vertical rocket
function createRocketV(): Graphics {
  const g = new Graphics();

  // Body - teal vertical rocket
  g.roundRect(-CELL_SIZE * 0.15, -CELL_SIZE * 0.4, CELL_SIZE * 0.3, CELL_SIZE * 0.8, 8);
  g.fill(0x4ecdc4);

  // Arrow up
  g.moveTo(0, -CELL_SIZE * 0.3);
  g.lineTo(-CELL_SIZE * 0.12, -CELL_SIZE * 0.15);
  g.lineTo(CELL_SIZE * 0.12, -CELL_SIZE * 0.15);
  g.closePath();
  g.fill(0xffffff);

  // Arrow down
  g.moveTo(0, CELL_SIZE * 0.3);
  g.lineTo(-CELL_SIZE * 0.12, CELL_SIZE * 0.15);
  g.lineTo(CELL_SIZE * 0.12, CELL_SIZE * 0.15);
  g.closePath();
  g.fill(0xffffff);

  return g;
}

// Create normal gem
function createGem(color: number): Graphics {
  const g = new Graphics();

  // Main body
  g.circle(0, 0, CELL_SIZE * 0.35);
  g.fill(color);

  // Highlight
  g.circle(-CELL_SIZE * 0.1, -CELL_SIZE * 0.1, CELL_SIZE * 0.12);
  g.fill({ color: 0xffffff, alpha: 0.4 });

  // Sparkle
  g.circle(CELL_SIZE * 0.12, -CELL_SIZE * 0.15, CELL_SIZE * 0.05);
  g.fill(0xffffff);

  return g;
}

// Colors for normal gems
const GEM_COLORS = [
  0xff6b6b, // red
  0x4ecdc4, // teal
  0xffe66d, // yellow
  0x95e1d3, // mint
  0xf38181, // coral
  0xaa96da, // lavender
];

// Initialize grid with specific setup for demo
function initGrid() {
  // First clear the grid
  for (let row = 0; row < GRID_ROWS; row++) {
    grid[row] = [];
    for (let col = 0; col < GRID_COLS; col++) {
      createCell(row, col);
    }
  }

  // Setup specific positions for the demo:
  // Place two rockets next to each other at (2,1) and (3,1)
  // Row 1: empty, empty, rocket-h, rocket-h, empty
  // Other rows: normal gems

  clearCell(1, 2);
  clearCell(1, 3);

  createRocketCell(1, 2, 'rocket-h');
  createRocketCell(1, 3, 'rocket-h');
}

// Create a cell at position
function createCell(row: number, col: number) {
  const container = new Container();
  container.x = GRID_OFFSET_X + col * CELL_SIZE + CELL_SIZE / 2;
  container.y = GRID_OFFSET_Y + row * CELL_SIZE + CELL_SIZE / 2;
  mainContainer.addChild(container);

  const color = GEM_COLORS[Math.floor(Math.random() * GEM_COLORS.length)];
  const graphics = createGem(color);
  container.addChild(graphics);

  const cell: Cell = { type: 'normal', color, graphics, container, row, col };
  grid[row][col] = cell;

  // Enable interaction
  container.eventMode = 'static';
  container.cursor = 'pointer';
  container.on('pointerdown', () => onCellClick(cell));
}

// Create a specific type of cell
function createRocketCell(row: number, col: number, type: 'rocket-h' | 'rocket-v') {
  const container = new Container();
  container.x = GRID_OFFSET_X + col * CELL_SIZE + CELL_SIZE / 2;
  container.y = GRID_OFFSET_Y + row * CELL_SIZE + CELL_SIZE / 2;
  mainContainer.addChild(container);

  const graphics = type === 'rocket-h' ? createRocketH() : createRocketV();
  container.addChild(graphics);

  const color = type === 'rocket-h' ? 0xff6b6b : 0x4ecdc4;
  const cell: Cell = { type, color, graphics, container, row, col };
  grid[row][col] = cell;

  container.eventMode = 'static';
  container.cursor = 'pointer';
  container.on('pointerdown', () => onCellClick(cell));
}

// Clear a cell
function clearCell(row: number, col: number) {
  const cell = grid[row][col];
  if (cell) {
    cell.container.destroy();
    grid[row][col] = null;
  }
}

// Handle cell click for swapping
function onCellClick(cell: Cell) {
  if (isAnimating) return;

  if (!selectedCell) {
    // First selection
    selectedCell = cell;
    // Highlight selected
    gsap.to(cell.container.scale, {
      x: 1.15,
      y: 1.15,
      duration: 0.2,
      ease: 'power2.out',
    });
    // Add selection ring
    const ring = new Graphics();
    ring.circle(0, 0, CELL_SIZE * 0.45);
    ring.stroke({ color: 0xffffff, width: 3 });
    ring.alpha = 0.8;
    cell.container.addChild(ring);
    cell.container.name = 'selection-ring';
  } else if (selectedCell === cell) {
    // Click same cell - deselect
    gsap.to(cell.container.scale, {
      x: 1,
      y: 1,
      duration: 0.2,
      ease: 'power2.out',
    });
    const ring = cell.container.getChildByName('selection-ring');
    if (ring) ring.destroy();
    selectedCell = null;
  } else {
    // Second cell selected - attempt swap
    isAnimating = true;

    // Remove selection ring from first cell
    const ring = selectedCell.container.getChildByName('selection-ring');
    if (ring) ring.destroy();

    gsap.to(selectedCell.container.scale, {
      x: 1,
      y: 1,
      duration: 0.2,
      ease: 'power2.out',
    });

    // Animate swap
    const cell1 = selectedCell;
    const cell2 = cell;

    const pos1 = { x: cell1.container.x, y: cell1.container.y };
    const pos2 = { x: cell2.container.x, y: cell2.container.y };

    // Swap animation
    const timeline = gsap.timeline({
      onComplete: () => {
        // Actually swap the grid cells
        const tempRow = cell1.row;
        const tempCol = cell1.col;
        cell1.row = cell2.row;
        cell1.col = cell2.col;
        cell2.row = tempRow;
        cell2.col = tempCol;

        grid[cell1.row][cell1.col] = cell1;
        grid[cell2.row][cell2.col] = cell2;

        selectedCell = null;
        isAnimating = false;

        // Check for rocket-rocket combo
        if (cell1.type !== 'normal' && cell2.type !== 'normal') {
          // Both are rockets - combo!
          triggerRocketRocketCombo(cell1, cell2);
        }
      }
    });

    timeline.to(cell1.container, {
      x: pos2.x,
      y: pos2.y,
      duration: 0.4,
      ease: 'power2.inOut',
    }, 0);

    timeline.to(cell2.container, {
      x: pos1.x,
      y: pos1.y,
      duration: 0.4,
      ease: 'power2.inOut',
    }, 0);

    timeline.to([cell1.container, cell2.container], {
      rotation: 0.1,
      duration: 0.2,
      ease: 'power1.inOut',
    }, 0);

    timeline.to([cell1.container, cell2.container], {
      rotation: 0,
      duration: 0.2,
      ease: 'power1.inOut',
    }, 0.2);
  }
}

// Rocket + Rocket combo - cross clear effect
function triggerRocketRocketCombo(cell1: Cell, cell2: Cell) {
  isAnimating = true;

  // Find the intersection point (the cell where they met)
  // The combo clears both row and column at the swap position
  const intersectRow = cell2.row;
  const intersectCol = cell2.col;

  // Get all cells in the cross pattern
  const cellsToClear: Cell[] = [];

  // Add all cells in the row
  for (let col = 0; col < GRID_COLS; col++) {
    if (grid[intersectRow][col]) {
      cellsToClear.push(grid[intersectRow][col]!);
    }
  }

  // Add all cells in the column (except already added from row)
  for (let row = 0; row < GRID_ROWS; row++) {
    if (grid[row][intersectCol] && !cellsToClear.includes(grid[row][intersectCol]!)) {
      cellsToClear.push(grid[row][intersectCol]!);
    }
  }

  // Animate cross effect first
  animateCrossEffect(intersectRow, intersectCol, () => {
    // Then clear all cells with staggered animation
    cellsToClear.forEach((cell, index) => {
      createExplosion(
        GRID_OFFSET_X + cell.col * CELL_SIZE + CELL_SIZE / 2,
        GRID_OFFSET_Y + cell.row * CELL_SIZE + CELL_SIZE / 2,
        cell.color,
        'cross'
      );

      gsap.to(cell.container, {
        alpha: 0,
        scale: 1.8,
        duration: 0.4,
        delay: index * 0.04,
        ease: 'power2.out',
        onComplete: () => {
          cell.container.destroy();
          grid[cell.row][cell.col] = null;
        }
      });
    });

    // Re-enable interaction after animation
    setTimeout(() => {
      isAnimating = false;
      // Reset grid with new gems
      resetGrid();
    }, 800);
  });
}

// Animate the cross effect
function animateCrossEffect(row: number, col: number, onComplete: () => void) {
  // Horizontal line
  const hLine = new Graphics();
  hLine.rect(GRID_OFFSET_X, GRID_OFFSET_Y + row * CELL_SIZE + CELL_SIZE / 2 - 5, GRID_COLS * CELL_SIZE, 10);
  hLine.fill({ color: 0xffffff, alpha: 0.8 });
  mainContainer.addChild(hLine);

  // Vertical line
  const vLine = new Graphics();
  vLine.rect(GRID_OFFSET_X + col * CELL_SIZE + CELL_SIZE / 2 - 5, GRID_OFFSET_Y, 10, GRID_ROWS * CELL_SIZE);
  vLine.fill({ color: 0xffffff, alpha: 0.8 });
  mainContainer.addChild(vLine);

  // Animate lines appearing
  gsap.fromTo(hLine, { alpha: 0, scaleX: 0 }, {
    alpha: 1,
    scaleX: 1,
    duration: 0.15,
    ease: 'power2.out'
  });

  gsap.fromTo(vLine, { alpha: 0, scaleY: 0 }, {
    alpha: 1,
    scaleY: 1,
    duration: 0.15,
    ease: 'power2.out',
    onComplete: () => {
      // Flash and fade out
      gsap.to([hLine, vLine], {
        alpha: 0,
        duration: 0.2,
        ease: 'power2.out',
        onComplete: () => {
          hLine.destroy();
          vLine.destroy();
          onComplete();
        }
      });
    }
  });
}

// Create explosion particles
function createExplosion(x: number, y: number, color: number, type: 'horizontal' | 'vertical' | 'cross') {
  const particleCount = type === 'cross' ? 16 : 10;
  const particleSize = 6 + Math.random() * 4;

  for (let i = 0; i < particleCount; i++) {
    const particle = new Graphics();
    particle.circle(0, 0, particleSize);
    particle.fill(color);
    particle.x = x;
    particle.y = y;
    mainContainer.addChild(particle);

    const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.3;
    const distance = 60 + Math.random() * 50;
    const targetX = Math.cos(angle) * distance;
    const targetY = Math.sin(angle) * distance;

    gsap.to(particle, {
      x: x + targetX,
      y: y + targetY,
      alpha: 0,
      scale: 0,
      duration: 0.4 + Math.random() * 0.3,
      ease: 'power2.out',
      onComplete: () => particle.destroy()
    });
  }

  // Central flash
  const flash = new Graphics();
  flash.circle(0, 0, 20);
  flash.fill({ color: 0xffffff, alpha: 0.8 });
  flash.x = x;
  flash.y = y;
  mainContainer.addChild(flash);

  gsap.to(flash, {
    alpha: 0,
    scale: 2,
    duration: 0.3,
    ease: 'power2.out',
    onComplete: () => flash.destroy()
  });
}

// Reset grid after combo
function resetGrid() {
  // Remove all existing cells
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (grid[row][col]) {
        grid[row][col]!.container.destroy();
        grid[row][col] = null;
      }
    }
  }

  // Recreate grid
  initGrid();
}

// Info text
const hintStyle = new TextStyle({
  fontFamily: 'system-ui, sans-serif',
  fontSize: 16,
  fill: 0xaaaaaa,
});

const hint = new Text({
  text: 'Click two rockets to swap them - Rocket + Rocket = Cross Clear!',
  style: hintStyle,
});
hint.anchor.set(0.5, 0.5);
hint.x = app.screen.width / 2;
hint.y = app.screen.height - 35;
app.stage.addChild(hint);

// Title
const titleStyle = new TextStyle({
  fontFamily: 'system-ui, sans-serif',
  fontSize: 20,
  fontWeight: 'bold',
  fill: 0xffffff,
});

const title = new Text({
  text: 'Rocket + Rocket = Cross Clear',
  style: titleStyle,
});
title.anchor.set(0.5, 0.5);
title.x = app.screen.width / 2;
title.y = 40;
app.stage.addChild(title);

// Initialize
initGrid();
