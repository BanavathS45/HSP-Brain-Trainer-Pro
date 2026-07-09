import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { ArrowLeft, Play, RotateCcw, AlertCircle, Heart } from 'lucide-react';
import confetti from 'canvas-confetti';

const NumberMemory = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  const [level, setLevel] = useState(1); // Also digits count
  const [currentNumber, setCurrentNumber] = useState('');
  const [userInput, setUserInput] = useState('');
  
  // States: 'idle', 'countdown', 'displaying', 'recalling', 'result', 'gameover'
  const [gameState, setGameState] = useState('idle');
  const [countdown, setCountdown] = useState(3);
  const [lives, setLives] = useState(3);
  
  const [timerPercentage, setTimerPercentage] = useState(100);
  const [bestLevel, setBestLevel] = useState(0);
  const [reward, setReward] = useState(null);

  const displayTimerRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  useEffect(() => {
    const savedBest = localStorage.getItem('number_memory_best');
    setBestLevel(savedBest ? parseInt(savedBest) : 0);
    return () => {
      clearInterval(countdownIntervalRef.current);
      clearInterval(displayTimerRef.current);
    };
  }, []);

  const generateNumber = (length) => {
    let num = '';
    for (let i = 0; i < length; i++) {
      // Avoid leading zero for single digit or standard numbers
      if (i === 0) {
        num += Math.floor(Math.random() * 9) + 1;
      } else {
        num += Math.floor(Math.random() * 10);
      }
    }
    return num;
  };

  const startNewGame = () => {
    setLevel(1);
    setLives(3);
    setGameState('countdown');
    setCountdown(3);
    setUserInput('');
    setReward(null);
    sound.playLevelUp();
    startCountdown(1);
  };

  const startCountdown = (nextLvl) => {
    setCountdown(3);
    setGameState('countdown');
    
    countdownIntervalRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(countdownIntervalRef.current);
          const generated = generateNumber(nextLvl);
          setCurrentNumber(generated);
          setGameState('displaying');
          startDisplayTimer(nextLvl);
          return 0;
        }
        sound.playTone(600, 'sine', 0.05, 0.05);
        return c - 1;
      });
    }, 1000);
  };

  const startDisplayTimer = (currentLvl) => {
    // 2 seconds baseline + 0.6 seconds per digit
    const displayTimeMs = 2000 + (currentLvl * 600);
    let elapsed = 0;
    const intervalTime = 30; // 30ms ticks for smooth transition
    
    setTimerPercentage(100);

    displayTimerRef.current = setInterval(() => {
      elapsed += intervalTime;
      const leftPercent = Math.max(0, 100 - (elapsed / displayTimeMs) * 100);
      setTimerPercentage(leftPercent);

      if (elapsed >= displayTimeMs) {
        clearInterval(displayTimerRef.current);
        setGameState('recalling');
        setUserInput('');
        sound.playTone(350, 'triangle', 0.12, 0.1);
      }
    }, intervalTime);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (gameState !== 'recalling' || !userInput.trim()) return;

    clearInterval(displayTimerRef.current);
    
    const isCorrect = userInput.trim() === currentNumber;
    
    if (isCorrect) {
      sound.playSuccess();
      setGameState('result');
      
      const newLvl = level + 1;
      setLevel(newLvl);
      
      // Update best level
      const currentBest = localStorage.getItem('number_memory_best');
      if (!currentBest || newLvl - 1 > parseInt(currentBest)) {
        localStorage.setItem('number_memory_best', (newLvl - 1).toString());
        setBestLevel(newLvl - 1);
      }

      // Automatically advance to next level after a brief delay
      setTimeout(() => {
        startCountdown(newLvl);
      }, 1500);

    } else {
      sound.playFailure();
      const nextLives = lives - 1;
      setLives(nextLives);
      setGameState('result');

      if (nextLives <= 0) {
        setTimeout(() => {
          handleGameOver();
        }, 1500);
      } else {
        // Retry current level with a new number
        setTimeout(() => {
          startCountdown(level);
        }, 2000);
      }
    }
  };

  const handleGameOver = () => {
    setGameState('gameover');
    sound.playGameOver();

    // Submit session
    // Score is the highest level reached
    const finalScore = level - 1;
    const rewards = addGameSession('NumberMemory', {
      score: finalScore,
      timeSeconds: 0,
      moves: level,
      difficulty: `${level} digits`,
      won: finalScore >= 5
    });

    if (finalScore >= 5) {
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
          <h2 style={{ fontSize: '24px', margin: 0 }}>Number Recall</h2>
        </div>
      </div>

      {/* Info board */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="game-stat-card">
            <span>Level (Digits):</span>
            <strong>{level}</strong>
          </div>
          <div className="game-stat-card">
            <Heart size={16} fill="var(--color-danger)" style={{ color: 'var(--color-danger)' }} />
            <span>Lives:</span>
            <strong style={{ color: lives === 1 ? 'var(--color-danger)' : 'inherit' }}>{lives} / 3</strong>
          </div>
          {bestLevel > 0 && (
            <div className="game-stat-card" style={{ color: 'var(--color-warning)' }}>
              <span>Best Digits:</span>
              <strong>{bestLevel}</strong>
            </div>
          )}
        </div>

        <button className="btn btn-secondary" onClick={startNewGame}>
          <RotateCcw size={14} />
          <span>{gameState !== 'idle' ? 'Restart' : 'Start'}</span>
        </button>
      </div>

      {/* Recall box */}
      <div style={{ maxWidth: '500px', width: '100%', margin: '0 auto' }}>
        <div className="glass-panel" style={{ padding: '40px 24px', minHeight: '320px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          
          {gameState === 'idle' && (
            <div className="animate-pop">
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>🔢</span>
              <h3 style={{ fontSize: '22px', marginBottom: '12px' }}>Number Recall Challenge</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px', maxWidth: '360px' }}>
                A sequence of digits will appear on screen. Memorize it and re-enter it correctly. The number grows longer each level!
              </p>
              <button className="btn btn-primary" onClick={startNewGame} style={{ width: '100%', justifyContent: 'center' }}>
                Start Training
              </button>
            </div>
          )}

          {gameState === 'countdown' && (
            <div className="animate-pop">
              <span style={{ fontSize: '24px', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>Get Ready...</span>
              <div style={{ fontSize: '80px', fontWeight: 800, color: 'var(--color-primary)', fontFamily: 'var(--font-heading)' }}>
                {countdown}
              </div>
            </div>
          )}

          {gameState === 'displaying' && (
            <div style={{ width: '100%' }}>
              <span style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '16px', fontWeight: 600 }}>
                Memorize this number:
              </span>
              
              <div style={{ 
                fontSize: level > 12 ? '24px' : level > 8 ? '36px' : '48px', 
                fontWeight: 800, 
                letterSpacing: '0.15em', 
                color: 'var(--text-primary)', 
                fontFamily: 'var(--font-mono)',
                marginBottom: '40px',
                wordBreak: 'break-all'
              }}>
                {currentNumber}
              </div>

              {/* Progress bar */}
              <div style={{ width: '80%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden', margin: '0 auto' }}>
                <div style={{
                  height: '100%',
                  width: `${timerPercentage}%`,
                  background: 'var(--gradient-primary)',
                  borderRadius: '3px'
                }}></div>
              </div>
            </div>
          )}

          {gameState === 'recalling' && (
            <div style={{ width: '100%' }} className="animate-fade-in">
              <span style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '16px', fontWeight: 600 }}>
                What was the number?
              </span>

              <form onSubmit={handleSubmit}>
                <input
                  type="text"
                  pattern="[0-9]*"
                  inputMode="numeric"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value.replace(/[^0-9]/g, ''))}
                  className="form-input"
                  style={{ 
                    textAlign: 'center', 
                    fontSize: '28px', 
                    letterSpacing: '0.1em', 
                    fontFamily: 'var(--font-mono)', 
                    marginBottom: '24px',
                    maxWidth: '100%'
                  }}
                  autoFocus
                  required
                />
                
                <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                  Submit Answer
                </button>
              </form>
            </div>
          )}

          {gameState === 'result' && (
            <div className="animate-pop">
              {userInput.trim() === currentNumber ? (
                <div style={{ color: 'var(--color-success)' }}>
                  <div style={{ fontSize: '64px', marginBottom: '16px' }}>🎉</div>
                  <h3 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>Correct!</h3>
                  <p style={{ color: 'var(--text-secondary)' }}>Advancing to Level {level}...</p>
                </div>
              ) : (
                <div style={{ color: 'var(--color-danger)' }}>
                  <div style={{ fontSize: '64px', marginBottom: '16px' }}>❌</div>
                  <h3 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>Incorrect</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', margin: '20px 0', fontSize: '15px' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>You entered: </span>
                      <strong style={{ color: 'var(--color-danger)', fontFamily: 'var(--font-mono)' }}>{userInput}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Correct number: </span>
                      <strong style={{ color: 'var(--color-success)', fontFamily: 'var(--font-mono)' }}>{currentNumber}</strong>
                    </div>
                  </div>

                  <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                    {lives > 0 ? 'Retrying level with a new number...' : 'No lives left!'}
                  </p>
                </div>
              )}
            </div>
          )}

          {gameState === 'gameover' && (
            <div className="animate-pop" style={{ width: '100%' }}>
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>💀</span>
              <h2 style={{ fontSize: '28px', color: 'var(--color-danger)', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Game Over</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                You successfully recalled <strong style={{ color: 'var(--text-primary)' }}>{level - 1} digits</strong> before running out of lives!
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

export default NumberMemory;
