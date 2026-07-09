// Sudoku Generator and Solver Utilities
// Uses a seed solved board and scrambles it to produce valid, solvable boards instantly.

const SEED_BOARD = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9]
];

// Helper to scramble the board
const scramble = (board) => {
  const newBoard = board.map(row => [...row]);

  // 1. Swap number mappings (e.g. swap all 1s and 9s)
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  // Shuffle numbers array
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = newBoard[r][c];
      newBoard[r][c] = numbers[val - 1];
    }
  }

  // 2. Swap rows within blocks (0-2, 3-5, 6-8)
  for (let block = 0; block < 3; block++) {
    const r1 = block * 3 + Math.floor(Math.random() * 3);
    let r2 = block * 3 + Math.floor(Math.random() * 3);
    while (r1 === r2) {
      r2 = block * 3 + Math.floor(Math.random() * 3);
    }
    // Swap rows r1 and r2
    [newBoard[r1], newBoard[r2]] = [newBoard[r2], newBoard[r1]];
  }

  // 3. Swap columns within blocks
  for (let block = 0; block < 3; block++) {
    const c1 = block * 3 + Math.floor(Math.random() * 3);
    let c2 = block * 3 + Math.floor(Math.random() * 3);
    while (c1 === c2) {
      c2 = block * 3 + Math.floor(Math.random() * 3);
    }
    // Swap columns c1 and c2
    for (let r = 0; r < 9; r++) {
      const temp = newBoard[r][c1];
      newBoard[r][c1] = newBoard[r][c2];
      newBoard[r][c2] = temp;
    }
  }

  return newBoard;
};

// Generate Sudoku
// Difficulty: 'easy' (45 clues), 'medium' (35 clues), 'hard' (26 clues)
export const generateSudoku = (difficulty = 'easy') => {
  const solved = scramble(SEED_BOARD);
  const puzzle = solved.map(row => [...row]);

  let cluesToRemove = 0;
  if (difficulty === 'easy') {
    cluesToRemove = 81 - 45; // remove 36
  } else if (difficulty === 'medium') {
    cluesToRemove = 81 - 35; // remove 46
  } else {
    cluesToRemove = 81 - 25; // remove 56
  }

  let count = 0;
  while (count < cluesToRemove) {
    const r = Math.floor(Math.random() * 9);
    const c = Math.floor(Math.random() * 9);

    if (puzzle[r][c] !== 0) {
      puzzle[r][c] = 0;
      count++;
    }
  }

  return {
    puzzle,
    solution: solved
  };
};

// Check if a move is valid under standard Sudoku rules
export const isValidMove = (board, row, col, val) => {
  // Check row
  for (let c = 0; c < 9; c++) {
    if (c !== col && board[row][c] === val) return false;
  }

  // Check column
  for (let r = 0; r < 9; r++) {
    if (r !== row && board[r][col] === val) return false;
  }

  // Check 3x3 block
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let r = startRow; r < startRow + 3; r++) {
    for (let c = startCol; c < startCol + 3; c++) {
      if ((r !== row || c !== col) && board[r][c] === val) return false;
    }
  }

  return true;
};
