'use strict';

const CELL = 20;        // px per grid cell
const COLS = 25;        // grid columns
const ROWS = 25;        // grid rows
const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;

const INITIAL_SPEED = 150;  // ms per tick (lower = faster)
const SPEED_INCREMENT = 5;  // ms faster every 5 points

const DIR = {
  UP:    { x:  0, y: -1 },
  DOWN:  { x:  0, y:  1 },
  LEFT:  { x: -1, y:  0 },
  RIGHT: { x:  1, y:  0 },
};

const canvas  = document.getElementById('gameCanvas');
const ctx     = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg   = document.getElementById('overlay-msg');
const startBtn     = document.getElementById('start-btn');
const scoreEl      = document.getElementById('score');
const highScoreEl  = document.getElementById('high-score');

canvas.width  = WIDTH;
canvas.height = HEIGHT;

let snake, dir, nextDir, food, score, highScore, gameLoop, running;

highScore = parseInt(localStorage.getItem('snakeHighScore') || '0', 10);
highScoreEl.textContent = highScore;

// ─── Initialise / Reset ────────────────────────────────────────────────────

function init() {
  const midX = Math.floor(COLS / 2);
  const midY = Math.floor(ROWS / 2);
  snake   = [{ x: midX, y: midY }, { x: midX - 1, y: midY }, { x: midX - 2, y: midY }];
  dir     = DIR.RIGHT;
  nextDir = DIR.RIGHT;
  score   = 0;
  scoreEl.textContent = score;
  spawnFood();
}

// ─── Food ──────────────────────────────────────────────────────────────────

function spawnFood() {
  let pos;
  do {
    pos = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  food = pos;
}

// ─── Game tick ─────────────────────────────────────────────────────────────

function tick() {
  dir = nextDir;

  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  // Wall collision
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
    return endGame();
  }

  // Self collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    return endGame();
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score++;
    scoreEl.textContent = score;
    if (score > highScore) {
      highScore = score;
      highScoreEl.textContent = highScore;
      localStorage.setItem('snakeHighScore', highScore);
    }
    spawnFood();
  } else {
    snake.pop();
  }

  draw();
}

// ─── Drawing ───────────────────────────────────────────────────────────────

function draw() {
  // Background grid
  ctx.fillStyle = '#16213e';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = '#1a2850';
  ctx.lineWidth = 0.5;
  for (let c = 0; c < COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c * CELL, 0); ctx.lineTo(c * CELL, HEIGHT); ctx.stroke();
  }
  for (let r = 0; r < ROWS; r++) {
    ctx.beginPath(); ctx.moveTo(0, r * CELL); ctx.lineTo(WIDTH, r * CELL); ctx.stroke();
  }

  // Food
  const fx = food.x * CELL;
  const fy = food.y * CELL;
  ctx.fillStyle = '#ff6b6b';
  ctx.beginPath();
  ctx.arc(fx + CELL / 2, fy + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
  ctx.fill();

  // Snake body
  snake.forEach((seg, i) => {
    const t = i / (snake.length - 1 || 1);
    ctx.fillStyle = i === 0 ? '#4ecca3' : `hsl(${160 - t * 40}, 70%, ${55 - t * 15}%)`;
    const x = seg.x * CELL + 1;
    const y = seg.y * CELL + 1;
    const s = CELL - 2;
    const r = i === 0 ? 5 : 3;
    roundRect(ctx, x, y, s, s, r);
    ctx.fill();
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ─── Game state ────────────────────────────────────────────────────────────

function startGame() {
  overlay.style.display = 'none';
  init();
  draw();
  running = true;
  scheduleNext();
}

function scheduleNext() {
  if (!running) return;
  const speed = Math.max(60, INITIAL_SPEED - Math.floor(score / 5) * SPEED_INCREMENT);
  gameLoop = setTimeout(() => {
    tick();
    scheduleNext();
  }, speed);
}

function endGame() {
  running = false;
  clearTimeout(gameLoop);
  overlayTitle.textContent = 'Game Over';
  overlayMsg.innerHTML = `<span class="final-score">Score: ${score}</span><br><span>High Score: ${highScore}</span>`;
  startBtn.textContent = 'Play Again';
  overlay.style.display = 'flex';
}

// ─── Input ─────────────────────────────────────────────────────────────────

document.addEventListener('keydown', e => {
  switch (e.key) {
    case 'ArrowUp':    case 'w': case 'W':
      if (dir !== DIR.DOWN)  nextDir = DIR.UP;    break;
    case 'ArrowDown':  case 's': case 'S':
      if (dir !== DIR.UP)    nextDir = DIR.DOWN;  break;
    case 'ArrowLeft':  case 'a': case 'A':
      if (dir !== DIR.RIGHT) nextDir = DIR.LEFT;  break;
    case 'ArrowRight': case 'd': case 'D':
      if (dir !== DIR.LEFT)  nextDir = DIR.RIGHT; break;
    case ' ':
      if (!running) startGame();
      break;
  }
  // Prevent page scrolling with arrow keys
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) {
    e.preventDefault();
  }
});

startBtn.addEventListener('click', startGame);
