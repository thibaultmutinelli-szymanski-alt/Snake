const COLS = 20;
const ROWS = 20;
const CELL = 24;
const CANVAS_WIDTH = COLS * CELL;
const CANVAS_HEIGHT = ROWS * CELL;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const finalScoreEl = document.getElementById('final-score');
const startBtn = document.getElementById('start-btn');

let snake, direction, nextDirection, food, score, highScore, gameLoop, running;

highScore = parseInt(localStorage.getItem('snakeHighScore') || '0');
highScoreEl.textContent = highScore;

function initGame() {
  const startX = Math.floor(COLS / 2);
  const startY = Math.floor(ROWS / 2);
  snake = [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = score;
  spawnFood();
}

function spawnFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some(seg => seg.x === pos.x && seg.y === pos.y));
  food = pos;
}

function update() {
  direction = nextDirection;

  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  // Wall collision
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
    endGame();
    return;
  }

  // Self collision
  if (snake.some(seg => seg.x === head.x && seg.y === head.y)) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 10;
    scoreEl.textContent = score;
    if (score > highScore) {
      highScore = score;
      highScoreEl.textContent = highScore;
      localStorage.setItem('snakeHighScore', highScore);
    }
    spawnFood();
    scheduleLoop(); // re-schedule to apply updated speed
  } else {
    snake.pop();
  }

  draw();
}

function draw() {
  // Background
  ctx.fillStyle = '#16213e';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Grid lines (subtle)
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 0.5;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * CELL, 0);
    ctx.lineTo(x * CELL, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * CELL);
    ctx.lineTo(CANVAS_WIDTH, y * CELL);
    ctx.stroke();
  }

  // Food
  const fx = food.x * CELL;
  const fy = food.y * CELL;
  ctx.fillStyle = '#e94560';
  ctx.beginPath();
  ctx.arc(fx + CELL / 2, fy + CELL / 2, CELL / 2 - 3, 0, Math.PI * 2);
  ctx.fill();

  // Snake
  snake.forEach((seg, i) => {
    const sx = seg.x * CELL;
    const sy = seg.y * CELL;
    const padding = 1;

    if (i === 0) {
      // Head
      ctx.fillStyle = '#4ecca3';
    } else {
      // Body — gradually fade color
      const ratio = 1 - (i / snake.length) * 0.5;
      ctx.fillStyle = `rgba(78, 204, 163, ${ratio})`;
    }

    const x = sx + padding;
    const y = sy + padding;
    const w = CELL - padding * 2;
    const h = CELL - padding * 2;
    const r = 4;

    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      // Fallback for browsers without roundRect support
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.arcTo(x + w, y, x + w, y + r, r);
      ctx.lineTo(x + w, y + h - r);
      ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
      ctx.lineTo(x + r, y + h);
      ctx.arcTo(x, y + h, x, y + h - r, r);
      ctx.lineTo(x, y + r);
      ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath();
    }
    ctx.fill();
  });
}

function endGame() {
  clearInterval(gameLoop);
  running = false;

  overlayTitle.textContent = 'Game Over';
  overlayMsg.textContent = 'Your score:';
  finalScoreEl.textContent = score;
  startBtn.textContent = 'Play Again';
  overlay.classList.remove('hidden');
}

function getSpeed() {
  // Speed increases with score: starts at 150ms, minimum 70ms
  return Math.max(70, 150 - Math.floor(score / 50) * 10);
}

function scheduleLoop() {
  clearInterval(gameLoop);
  gameLoop = setInterval(() => {
    if (running) {
      update();
    }
  }, getSpeed());
}

function startGame() {
  overlay.classList.add('hidden');
  initGame();
  draw();
  running = true;
  scheduleLoop();
}

// Controls
document.addEventListener('keydown', e => {
  if (!running) return;
  switch (e.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      if (direction.y !== 1) nextDirection = { x: 0, y: -1 };
      e.preventDefault();
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      if (direction.y !== -1) nextDirection = { x: 0, y: 1 };
      e.preventDefault();
      break;
    case 'ArrowLeft':
    case 'a':
    case 'A':
      if (direction.x !== 1) nextDirection = { x: -1, y: 0 };
      e.preventDefault();
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      if (direction.x !== -1) nextDirection = { x: 1, y: 0 };
      e.preventDefault();
      break;
  }
});

startBtn.addEventListener('click', startGame);

// Show start screen
overlayTitle.textContent = 'Snake';
overlayMsg.textContent = 'Use arrow keys or WASD to move.';
finalScoreEl.textContent = '';
startBtn.textContent = 'Start Game';
