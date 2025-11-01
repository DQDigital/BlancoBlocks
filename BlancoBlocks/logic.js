/* Blanco Block - 7x7 Grid + Save System + Game Over + Rare Power Blocks + Sound Controls */
const gridSize = 7;
let grid = [];
let nextPieces = [];
let score = 0;
let highscore = parseInt(localStorage.getItem("blanco_high") || 0);

const gridEl = document.getElementById("grid");
const nextEl = document.getElementById("nextPieces");
const scoreEl = document.getElementById("score");
const highEl = document.getElementById("highscore");
const newBtn = document.getElementById("btnNew");
const themeBtn = document.getElementById("themeToggle");

/* --- Audio --- */
const placeSound = new Audio("sounds/place.wav");
const clearSound = new Audio("sounds/clear.wav");
const toggleSound = new Audio("sounds/toggle.ogg");
const bgMusic = new Audio("sounds/bg_music.mp3");
const gameOverSound = new Audio("sounds/gameover.wav");
bgMusic.loop = true;
bgMusic.volume = 0.4;

[placeSound, clearSound, toggleSound, bgMusic, gameOverSound].forEach(s => s.load());

let allMuted = false;
let musicLevel = 1;

/* --- Audio Functions --- */
function playSound(sound) {
  if (allMuted) return;
  sound.pause();
  sound.currentTime = 0;
  sound.muted = false;
  sound.play().catch(err => console.log("Sound error:", err));
}

function updateMusicVolume() {
  if (musicLevel === 0) bgMusic.volume = 0;
  if (musicLevel === 1) bgMusic.volume = 0.2;
  if (musicLevel === 2) bgMusic.volume = 0.5;
  if (musicLevel === 3) bgMusic.volume = 1;
}

/* --- Music Toggle Buttons --- */
const musicBtn = document.createElement("button");
musicBtn.textContent = "Music: Med";
musicBtn.className = "vol-btn";

const allSoundBtn = document.createElement("button");
allSoundBtn.textContent = "All Sound: On";
allSoundBtn.className = "vol-btn";

const controlBar = document.createElement("div");
controlBar.className = "control-bar";
controlBar.appendChild(musicBtn);
controlBar.appendChild(allSoundBtn);
document.body.appendChild(controlBar);

musicBtn.addEventListener("click", () => {
  musicLevel = (musicLevel + 1) % 4;
  const levels = ["Off", "Low", "Med", "High"];
  bgMusic.muted = musicLevel === 0;
  updateMusicVolume();
  musicBtn.textContent = `Music: ${levels[musicLevel]}`;
});

allSoundBtn.addEventListener("click", () => {
  allMuted = !allMuted;
  const state = allMuted ? "Off" : "On";
  allSoundBtn.textContent = `All Sound: ${state}`;
  [bgMusic, placeSound, clearSound, toggleSound, gameOverSound].forEach(s => {
    s.muted = allMuted;
  });
});

/* --- Game Over Modal --- */
const gameOverModal = document.createElement("div");
gameOverModal.id = "gameOverModal";
gameOverModal.style.position = "fixed";
gameOverModal.style.top = "50%";
gameOverModal.style.left = "50%";
gameOverModal.style.transform = "translate(-50%, -50%)";
gameOverModal.style.background = "rgba(0,0,0,0.85)";
gameOverModal.style.color = "#fff";
gameOverModal.style.padding = "2em";
gameOverModal.style.borderRadius = "12px";
gameOverModal.style.textAlign = "center";
gameOverModal.style.display = "none";
gameOverModal.style.boxShadow = "0 0 20px #00ffff";
gameOverModal.style.zIndex = 99999;

const gameOverTitle = document.createElement("h2");
gameOverTitle.textContent = "Game Over";

const retryBtn = document.createElement("button");
retryBtn.textContent = "Try Again";
retryBtn.style.marginTop = "1em";
retryBtn.style.padding = "0.6em 1.2em";
retryBtn.style.border = "none";
retryBtn.style.borderRadius = "8px";
retryBtn.style.cursor = "pointer";
retryBtn.style.background = "#00ffff";
retryBtn.style.color = "#000";
retryBtn.style.fontWeight = "bold";
retryBtn.addEventListener("click", () => {
  gameOverModal.style.display = "none";
  localStorage.removeItem("blanco_save");
  init(false); // resets grid and next pieces
});

gameOverModal.appendChild(gameOverTitle);
gameOverModal.appendChild(retryBtn);
document.body.appendChild(gameOverModal);

/* --- Shapes --- */
const SHAPES = [
  [[1]], [[1,1]], [[1,1,1]], [[1,1],[1,1]],
  [[1,1,1],[0,1,0]], [[1,0],[1,1]], [[1,1,0],[0,1,1]], 
  [[1],[1],[1]], [[1,1,1,1]],
  [[1,1,1,1,1]], [[1,1,1],[1,0,0]], [[1,1,1],[0,0,1]], [[1,1,0],[0,1,0]]
];

// Rare full row / column clears
const RARE_SHAPES = [
  Array(gridSize).fill([1]), // full column
  [Array(gridSize).fill(1)]  // full row
];

