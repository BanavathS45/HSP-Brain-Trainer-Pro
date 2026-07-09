import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { ArrowLeft, Play, RotateCcw, Timer, Award } from 'lucide-react';
import confetti from 'canvas-confetti';

const PATTERN_TYPES = ['number', 'letter', 'shape', 'color', 'symbol'];

const Pattern = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [gameState, setGameState] = useState('idle'); // 'idle', 'playing', 'gameover'
  const [currentPuzzle, setCurrentPuzzle] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(null);
  const [reward, setReward] = useState(null);

  const timerIntervalRef = useRef(null);

  useEffect(() => {
    const savedBest = localStorage.getItem('pattern_best_score');
    setBestScore(savedBest ? parseInt(savedBest) : 0);
    return () => clearInterval(timerIntervalRef.current);
  }, []);

  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      timerIntervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            handleGameOver();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }
    return () => clearInterval(timerIntervalRef.current);
  }, [gameState, timeLeft]);

  // Dynamic puzzle generator
  const generatePuzzle = () => {
    const type = PATTERN_TYPES[Math.floor(Math.random() * PATTERN_TYPES.length)];
    let sequence = [];
    let answer = '';
    let options = [];
    let questionText = '';

    if (type === 'number') {
      const mode = Math.floor(Math.random() * 4); // 0: +N, 1: *N, 2: -N, 3: Fibonacci-like
      if (mode === 0) {
        const start = Math.floor(Math.random() * 10) + 1;
        const diff = Math.floor(Math.random() * 8) + 2;
        sequence = [start, start + diff, start + 2 * diff, start + 3 * diff];
        answer = (start + 4 * diff).toString();
        options = [
          answer,
          (start + 4 * diff + diff).toString(),
          (start + 4 * diff - 1).toString(),
          (start + 4 * diff + 2).toString()
        ];
      } else if (mode === 1) {
        const start = Math.floor(Math.random() * 4) + 1;
        const ratio = Math.floor(Math.random() * 2) + 2; // 2 or 3
        sequence = [start, start * ratio, start * ratio * ratio, start * ratio * ratio * ratio];
        answer = (start * Math.pow(ratio, 4)).toString();
        options = [
          answer,
          (start * Math.pow(ratio, 4) + start).toString(),
          (start * Math.pow(ratio, 4) - ratio).toString(),
          (start * Math.pow(ratio, 4) * ratio).toString()
        ];
      } else if (mode === 2) {
        const start = Math.floor(Math.random() * 50) + 20;
        const diff = Math.floor(Math.random() * 4) + 2;
        sequence = [start, start - diff, start - 2 * diff, start - 3 * diff];
        answer = (start - 4 * diff).toString();
        options = [
          answer,
          (start - 4 * diff - diff).toString(),
          (start - 4 * diff + 1).toString(),
          (start - 4 * diff - 2).toString()
        ];
      } else {
        // Fibonacci-ish
        const a = Math.floor(Math.random() * 4) + 1;
        const b = Math.floor(Math.random() * 4) + a;
        sequence = [a, b, a + b, b + (a + b)];
        answer = ((a + b) + (b + a + b)).toString();
        options = [
          answer,
          (parseInt(answer) + 2).toString(),
          (parseInt(answer) - a).toString(),
          (parseInt(answer) + b).toString()
        ];
      }
      questionText = "Complete the arithmetic series:";
    } 
    
    else if (type === 'letter') {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      const startIdx = Math.floor(Math.random() * 8);
      const step = Math.floor(Math.random() * 2) + 1; // skip 1 or 2 letters
      
      sequence = [
        alphabet[startIdx],
        alphabet[startIdx + step],
        alphabet[startIdx + 2 * step],
        alphabet[startIdx + 3 * step]
      ];
      answer = alphabet[startIdx + 4 * step];
      options = [
        answer,
        alphabet[startIdx + 4 * step + 1] || 'Z',
        alphabet[startIdx + 4 * step - 1] || 'A',
        alphabet[(startIdx + 4 * step + 2) % 26]
      ];
      questionText = "Identify the next letter in the alphabet sequence:";
    } 
    
    else if (type === 'shape') {
      const shapes = ['🔺', '🟦', '🟡', '⭐', '💎', '🍀'];
      const s1 = shapes[Math.floor(Math.random() * shapes.length)];
      let s2 = shapes[Math.floor(Math.random() * shapes.length)];
      while (s1 === s2) {
        s2 = shapes[Math.floor(Math.random() * shapes.length)];
      }

      const patternMode = Math.floor(Math.random() * 2);
      if (patternMode === 0) {
        // ABAB
        sequence = [s1, s2, s1, s2];
        answer = s1;
      } else {
        // AABAAB
        sequence = [s1, s1, s2, s1];
        answer = s1;
      }
      options = [answer, s2, shapes[(shapes.indexOf(s1) + 2) % shapes.length], shapes[(shapes.indexOf(s2) + 1) % shapes.length]];
      questionText = "Find the repeating shape pattern:";
    } 
    
    else if (type === 'color') {
      const colors = ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠'];
      const c1 = colors[Math.floor(Math.random() * colors.length)];
      let c2 = colors[Math.floor(Math.random() * colors.length)];
      while (c1 === c2) {
        c2 = colors[Math.floor(Math.random() * colors.length)];
      }
      
      const patternMode = Math.floor(Math.random() * 2);
      if (patternMode === 0) {
        // ABBABB
        sequence = [c1, c2, c2, c1];
        answer = c2;
      } else {
        // ABCABC
        let c3 = colors[Math.floor(Math.random() * colors.length)];
        while (c3 === c1 || c3 === c2) {
          c3 = colors[Math.floor(Math.random() * colors.length)];
        }
        sequence = [c1, c2, c3, c1];
        answer = c2;
      }
      options = [answer, c1, colors[(colors.indexOf(c1) + 2) % colors.length], colors[(colors.indexOf(c2) + 3) % colors.length]];
      questionText = "Select the correct color to finish the sequence:";
    } 
    
    else {
      // symbols / rotation
      const symList = [['⬆️', '➡️', '⬇️', '⬅️'], ['↗️', '↘️', '↙️', '↖️'], ['📁', '📂', '📁', '📂']];
      const selectedList = symList[Math.floor(Math.random() * symList.length)];
      
      sequence = [selectedList[0], selectedList[1], selectedList[2], selectedList[3]];
      answer = selectedList[0];
      options = [answer, selectedList[1], selectedList[2], selectedList[3]];
      questionText = "Identify the directional rotation pattern:";
    }

    // Shuffle options
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }

    // Ensure options are unique
    options = [...new Set(options)];
    while (options.length < 4) {
      const filler = (Math.floor(Math.random() * 99)).toString();
      if (!options.includes(filler)) {
        options.push(filler);
      }
    }

    setCurrentPuzzle({
      questionText,
      sequence,
      answer,
      options
    });
    setIsAnswered(false);
    setSelectedOption(null);
    setIsCorrect(null);
  };

  const startNewGame = () => {
    setScore(0);
    setTimeLeft(60);
    setGameState('playing');
    setReward(null);
    sound.playLevelUp();
    generatePuzzle();
  };

  const handleOptionSelect = (option) => {
    if (isAnswered || gameState !== 'playing') return;

    setSelectedOption(option);
    setIsAnswered(true);
    
    const correct = option === currentPuzzle.answer;
    setIsCorrect(correct);

    if (correct) {
      sound.playSuccess();
      setScore((s) => s + 1);
      // Give a tiny speed bonus
      setTimeLeft((t) => Math.min(100, t + 3));
      
      // Auto advance after 0.8s
      setTimeout(() => {
        generatePuzzle();
      }, 800);
    } else {
      sound.playFailure();
      // Subtract penalty time
      setTimeLeft((t) => Math.max(0, t - 6));
      
      // Clear answer state after 1.5s to let them try another option or regenerate
      setTimeout(() => {
        setIsAnswered(false);
        setSelectedOption(null);
        setIsCorrect(null);
      }, 1200);
    }
  };

  const handleGameOver = () => {
    setGameState('gameover');
    sound.playGameOver();

    // Update best score
    const finalScore = score;
    const currentBest = localStorage.getItem('pattern_best_score');
    if (!currentBest || finalScore > parseInt(currentBest)) {
      localStorage.setItem('pattern_best_score', finalScore.toString());
      setBestScore(finalScore);
    }

    // Submit session
    const rewards = addGameSession('Pattern', {
      score: finalScore,
      timeSeconds: 60 - timeLeft,
      moves: score,
      difficulty: 'Dynamic',
      won: finalScore >= 8
    });

    if (finalScore >= 8) {
      confetti({ particleCount: 80, spread: 60 });
    }
    setReward(rewards);
  };

  return (
    <div className="game-container animate-fade-in">
      
      {/* Header */}
      <div className="game-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="icon-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={16} />
          </button>
          <h2 style={{ fontSize: '24px', margin: 0 }}>Pattern Finder</h2>
        </div>
      </div>

      {/* Info Panel */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="game-stat-card">
            <span>Score:</span>
            <strong>{score}</strong>
          </div>
          <div className="game-stat-card" style={{ color: timeLeft <= 10 ? 'var(--color-danger)' : 'inherit' }}>
            <Timer size={16} />
            <span>Time Left:</span>
            <strong>{timeLeft}s</strong>
          </div>
          {bestScore > 0 && (
            <div className="game-stat-card" style={{ color: 'var(--color-warning)' }}>
              <Award size={16} />
              <span>Best:</span>
              <strong>{bestScore}</strong>
            </div>
          )}
        </div>

        <button className="btn btn-secondary" onClick={startNewGame}>
          <RotateCcw size={14} />
          <span>{gameState !== 'idle' ? 'Restart' : 'Start'}</span>
        </button>
      </div>

      {/* Play area */}
      <div style={{ maxWidth: '520px', width: '100%', margin: '0 auto' }}>
        <div className="glass-panel" style={{ padding: '32px 24px', minHeight: '340px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          
          {gameState === 'idle' && (
            <div className="animate-pop">
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>🌀</span>
              <h3 style={{ fontSize: '22px', marginBottom: '12px' }}>Pattern Recognition</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px', maxWidth: '400px' }}>
                Identify the next logical item in the sequence. Solve as many patterns as you can before the 60-second timer expires! Correct answers grant extra time.
              </p>
              <button className="btn btn-primary" onClick={startNewGame} style={{ width: '100%', justifyContent: 'center' }}>
                Start Training
              </button>
            </div>
          )}

          {gameState === 'playing' && currentPuzzle && (
            <div style={{ width: '100%' }}>
              {/* Question */}
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px', fontWeight: 600 }}>
                {currentPuzzle.questionText}
              </p>

              {/* Sequence Display */}
              <div style={{ 
                display: 'flex', 
                gap: '12px', 
                justifyContent: 'center', 
                alignItems: 'center', 
                marginBottom: '40px' 
              }}>
                {currentPuzzle.sequence.map((item, index) => (
                  <div 
                    key={index}
                    style={{ 
                      width: '56px', 
                      height: '56px', 
                      background: 'rgba(255,255,255,0.03)', 
                      border: '1.5px solid var(--border-color)',
                      borderRadius: 'var(--border-radius-sm)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '22px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      fontFamily: 'var(--font-heading)'
                    }}
                  >
                    {item}
                  </div>
                ))}
                
                {/* Missing Item Block */}
                <div 
                  style={{ 
                    width: '56px', 
                    height: '56px', 
                    background: 'rgba(139, 92, 246, 0.15)', 
                    border: '2px dashed var(--color-primary)',
                    borderRadius: 'var(--border-radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    fontWeight: 800,
                    color: 'var(--color-primary)'
                  }}
                  className="animate-pulse"
                >
                  ?
                </div>
              </div>

              {/* Multiple Choice Options */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                {currentPuzzle.options.map((option, idx) => {
                  const isSelected = selectedOption === option;
                  let btnBg = 'rgba(255,255,255,0.03)';
                  let btnBorder = 'var(--border-color)';
                  
                  if (isAnswered && isSelected) {
                    btnBg = isCorrect ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)';
                    btnBorder = isCorrect ? 'var(--color-success)' : 'var(--color-danger)';
                  }

                  return (
                    <button
                      key={idx}
                      className="btn"
                      onClick={() => handleOptionSelect(option)}
                      disabled={isAnswered}
                      style={{
                        padding: '16px 8px',
                        background: btnBg,
                        border: `1.5px solid ${btnBorder}`,
                        fontSize: '20px',
                        fontWeight: 700,
                        borderRadius: 'var(--border-radius-sm)',
                        justifyContent: 'center',
                        color: 'var(--text-primary)',
                        transition: 'all var(--transition-fast)'
                      }}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {gameState === 'gameover' && (
            <div className="animate-pop" style={{ width: '100%' }}>
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>⏱️</span>
              <h2 style={{ fontSize: '28px', color: 'var(--color-danger)', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Time Expired!</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                You successfully solved <strong style={{ color: 'var(--text-primary)' }}>{score} patterns</strong>!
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
                <button className="btn btn-primary" onClick={startNewGame}>Try Again</button>
                <button className="btn btn-secondary" onClick={() => navigate('/')}>Dashboard</button>
              </div>
            </div>
          )}

        </div>
      </div>

    </div>
  );
};

export default Pattern;
