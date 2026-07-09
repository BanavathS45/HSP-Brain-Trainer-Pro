import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { 
  ArrowLeft, RotateCcw, Eye, EyeOff, HelpCircle, 
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Award 
} from 'lucide-react';
import confetti from 'canvas-confetti';

const Maze = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  // Levels mapping grid size
  const [level, setLevel] = useState('medium'); // easy (9x9), medium (13x13), hard (17x17)
  const [gridSize, setGridSize] = useState(13);
  const [maze, setMaze] = useState([]);
  const [player, setPlayer] = useState({ r: 0, c: 0 });
  const [timer, setTimer] = useState(0);
  const [isStarted, setIsStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [fogOfWar, setFogOfWar] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hintPath, setHintPath] = useState([]);
  
  const [bestTime, setBestTime] = useState(null);
  const [reward, setReward] = useState(null);

  const timerRef = useRef(null);

  // Sync grid size with level
  useEffect(() => {
    const size = level === 'easy' ? 9 : level === 'medium' ? 13 : 17;
    setGridSize(size);
    generateNewMaze(size);
    
    const savedBest = localStorage.getItem(`maze_best_time_${level}`);
    setBestTime(savedBest ? parseInt(savedBest) : null);
  }, [level]);

  // Timer
  useEffect(() => {
    if (isStarted && !gameOver) {
      timerRef.current = setInterval(() => {
        setTimer((t) => t + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isStarted, gameOver]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isStarted || gameOver) return;
      
      let dr = 0;
      let dc = 0;
      let wallIndex = 0; // 0: Top, 1: Right, 2: Bottom, 3: Left

      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        dr = -1;
        wallIndex = 0;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        dc = 1;
        wallIndex = 1;
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        dr = 1;
        wallIndex = 2;
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        dc = -1;
        wallIndex = 3;
      } else {
        return; // ignore other keys
      }

      e.preventDefault();
      movePlayer(dr, dc, wallIndex);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [player, maze, isStarted, gameOver]);

  // DFS Maze Generation
  const generateNewMaze = (size) => {
    // 1. Initialize grid of cells
    const grid = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        row.push({
          r,
          c,
          walls: [true, true, true, true], // Top, Right, Bottom, Left
          visited: false
        });
      }
      grid.push(row);
    }

    // 2. DFS Backtracker
    const stack = [];
    let current = grid[0][0];
    current.visited = true;

    const getNeighbors = (cell) => {
      const { r, c } = cell;
      const neighbors = [];

      if (r > 0 && !grid[r - 1][c].visited) neighbors.push({ cell: grid[r - 1][c], dir: 0 }); // Top
      if (c < size - 1 && !grid[r][c + 1].visited) neighbors.push({ cell: grid[r][c + 1], dir: 1 }); // Right
      if (r < size - 1 && !grid[r + 1][c].visited) neighbors.push({ cell: grid[r + 1][c], dir: 2 }); // Bottom
      if (c > 0 && !grid[r][c - 1].visited) neighbors.push({ cell: grid[r][c - 1], dir: 3 }); // Left

      return neighbors;
    };

    let unvisitedCount = size * size - 1;
    while (unvisitedCount > 0) {
      const neighbors = getNeighbors(current);
      if (neighbors.length > 0) {
        // Choose random neighbor
        const { cell: next, dir } = neighbors[Math.floor(Math.random() * neighbors.length)];
        
        stack.push(current);
        
        // Remove walls
        current.walls[dir] = false;
        const oppositeDir = (dir + 2) % 4;
        next.walls[oppositeDir] = false;
        
        next.visited = true;
        current = next;
        unvisitedCount--;
      } else if (stack.length > 0) {
        current = stack.pop();
      } else {
        break;
      }
    }

    setMaze(grid);
    setPlayer({ r: 0, c: 0 });
    setTimer(0);
    setIsStarted(false);
    setGameOver(false);
    setShowHint(false);
    setHintPath([]);
    setReward(null);
  };

  const movePlayer = (dr, dc, wallIndex) => {
    if (gameOver) return;

    const currentCell = maze[player.r][player.c];
    // Check if there is a wall in that direction
    if (currentCell.walls[wallIndex]) {
      sound.playTone(180, 'sawtooth', 0.08, 0.05); // bounce wall buzz
      return;
    }

    const nextR = player.r + dr;
    const nextC = player.c + dc;

    // Check boundary
    if (nextR >= 0 && nextR < gridSize && nextC >= 0 && nextC < gridSize) {
      setPlayer({ r: nextR, c: nextC });
      sound.playTone(400, 'sine', 0.04, 0.05);

      // Check win condition
      if (nextR === gridSize - 1 && nextC === gridSize - 1) {
        handleWin();
      }
    }
  };

  const handleWin = () => {
    setGameOver(true);
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    sound.playLevelUp();

    // Save best score
    const currentBest = localStorage.getItem(`maze_best_time_${level}`);
    if (!currentBest || timer < parseInt(currentBest)) {
      localStorage.setItem(`maze_best_time_${level}`, timer.toString());
      setBestTime(timer);
    }

    // Submit session
    const rewards = addGameSession('Maze', {
      score: 100, // standard win score
      timeSeconds: timer,
      moves: 0,
      difficulty: level,
      won: true
    });
    setReward(rewards);
  };

  // BFS Pathfinder for Hints
  const calculatePath = () => {
    if (gameOver) return;
    
    sound.playClick();
    
    const queue = [[player]];
    const visited = new Set();
    visited.add(`${player.r},${player.c}`);

    while (queue.length > 0) {
      const path = queue.shift();
      const current = path[path.length - 1];

      if (current.r === gridSize - 1 && current.c === gridSize - 1) {
        // Found exit path!
        setHintPath(path.map(cell => `${cell.r},${cell.c}`));
        setShowHint(true);
        // Hide hint after 2.5 seconds
        setTimeout(() => {
          setShowHint(false);
        }, 2500);
        return;
      }

      // Add neighbors
      const cellData = maze[current.r][current.c];
      const moves = [
        { dr: -1, dc: 0, wallIdx: 0 }, // Top
        { dr: 0, dc: 1, wallIdx: 1 },  // Right
        { dr: 1, dc: 0, wallIdx: 2 },  // Bottom
        { dr: 0, dc: -1, wallIdx: 3 }  // Left
      ];

      moves.forEach(({ dr, dc, wallIdx }) => {
        if (!cellData.walls[wallIdx]) {
          const nr = current.r + dr;
          const nc = current.c + dc;
          const key = `${nr},${nc}`;
          
          if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize && !visited.has(key)) {
            visited.add(key);
            queue.push([...path, { r: nr, c: nc }]);
          }
        }
      });
    }
  };

  const formatTime = (secs) => {
    const minutes = Math.floor(secs / 60);
    const seconds = secs % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // Fog of war check (only show cells within 2 Manhattan distance)
  const isCellVisible = (r, c) => {
    if (!fogOfWar) return true;
    const distance = Math.abs(player.r - r) + Math.abs(player.c - c);
    return distance <= 2;
  };

  const startGame = () => {
    setIsStarted(true);
    sound.playLevelUp();
  };

  return (
    <div className="game-container animate-fade-in">
      
      {/* Header */}
      <div className="game-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="icon-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={16} />
          </button>
          <h2 style={{ fontSize: '24px', margin: 0 }}>Maze Escape</h2>
        </div>

        {/* Level */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className={`btn ${level === 'easy' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => setLevel('easy')}>9x9</button>
          <button className={`btn ${level === 'medium' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => setLevel('medium')}>13x13</button>
          <button className={`btn ${level === 'hard' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => setLevel('hard')}>17x17</button>
        </div>
      </div>

      {/* Info bar */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="game-stat-card">
            <span>Time:</span>
            <strong>{formatTime(timer)}</strong>
          </div>
          {bestTime !== null && (
            <div className="game-stat-card" style={{ color: 'var(--color-warning)' }}>
              <span>Best Time:</span>
              <strong>{formatTime(bestTime)}</strong>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className={`btn ${fogOfWar ? 'btn-success' : 'btn-secondary'}`} onClick={() => setFogOfWar(!fogOfWar)} style={{ padding: '8px 12px', fontSize: '13px' }}>
            {fogOfWar ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>Fog Mode</span>
          </button>

          <button className="btn btn-outline" onClick={calculatePath} disabled={!isStarted || gameOver || showHint} style={{ padding: '8px 12px', fontSize: '13px' }}>
            <HelpCircle size={14} />
            <span>Path Hint</span>
          </button>

          <button className="btn btn-secondary" onClick={() => generateNewMaze(gridSize)} style={{ padding: '8px 12px' }}>
            <RotateCcw size={14} />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Game board body */}
      <div className="game-body glass-panel" style={{ position: 'relative', overflow: 'hidden', padding: '12px' }}>
        
        {!isStarted && (
          <div className="modal-overlay" style={{ position: 'absolute', background: 'rgba(10, 13, 22, 0.95)', zIndex: 10 }}>
            <div style={{ textAlign: 'center' }}>
              <h3 style={{ fontSize: '24px', marginBottom: '16px' }}>Maze Ready</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px', maxWidth: '300px' }}>
                Use Keyboard Arrows/WASD or the touch buttons to navigate to the exit (🏁).
              </p>
              <button className="btn btn-primary" onClick={startGame}>Start Escape</button>
            </div>
          </div>
        )}

        {/* Maze Grid Drawing */}
        <div 
          style={{ 
            display: 'grid', 
            gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
            maxWidth: '460px',
            width: '100%',
            aspectRatio: 1,
            background: 'rgba(0,0,0,0.15)',
            border: '2px solid var(--text-primary)',
            borderRadius: 'var(--border-radius-sm)',
            overflow: 'hidden',
            margin: '0 auto'
          }}
        >
          {maze.map((row, r) =>
            row.map((cell, c) => {
              const isPlayer = player.r === r && player.c === c;
              const isExit = r === gridSize - 1 && c === gridSize - 1;
              const isVisible = isCellVisible(r, c);
              const isOnHintPath = showHint && hintPath.includes(`${r},${c}`);

              return (
                <div
                  key={`${r}-${c}`}
                  style={{
                    aspectRatio: 1,
                    position: 'relative',
                    background: !isVisible 
                      ? '#000' 
                      : isOnHintPath 
                        ? 'rgba(139, 92, 246, 0.3)' 
                        : 'var(--bg-card)',
                    borderTop: (isVisible && cell.walls[0]) ? '2px solid var(--text-primary)' : '2px solid transparent',
                    borderRight: (isVisible && cell.walls[1]) ? '2px solid var(--text-primary)' : '2px solid transparent',
                    borderBottom: (isVisible && cell.walls[2]) ? '2px solid var(--text-primary)' : '2px solid transparent',
                    borderLeft: (isVisible && cell.walls[3]) ? '2px solid var(--text-primary)' : '2px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: gridSize > 13 ? '12px' : '16px',
                    transition: 'background var(--transition-fast)'
                  }}
                >
                  {isVisible && isPlayer && <span>🏃</span>}
                  {isVisible && isExit && <span>🏁</span>}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* On-screen touch controller for mobile */}
      <div 
        style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          gap: '8px', 
          marginTop: '16px' 
        }}
      >
        <button 
          className="btn btn-secondary icon-btn" 
          onClick={() => movePlayer(-1, 0, 0)} 
          disabled={!isStarted || gameOver}
          style={{ width: '48px', height: '48px' }}
        >
          <ChevronUp size={24} />
        </button>
        <div style={{ display: 'flex', gap: '24px' }}>
          <button 
            className="btn btn-secondary icon-btn" 
            onClick={() => movePlayer(0, -1, 3)} 
            disabled={!isStarted || gameOver}
            style={{ width: '48px', height: '48px' }}
          >
            <ChevronLeft size={24} />
          </button>
          <button 
            className="btn btn-secondary icon-btn" 
            onClick={() => movePlayer(0, 1, 1)} 
            disabled={!isStarted || gameOver}
            style={{ width: '48px', height: '48px' }}
          >
            <ChevronRight size={24} />
          </button>
        </div>
        <button 
          className="btn btn-secondary icon-btn" 
          onClick={() => movePlayer(1, 0, 2)} 
          disabled={!isStarted || gameOver}
          style={{ width: '48px', height: '48px' }}
        >
          <ChevronDown size={24} />
        </button>
      </div>

      {/* Win Modal */}
      {gameOver && (
        <div className="modal-overlay">
          <div className="modal-content text-center animate-pop" style={{ textAlign: 'center' }}>
            <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>🏁</span>
            <h2 style={{ fontSize: '28px', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Escaped!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
              You escaped the <strong style={{ color: 'var(--text-primary)' }}>{gridSize}x{gridSize}</strong> maze in <strong style={{ color: 'var(--text-primary)' }}>{formatTime(timer)}</strong>!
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
              <button className="btn btn-primary" onClick={() => generateNewMaze(gridSize)}>Play Again</button>
              <button className="btn btn-secondary" onClick={() => navigate('/')}>Dashboard</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Maze;