function randShape() {
  const chance = Math.random();
  if (chance < 0.05) { // 5% chance for rare piece
    return JSON.parse(JSON.stringify(RARE_SHAPES[Math.floor(Math.random() * RARE_SHAPES.length)]));
  }
  return JSON.parse(JSON.stringify(SHAPES[Math.floor(Math.random() * SHAPES.length)]));
}

/* --- Save & Load --- */
function saveGame() {
  const saveData = {
    grid: grid.map(row => row.map(c => c.filled)),
    nextPieces,
    score,
    highscore
  };
  localStorage.setItem("blanco_save", JSON.stringify(saveData));
}

function loadGame() {
  const saveData = JSON.parse(localStorage.getItem("blanco_save"));
  if (!saveData) return false;

  grid = [];
  gridEl.innerHTML = "";
  gridEl.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
  gridEl.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;

  for (let r = 0; r < gridSize; r++) {
    grid[r] = [];
    for (let c = 0; c < gridSize; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      if (saveData.grid[r][c]) {
        const tile = document.createElement("div");
        tile.className = "tile";
        cell.appendChild(tile);
      }
      gridEl.appendChild(cell);
      grid[r][c] = { filled: saveData.grid[r][c], el: cell };
    }
  }

  nextPieces = saveData.nextPieces;
  score = saveData.score;
  highscore = saveData.highscore;
  updateScore();
  renderNext();

  // Clear any full rows/columns immediately on load
  clearFullInstant();

  return true;
}

/* --- Init --- */
function init(loadSaved = true) {
  if (loadSaved && loadGame()) return;

  score = 0;
  grid = [];
  gridEl.innerHTML = "";
  gridEl.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
  gridEl.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;

  for (let r = 0; r < gridSize; r++) {
    grid[r] = [];
    for (let c = 0; c < gridSize; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      gridEl.appendChild(cell);
      grid[r][c] = { filled: false, el: cell };
    }
  }

  nextPieces = [randShape(), randShape(), randShape()];
  renderNext();
  updateScore();
}

/* --- Rendering --- */
function renderNext() {
  nextEl.innerHTML = "";
  nextPieces.forEach((shape, i) => {
    if (!shape) return;
    const piece = document.createElement("div");
    piece.className = "piece";
    piece.style.gridTemplateColumns = `repeat(${shape[0].length}, 6vw)`;
    piece.style.gridTemplateRows = `repeat(${shape.length}, 6vw)`;
    const isRare = shape.length === gridSize || shape[0].length === gridSize;
    shape.forEach(row => {
      row.forEach(cell => {
        const pc = document.createElement("div");
        pc.className = "piece-cell";
        if (cell && isRare) pc.classList.add("rare");
        pc.style.opacity = cell ? 1 : 0;
        piece.appendChild(pc);
      });
    });
    piece.addEventListener("touchstart", e => startDrag(e, shape, i, piece));
    nextEl.appendChild(piece);
  });
}

/* --- Dragging --- */
let dragging = null;
let ghostPiece = null;
let offsetX = 0;
let offsetY = 0;

function startDrag(e, shape, index, pieceEl) {
  e.preventDefault();
  playSound(toggleSound);
  const touch = e.touches[0];
  const rect = pieceEl.getBoundingClientRect();
  offsetX = touch.clientX - rect.left;
  offsetY = touch.clientY - rect.top;
  dragging = { shape, index, pieceEl };
  ghostPiece = pieceEl.cloneNode(true);
  ghostPiece.classList.add("dragging");
  ghostPiece.style.position = "fixed";
  ghostPiece.style.pointerEvents = "none";
  ghostPiece.style.zIndex = 9999;
  ghostPiece.style.opacity = 0.9;
  ghostPiece.style.left = "0";
  ghostPiece.style.top = "0";
  ghostPiece.style.transition = "transform 0.12s ease-out";
  document.body.appendChild(ghostPiece);
  updateGhostPosition(touch);
  document.addEventListener("touchmove", dragMove, { passive: false });
  document.addEventListener("touchend", dragEnd);
}

function dragMove(e) {
  e.preventDefault();
  const touch = e.touches[0];
  updateGhostPosition(touch);
  const adjustedY = touch.clientY - 70;
  const target = document.elementFromPoint(touch.clientX, adjustedY);
  if (!target || !target.classList.contains("cell")) return;
  highlightPlacement(target, dragging.shape);
}

function dragEnd(e) {
  if (ghostPiece) ghostPiece.remove();
  const touch = e.changedTouches[0];
  const adjustedY = touch.clientY - 70;
  const target = document.elementFromPoint(touch.clientX, adjustedY);
  clearHighlights();
  if (target && target.classList.contains("cell")) {
    const index = Array.from(gridEl.children).indexOf(target);
    const r = Math.floor(index / gridSize);
    const c = index % gridSize;
    if (canPlace(dragging.shape, r, c)) {
      placeShape(dragging.shape, r, c);
      nextPieces[dragging.index] = null;
      playSound(placeSound);
      if (nextPieces.every(p => p === null)) {
        nextPieces = [randShape(), randShape(), randShape()];
      }
      renderNext();
      saveGame();
      checkGameOver();
    }
  }
  dragging = null;
  document.removeEventListener("touchmove", dragMove);
  document.removeEventListener("touchend", dragEnd);
}

