const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const nextCanvas = document.getElementById('next-piece');
const nextContext = nextCanvas.getContext('2d');
const gameOverModal = document.getElementById('game-over-modal');
const restartButton = document.getElementById('restart-button');

const ROW = 20;
const COL = 12;
const SQ = 30; // Square size - Increased Size
const VACANT = '#101010'; // color of an empty square

canvas.width = COL * SQ;
canvas.height = ROW * SQ;

// The Tetrominoes
const Z = [
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    [[0, 0, 1], [0, 1, 1], [0, 1, 0]]
];
const S = [
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 1], [0, 0, 1]]
];
const T = [
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 1], [0, 1, 0]],
    [[0, 0, 0], [1, 1, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 1, 0], [0, 1, 0]]
];
const O = [[[1, 1], [1, 1]]];
const L = [
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 0], [0, 1, 1]],
    [[0, 0, 0], [1, 1, 1], [1, 0, 0]],
    [[1, 1, 0], [0, 1, 0], [0, 1, 0]]
];
const I = [
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]]
];
const J = [
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 1], [0, 1, 0], [0, 1, 0]],
    [[0, 0, 0], [1, 1, 1], [0, 0, 1]],
    [[0, 1, 0], [0, 1, 0], [1, 1, 0]]
];
const PIECES = [
    [Z, "red"], [S, "green"], [T, "yellow"], [O, "blue"], 
    [L, "purple"], [I, "cyan"], [J, "orange"]
];

let board;
let p, nextP;
let score;
let gameOver;
let dropStart;
let animationId;

// Draw a square
function drawSquare(ctx, x, y, color, size) {
    ctx.fillStyle = color;
    ctx.fillRect(x * size, y * size, size, size);
    ctx.strokeStyle = '#282828';
    ctx.strokeRect(x * size, y * size, size, size);
}

// The Piece object
function Piece(tetromino, color) {
    this.tetromino = tetromino;
    this.color = color;
    this.tetrominoN = 0;
    this.activeTetromino = this.tetromino[this.tetrominoN];
    this.x = Math.floor(Math.random() * (COL - 4));
    this.y = -2;
}

Piece.prototype.fill = function(color) {
    for (let r = 0; r < this.activeTetromino.length; r++) {
        for (let c = 0; c < this.activeTetromino.length; c++) {
            if (this.activeTetromino[r][c]) {
                drawSquare(context, this.x + c, this.y + r, color, SQ);
            }
        }
    }
};

Piece.prototype.draw = function() { this.fill(this.color); };
Piece.prototype.unDraw = function() { this.fill(VACANT); };

Piece.prototype.moveDown = function() {
    if (!this.collision(0, 1, this.activeTetromino)) {
        this.unDraw();
        this.y++;
        this.draw();
    } else {
        this.lock();
        p = nextP;
        nextP = randomPiece();
        drawNextPiece();
    }
};

Piece.prototype.moveRight = function() {
    if (!this.collision(1, 0, this.activeTetromino)) {
        this.unDraw();
        this.x++;
        this.draw();
    }
};

Piece.prototype.moveLeft = function() {
    if (!this.collision(-1, 0, this.activeTetromino)) {
        this.unDraw();
        this.x--;
        this.draw();
    }
};

Piece.prototype.rotate = function() {
    let nextPattern = this.tetromino[(this.tetrominoN + 1) % this.tetromino.length];
    let kick = 0;
    if (this.collision(0, 0, nextPattern)) {
        kick = this.x > COL / 2 ? -1 : 1;
    }
    if (!this.collision(kick, 0, nextPattern)) {
        this.unDraw();
        this.x += kick;
        this.tetrominoN = (this.tetrominoN + 1) % this.tetromino.length;
        this.activeTetromino = this.tetromino[this.tetrominoN];
        this.draw();
    }
};

Piece.prototype.lock = function() {
    for (let r = 0; r < this.activeTetromino.length; r++) {
        for (let c = 0; c < this.activeTetromino.length; c++) {
            if (!this.activeTetromino[r][c]) continue;
            if (this.y + r < 0) {
                endGame();
                return;
            }
            board[this.y + r][this.x + c] = this.color;
        }
    }
    let rowsCleared = 0;
    for (let r = 0; r < ROW; r++) {
        let isRowFull = true;
        for (let c = 0; c < COL; c++) {
            isRowFull = isRowFull && (board[r][c] != VACANT);
        }
        if (isRowFull) {
            rowsCleared++;
            for (let y = r; y > 1; y--) {
                board[y] = [...board[y-1]];
            }
            board[0] = Array(COL).fill(VACANT);
        }
    }
    if(rowsCleared > 0) {
        score += (10 * rowsCleared) * rowsCleared; // Bonus for multi-line clears
    }
    drawBoard();
    scoreElement.innerHTML = score;
};

Piece.prototype.collision = function(x, y, piece) {
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece.length; c++) {
            if (!piece[r][c]) continue;
            let newX = this.x + c + x;
            let newY = this.y + r + y;
            if (newX < 0 || newX >= COL || newY >= ROW) return true;
            if (newY < 0) continue;
            if (board[newY][newX] != VACANT) return true;
        }
    }
    return false;
};

function randomPiece() {
    let r = Math.floor(Math.random() * PIECES.length);
    return new Piece(PIECES[r][0], PIECES[r][1]);
}

function drawBoard() {
    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            drawSquare(context, c, r, board[r][c], SQ);
        }
    }
}

function drawNextPiece() {
    nextContext.fillStyle = '#101010';
    nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    const piece = nextP.activeTetromino;
    const color = nextP.color;
    const pieceSize = piece.length;
    const x = (nextCanvas.width / SQ - pieceSize) / 2;
    const y = (nextCanvas.height / SQ - pieceSize) / 2;

    for (let r = 0; r < pieceSize; r++) {
        for (let c = 0; c < pieceSize; c++) {
            if (piece[r][c]) {
                drawSquare(nextContext, x + c, y + r, color, SQ);
            }
        }
    }
}

document.addEventListener("keydown", CONTROL);
function CONTROL(event) {
    if (gameOver) return;
    if (event.keyCode == 37) p.moveLeft();
    else if (event.keyCode == 38) p.rotate();
    else if (event.keyCode == 39) p.moveRight();
    else if (event.keyCode == 40) p.moveDown();
    else if (event.keyCode == 32) p.hardDrop(); // Spacebar
}

function drop() {
    let now = Date.now();
    let delta = now - dropStart;
    if (delta > 1000) {
        p.moveDown();
        dropStart = Date.now();
    }
    if (!gameOver) {
        animationId = requestAnimationFrame(drop);
    }
}

function endGame() {
    gameOver = true;
    cancelAnimationFrame(animationId);
    gameOverModal.style.display = 'flex';
}

function resetGame() {
    gameOver = false;
    score = 0;
    board = [];
    for (let r = 0; r < ROW; r++) {
        board[r] = Array(COL).fill(VACANT);
    }
    p = randomPiece();
    nextP = randomPiece();
    drawBoard();
    drawNextPiece();
    scoreElement.innerHTML = score;
    gameOverModal.style.display = 'none';
    dropStart = Date.now();
    drop();
}

restartButton.addEventListener('click', resetGame);

resetGame();
