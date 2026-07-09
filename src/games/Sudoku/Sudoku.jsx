import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import { generateSudoku, isValidMove } from '../../utils/sudokuGenerator';
import sound from '../../utils/sound';
import { 
  ArrowLeft, RotateCcw, HelpCircle, Eye, EyeOff, 
  Trash2, Undo2, Redo2, Edit3, CheckSquare, Heart 
} from 'lucide-react';
import confetti from 'canvas-confetti';

const Sudoku = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  // --- Core Game State ---
  const [board, setBoard] = useState(Array(9).fill(null).map(() => Array(9).fill(0)));
  const [initialBoard, setInitialBoard] = useState(Array(9).fill(null).map(() => Array(9).fill(false)));
  const [solution, setSolution] = useState(Array(9).fill(null).map(() => Array(9).fill(0)));
  const [pencilMarks, setPencilMarks] = useState(Array(9).fill(null).map(() => Array(9).fill(null).map(() => [])));
  
  const [selectedCell, setSelectedCell] = useState(null);
  const [difficulty, setDifficulty] = useState('easy');
  const [timer, setTimer] = useState(0);
  const [lives, setLives] = useState(3);
  const [isPencilMode, setIsPencilMode] = useState(false);
  const [isAutoCheck, setIsAutoCheck] = useState(true);
  
  // Navigation / Control States
  const [isPaused, setIsPaused] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [victory, setVictory] = useState(false);
  const [hasSavedGame, setHasSavedGame] = useState(false);
  const [reward, setReward] = useState(null);

  // Undo / Redo Stacks
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const timerRef = useRef(null);

  // Check for saved game on mount
  useEffect(() => {
    const saved = localStorage.getItem('sudoku_save_state');
    if (saved) {
      setHasSavedGame(true);
    }
  }, []);

  // Timer Effect
  useEffect(() => {
    if (isStarted && !isPaused && !gameOver && !victory) {
      timerRef.current = setInterval(() => {
        setTimer((t) => t + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isStarted, isPaused, gameOver, victory]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!selectedCell || isPaused || gameOver || victory) return;

      const { row, col } = selectedCell;

      if (e.key === 'ArrowUp' && row > 0) {
        setSelectedCell({ row: row - 1, col });
        sound.playTone(300, 'sine', 0.05, 0.05);
      } else if (e.key === 'ArrowDown' && row < 8) {
        setSelectedCell({ row: row + 1, col });
        sound.playTone(300, 'sine', 0.05, 0.05);
      } else if (e.key === 'ArrowLeft' && col > 0) {
        setSelectedCell({ row, col: col - 1 });
        sound.playTone(300, 'sine', 0.05, 0.05);
      } else if (e.key === 'ArrowRight' && col < 8) {
        setSelectedCell({ row, col: col + 1 });
        sound.playTone(300, 'sine', 0.05, 0.05);
      } else if (e.key >= '1' && e.key <= '9') {
        handleInput(parseInt(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleClearCell();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCell, board, isPencilMode, initialBoard, lives, isPaused, gameOver, victory]);

  // Auto-save game state when board or stats change
  useEffect(() => {
    if (isStarted && !gameOver && !victory) {
      const stateToSave = {
        board,
        initialBoard,
        solution,
        pencilMarks,
        timer,
        lives,
        difficulty,
        isPencilMode,
        isAutoCheck
      };
      localStorage.setItem('sudoku_save_state', JSON.stringify(stateToSave));
    }
  }, [board, pencilMarks, timer, lives, isStarted, gameOver, victory]);

  const startNewGame = (diff = difficulty) => {
    const { puzzle, solution: sol } = generateSudoku(diff);
    
    // Set board states
    setBoard(puzzle);
    setSolution(sol);
    
    const initials = puzzle.map(row => row.map(cell => cell !== 0));
    setInitialBoard(initials);
    
    // Clear marks
    setPencilMarks(Array(9).fill(null).map(() => Array(9).fill(null).map(() => [])));
    
    // Stats reset
    setTimer(0);
    setLives(3);
    setSelectedCell(null);
    setUndoStack([]);
    setRedoStack([]);
    setDifficulty(diff);
    setIsStarted(true);
    setGameOver(false);
    setVictory(false);
    setIsPaused(false);
    setReward(null);
    setHasSavedGame(false);
    
    localStorage.removeItem('sudoku_save_state');
    sound.playLevelUp();
  };

  const resumeSavedGame = () => {
    const saved = localStorage.getItem('sudoku_save_state');
    if (!saved) return;

    try {
      const state = JSON.parse(saved);
      setBoard(state.board);
      setInitialBoard(state.initialBoard);
      setSolution(state.solution);
      setPencilMarks(state.pencilMarks);
      setTimer(state.timer);
      setLives(state.lives);
      setDifficulty(state.difficulty);
      setIsPencilMode(state.isPencilMode);
      setIsAutoCheck(state.isAutoCheck);

      setIsStarted(true);
      setGameOver(false);
      setVictory(false);
      setIsPaused(false);
      setHasSavedGame(false);
      
      sound.playLevelUp();
    } catch (e) {
      console.error("Error loading saved game", e);
      startNewGame();
    }
  };

  const handleCellSelect = (row, col) => {
    if (isPaused || gameOver || victory) return;
    if (!isStarted) setIsStarted(true);
    setSelectedCell({ row, col });
    sound.playClick();
  };

  const saveToUndo = (currentBoard, currentPencil) => {
    setUndoStack((prev) => [...prev, {
      board: currentBoard.map(row => [...row]),
      pencilMarks: currentPencil.map(row => row.map(cell => [...cell]))
    }]);
    setRedoStack([]); // Clear redo
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || isPaused || gameOver || victory) return;
    
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    
    // Push current to redo
    setRedoStack((stack) => [...stack, {
      board: board.map(row => [...row]),
      pencilMarks: pencilMarks.map(row => row.map(cell => [...cell]))
    }]);

    setBoard(prev.board);
    setPencilMarks(prev.pencilMarks);
    sound.playTone(300, 'sine', 0.1, 0.1);
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || isPaused || gameOver || victory) return;

    const next = redoStack[redoStack.length - 1];
    setRedoStack((stack) => stack.slice(0, -1));

    // Push current to undo
    setUndoStack((stack) => [...stack, {
      board: board.map(row => [...row]),
      pencilMarks: pencilMarks.map(row => row.map(cell => [...cell]))
    }]);

    setBoard(next.board);
    setPencilMarks(next.pencilMarks);
    sound.playTone(350, 'sine', 0.1, 0.1);
  };

  const handleInput = (val) => {
    if (!selectedCell || isPaused || gameOver || victory) return;
    const { row, col } = selectedCell;

    // Cannot edit initial clues
    if (initialBoard[row][col]) return;

    saveToUndo(board, pencilMarks);

    if (isPencilMode) {
      // Toggle pencil marks
      const newPencil = pencilMarks.map(row => row.map(cell => [...cell]));
      const cellMarks = newPencil[row][col];
      
      if (cellMarks.includes(val)) {
        newPencil[row][col] = cellMarks.filter(v => v !== val);
      } else {
        newPencil[row][col] = [...cellMarks, val].sort();
      }
      setPencilMarks(newPencil);
      sound.playTone(500, 'sine', 0.08, 0.1);
    } else {
      // Direct number fill
      const newBoard = board.map(row => [...row]);
      newBoard[row][col] = val;

      // Clear pencil marks for that cell
      const newPencil = pencilMarks.map(row => row.map(cell => [...cell]));
      newPencil[row][col] = [];
      setPencilMarks(newPencil);

      setBoard(newBoard);
      sound.playTone(450, 'sine', 0.08, 0.15);

      // Validate move (mistake checking)
      const correctVal = solution[row][col];
      if (val !== correctVal) {
        // Mistake!
        if (isAutoCheck) {
          sound.playFailure();
          const newLives = lives - 1;
          setLives(newLives);
          
          if (newLives <= 0) {
            handleGameOver();
          }
        }
      } else {
        // Success insert, check if solved
        checkSolved(newBoard);
      }
    }
  };

  const handleClearCell = () => {
    if (!selectedCell || isPaused || gameOver || victory) return;
    const { row, col } = selectedCell;

    if (initialBoard[row][col]) return;

    saveToUndo(board, pencilMarks);

    const newBoard = board.map(row => [...row]);
    newBoard[row][col] = 0;
    setBoard(newBoard);

    const newPencil = pencilMarks.map(row => row.map(cell => [...cell]));
    newPencil[row][col] = [];
    setPencilMarks(newPencil);

    sound.playTone(250, 'triangle', 0.1, 0.1);
  };

  const handleHint = () => {
    if (!selectedCell || isPaused || gameOver || victory) return;
    const { row, col } = selectedCell;

    if (initialBoard[row][col]) return;

    // Fill correct answer
    saveToUndo(board, pencilMarks);

    const correctVal = solution[row][col];
    const newBoard = board.map(row => [...row]);
    newBoard[row][col] = correctVal;

    const newPencil = pencilMarks.map(row => row.map(cell => [...cell]));
    newPencil[row][col] = [];

    setBoard(newBoard);
    setPencilMarks(newPencil);
    sound.playSuccess();

    // Take away 1 life as a cost? Or just let it be a help. Let's just help.
    checkSolved(newBoard);
  };

  const checkSolved = (currentBoard) => {
    // Check if grid is full and matches solution
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (currentBoard[r][c] !== solution[r][c]) {
          return; // Not solved
        }
      }
    }
    handleVictory();
  };

  const handleVictory = () => {
    setVictory(true);
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    sound.playLevelUp();
    localStorage.removeItem('sudoku_save_state');

    // Calculate score
    // Easy: ~300 base, Medium: ~600 base, Hard: ~1000 base. Minus time.
    const diffMultiplier = difficulty === 'hard' ? 1000 : difficulty === 'medium' ? 600 : 300;
    const timePenalty = Math.floor(timer / 4);
    const finalScore = Math.max(50, diffMultiplier - timePenalty);

    // Save score session
    const rewards = addGameSession('Sudoku', {
      score: finalScore,
      timeSeconds: timer,
      moves: 81, // Dummy moves count
      difficulty: difficulty,
      won: true
    });
    setReward(rewards);
  };

  const handleGameOver = () => {
    setGameOver(true);
    sound.playGameOver();
    localStorage.removeItem('sudoku_save_state');
  };

  const formatTime = (secs) => {
    const minutes = Math.floor(secs / 60);
    const seconds = secs % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // Helper to determine active cell highlights
  const isCellHighlighted = (r, c) => {
    if (!selectedCell) return false;
    const { row, col } = selectedCell;
    
    // Exact match
    if (row === r && col === c) return false;

    // Row, Column, or 3x3 block check
    const inRow = row === r;
    const inCol = col === c;
    const inBlock = Math.floor(row / 3) === Math.floor(r / 3) && Math.floor(col / 3) === Math.floor(c / 3);

    return inRow || inCol || inBlock;
  };

  const hasSameNumber = (r, c) => {
    if (!selectedCell) return false;
    const val = board[selectedCell.row][selectedCell.col];
    if (val === 0) return false;
    return board[r][c] === val && (selectedCell.row !== r || selectedCell.col !== c);
  };

  return (
    <div className="game-container animate-fade-in">
      
      {/* Header */}
      <div className="game-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="icon-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={16} />
          </button>
          <h2 style={{ fontSize: '24px', margin: 0 }}>Sudoku Master</h2>
        </div>

        {/* Difficulty Selector */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className={`btn ${difficulty === 'easy' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => startNewGame('easy')}>Easy</button>
          <button className={`btn ${difficulty === 'medium' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => startNewGame('medium')}>Medium</button>
          <button className={`btn ${difficulty === 'hard' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => startNewGame('hard')}>Hard</button>
        </div>
      </div>

      {/* Save Game Loader */}
      {hasSavedGame && !isStarted && (
        <div className="glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderColor: 'var(--color-primary)', background: 'rgba(139, 92, 246, 0.05)' }}>
          <div>
            <h4 style={{ fontSize: '15px', color: 'var(--text-primary)', margin: 0 }}>Found Unfinished Game</h4>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>You have a saved {difficulty} puzzle. Would you like to resume it?</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-primary" onClick={resumeSavedGame}>Resume</button>
            <button className="btn btn-secondary" onClick={() => startNewGame()}>New Game</button>
          </div>
        </div>
      )}

      {/* Stats Board */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="game-stat-card">
            <Heart size={16} fill="var(--color-danger)" style={{ color: 'var(--color-danger)' }} />
            <span>Lives:</span>
            <strong style={{ color: lives === 1 ? 'var(--color-danger)' : 'inherit' }}>{lives} / 3</strong>
          </div>
          <div className="game-stat-card">
            <span>Time:</span>
            <strong>{formatTime(timer)}</strong>
          </div>
          <div className="game-stat-card">
            <span style={{ textTransform: 'capitalize' }}>Diff: {difficulty}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className={`btn ${isAutoCheck ? 'btn-success' : 'btn-secondary'}`} onClick={() => setIsAutoCheck(!isAutoCheck)} style={{ padding: '8px 12px', fontSize: '13px' }}>
            {isAutoCheck ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>Auto-Check</span>
          </button>
          <button className="btn btn-secondary" onClick={() => setIsPaused(!isPaused)} disabled={!isStarted || gameOver || victory} style={{ padding: '8px 12px' }}>
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>
          <button className="btn btn-secondary" onClick={() => startNewGame()} style={{ padding: '8px 12px' }}>
            <RotateCcw size={14} />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Gameboard wrapper */}
      <div className="sudoku-container">
        <div className="glass-panel" style={{ padding: '16px', position: 'relative' }}>
          
          {/* Cover for Paused/Not Started States */}
          {!isStarted && !hasSavedGame && (
            <div className="modal-overlay" style={{ position: 'absolute', background: 'rgba(10, 13, 22, 0.95)', zIndex: 10, borderRadius: 'var(--border-radius-md)' }}>
              <div style={{ textAlign: 'center' }}>
                <h3 style={{ fontSize: '24px', marginBottom: '16px' }}>Ready to Train?</h3>
                <button className="btn btn-primary" onClick={() => startNewGame()}>Start Game</button>
              </div>
            </div>
          )}

          {isPaused && (
            <div className="modal-overlay" style={{ position: 'absolute', background: 'rgba(10, 13, 22, 0.95)', zIndex: 10, borderRadius: 'var(--border-radius-md)' }}>
              <div style={{ textAlign: 'center' }}>
                <h3 style={{ fontSize: '28px', marginBottom: '16px' }}>Game Paused</h3>
                <button className="btn btn-primary" onClick={() => setIsPaused(false)}>Resume Game</button>
              </div>
            </div>
          )}

          {/* 9x9 Sudoku Grid */}
          <div className="sudoku-grid">
            {board.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const isSelected = selectedCell?.row === rIdx && selectedCell?.col === cIdx;
                const isRelated = isCellHighlighted(rIdx, cIdx);
                const isNumberMatch = hasSameNumber(rIdx, cIdx);
                const isInitial = initialBoard[rIdx][cIdx];
                const isWrong = isAutoCheck && cell !== 0 && cell !== solution[rIdx][cIdx];

                // Borders for 3x3 block separation
                const isRightThick = cIdx === 2 || cIdx === 5;
                const isBottomThick = rIdx === 2 || rIdx === 5;

                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    onClick={() => handleCellSelect(rIdx, cIdx)}
                    className={`sudoku-cell 
                      ${isSelected ? 'selected' : ''} 
                      ${isRelated ? 'highlighted-related' : ''} 
                      ${isNumberMatch ? 'highlighted-number' : ''}
                      ${isInitial ? 'initial' : 'user-filled'}
                      ${isWrong ? 'wrong' : ''}
                      ${isRightThick ? 'border-right-thick' : ''}
                      ${isBottomThick ? 'border-bottom-thick' : ''}
                    `}
                  >
                    {cell !== 0 ? (
                      cell
                    ) : (
                      // Render Pencil Marks
                      <div className="pencil-grid">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                          <div key={num} className="pencil-digit">
                            {pencilMarks[rIdx][cIdx].includes(num) ? num : ''}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Action Toolbar (Undo, Redo, Eraser, Pencil, Hint) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="icon-btn" onClick={handleUndo} disabled={undoStack.length === 0} title="Undo">
                <Undo2 size={18} />
              </button>
              <button className="icon-btn" onClick={handleRedo} disabled={redoStack.length === 0} title="Redo">
                <Redo2 size={18} />
              </button>
              <button className="icon-btn" onClick={handleClearCell} disabled={!selectedCell} title="Clear Cell">
                <Trash2 size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className={`btn ${isPencilMode ? 'btn-primary' : 'btn-secondary'}`} 
                onClick={() => setIsPencilMode(!isPencilMode)}
                style={{ padding: '8px 16px', fontSize: '13px' }}
              >
                <Edit3 size={14} />
                <span>Pencil {isPencilMode ? 'ON' : 'OFF'}</span>
              </button>
              <button 
                className="btn btn-outline" 
                onClick={handleHint}
                disabled={!selectedCell}
                style={{ padding: '8px 16px', fontSize: '13px' }}
              >
                <HelpCircle size={14} />
                <span>Reveal Cell</span>
              </button>
            </div>
          </div>

          {/* Input Pad (1-9) */}
          <div className="sudoku-input-pad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button
                key={num}
                onClick={() => handleInput(num)}
                className="sudoku-pad-btn"
              >
                {num}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Victory Modal */}
      {victory && (
        <div className="modal-overlay">
          <div className="modal-content text-center animate-pop" style={{ textAlign: 'center' }}>
            <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>🏆</span>
            <h2 style={{ fontSize: '28px', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Sudoku Solved!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
              Great job! You finished the <strong style={{ color: 'var(--text-primary)' }}>{difficulty}</strong> puzzle in <strong style={{ color: 'var(--text-primary)' }}>{formatTime(timer)}</strong>!
            </p>

            <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', padding: '16px', borderRadius: 'var(--border-radius-sm)', marginBottom: '24px' }}>
              <h4 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>REWARDS EARNED</h4>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '24px' }}>
                <div>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>XP</span>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-primary)' }}>+{reward?.xpEarned || 0}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Coins</span>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-warning)' }}>+{reward?.coinsEarned || 0}</div>
                </div>
              </div>
              {reward?.challengeCompleted && (
                <div style={{ fontSize: '12px', color: 'var(--color-success)', fontWeight: 600, marginTop: '8px' }}>
                  🎉 Daily Challenge Completed!
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => startNewGame()}>Play Again</button>
              <button className="btn btn-secondary" onClick={() => navigate('/')}>Dashboard</button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameOver && (
        <div className="modal-overlay">
          <div className="modal-content text-center animate-pop" style={{ textAlign: 'center' }}>
            <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>💀</span>
            <h2 style={{ fontSize: '28px', color: 'var(--color-danger)', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Game Over</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
              You made 3 mistakes and ran out of lives. Keep practicing!
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => startNewGame()}>Try Again</button>
              <button className="btn btn-secondary" onClick={() => navigate('/')}>Dashboard</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Sudoku;