function updateGhostPosition(touch) {
  const liftAmount = 70;
  const x = touch.clientX - offsetX;
  const y = touch.clientY - offsetY - liftAmount;
  ghostPiece.style.transform = `translate(${x}px, ${y}px) scale(1.15)`;
}

/* --- Placement & Logic --- */
function highlightPlacement(cell, shape) {
  clearHighlights();
  const index = Array.from(gridEl.children).indexOf(cell);
  const r = Math.floor(index / gridSize);
  const c = index % gridSize;
  if (!canPlace(shape, r, c)) return;
  for (let i = 0; i < shape.length; i++) {
    for (let j = 0; j < shape[0].length; j++) {
      if (shape[i][j] && grid[r + i] && grid[r + i][c + j]) {
        grid[r + i][c + j].el.style.background = "var(--fg)";
      }
    }
  }
}

function clearHighlights() {
  grid.forEach(row =>
    row.forEach(cell => {
      if (!cell.filled) cell.el.style.background = "var(--cell)";
    })
  );
}

function canPlace(shape, r, c) {
  for (let i = 0; i < shape.length; i++) {
    for (let j = 0; j < shape[0].length; j++) {
      if (shape[i][j]) {
        if (!grid[r + i] || !grid[r + i][c + j] || grid[r + i][c + j].filled)
          return false;
      }
    }
  }
  return true;
}

function placeShape(shape, r, c) {
  if (!canPlace(shape, r, c)) return;
  const isRare = shape.length === gridSize || shape[0].length === gridSize;
  shape.forEach((row, i) => {
    row.forEach((val, j) => {
      if (val) {
        const cell = grid[r + i][c + j];
        cell.filled = true;
        const tile = document.createElement("div");
        tile.className = "tile";
        if (isRare) tile.classList.add("rare");
        cell.el.appendChild(tile);
      }
    });
  });
  score += shape.flat().filter(v => v === 1).length * 2;
  if (isRare) {
    playSound(clearSound);
    clearAll();
  } else {
    checkClear();
  }
  updateScore();
  saveGame();
}

/* --- Clear Logic --- */
function clearAll() {
  grid.forEach(row =>
    row.forEach(cell => {
      if (cell.filled) {
        cell.el.classList.add("clear");
        setTimeout(() => resetCell(cell), 500);
      }
    })
  );
}

function checkClear() {
  let fullRows = [], fullCols = [];
  for (let r = 0; r < gridSize; r++) {
    if (grid[r].every(c => c.filled)) fullRows.push(r);
  }
  for (let c = 0; c < gridSize; c++) {
    if (grid.every(r => r[c].filled)) fullCols.push(c);
  }
  if (fullRows.length || fullCols.length) {
    playSound(clearSound);
    score += 100 * (fullRows.length + fullCols.length);
    fullRows.forEach(r =>
      grid[r].forEach(c => {
        c.el.classList.add("clear");
        setTimeout(() => resetCell(c), 500);
      })
    );
    fullCols.forEach(c =>
      grid.forEach(r => {
        r[c].el.classList.add("clear");
        setTimeout(() => resetCell(r[c]), 500);
      })
    );
  }
}

/* --- Clear Full Rows Instantly on Load --- */
function clearFullInstant() {
  for (let r = 0; r < gridSize; r++) {
    if (grid[r].every(c => c.filled)) {
      grid[r].forEach(c => resetCell(c));
    }
  }
  for (let c = 0; c < gridSize; c++) {
    if (grid.every(r => r[c].filled)) {
      grid.forEach(r => resetCell(r[c]));
    }
  }
}

/* --- Game Over Detection --- */
function checkGameOver() {
  for (let shape of nextPieces) {
    if (!shape) continue;
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (canPlace(shape, r, c)) return; // still playable
      }
    }
  }

  // No moves left
  playSound(gameOverSound);

  // Show modal without clearing blocks
  setTimeout(() => {
    gameOverModal.style.display = "block";
    gameOverModal.style.animation = "fadeIn 0.3s ease";
  }, 500);
}

/* --- Utility --- */
function resetCell(cell) {
  cell.filled = false;
  cell.el.classList.remove("clear");
  cell.el.innerHTML = "";
  cell.el.style.background = "var(--cell)";
}

function updateScore() {
  scoreEl.textContent = score;
  if (score > highscore) {
    highscore = score;
    localStorage.setItem("blanco_high", score);
  }
  highEl.textContent = highscore;
}

/* --- Theme Toggle --- */
themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("light");
  themeBtn.textContent = document.body.classList.contains("light") ? "Dark" : "Light";
});

/* --- Music --- */
function playMusic() {
  bgMusic.play().catch(err => console.log("Music playback blocked:", err));
}

window.addEventListener("touchstart", playMusic, { once: true });
window.addEventListener("click", playMusic, { once: true });

newBtn.addEventListener("click", () => {
  localStorage.removeItem("blanco_save");
  init(false);
  playMusic();
});

init();
