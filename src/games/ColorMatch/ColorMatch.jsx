import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { ArrowLeft, Play, RotateCcw, Timer, Award, Check, X } from 'lucide-react';
import confetti from 'canvas-confetti';

const STROOP_COLORS = [
  { name: 'RED', color: 'var(--color-danger)' },
  { name: 'BLUE', color: '#3b82f6' },
  { name: 'GREEN', color: 'var(--color-success)' },
  { name: 'YELLOW', color: 'var(--color-warning)' },
  { name: 'PURPLE', color: '#a855f7' },
  { name: 'ORANGE', color: '#f97316' }
];

const ColorMatch = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [gameState, setGameState] = useState('idle'); // 'idle', 'playing', 'gameover'
  const [bestScore, setBestScore] = useState(0);
  
  const [currentWord, setCurrentWord] = useState('');
  const [currentInkColor, setCurrentInkColor] = useState('');
  const [isMatch, setIsMatch] = useState(false);
  const [reward, setReward] = useState(null);

  const timerRef = useRef(null);

  useEffect(() => {
    const savedBest = localStorage.getItem('color_match_best');
    setBestScore(savedBest ? parseInt(savedBest) : 0);
    return () => clearInterval(timerRef.current);
  }, []);

  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(timerRef.current);
            handleGameOver();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [gameState, timeLeft]);

  const generateCard = () => {
    // Select color for the word meaning
    const wordObj = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    
    // 50% chance of an actual match
    const willMatch = Math.random() > 0.5;
    let inkObj;
    
    if (willMatch) {
      inkObj = wordObj;
    } else {
      let randInk = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
      while (randInk.name === wordObj.name) {
        randInk = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
      }
      inkObj = randInk;
    }

    setCurrentWord(wordObj.name);
    setCurrentInkColor(inkObj.color);
    setIsMatch(willMatch);
  };

  const startNewGame = () => {
    setScore(0);
    setCombo(0);
    setTimeLeft(45);
    setGameState('playing');
    setReward(null);
    sound.playLevelUp();
    generateCard();
  };

  const handleAnswer = (answerYes) => {
    if (gameState !== 'playing') return;

    const answeredCorrectly = (answerYes === isMatch);

    if (answeredCorrectly) {
      sound.playTone(600, 'sine', 0.08, 0.15);
      const newCombo = combo + 1;
      setCombo(newCombo);
      
      const speedBonus = newCombo >= 5 ? 2 : 1;
      setScore((s) => s + speedBonus);
      
      // Add a tiny time bonus (max 60s)
      setTimeLeft((t) => Math.min(60, t + 1));
      
      generateCard();
    } else {
      sound.playFailure();
      setCombo(0);
      
      // Deduct time penalty
      setTimeLeft((t) => Math.max(0, t - 4));
      
      generateCard();
    }
  };

  const handleGameOver = () => {
    setGameState('gameover');
    sound.playGameOver();

    // Update best score
    const finalScore = score;
    const currentBest = localStorage.getItem('color_match_best');
    if (!currentBest || finalScore > parseInt(currentBest)) {
      localStorage.setItem('color_match_best', finalScore.toString());
      setBestScore(finalScore);
    }

    // Submit session
    const rewards = addGameSession('ColorMatch', {
      score: finalScore,
      timeSeconds: 45 - timeLeft,
      moves: score,
      difficulty: 'Classic',
      won: finalScore >= 20
    });

    if (finalScore >= 20) {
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
          <h2 style={{ fontSize: '24px', margin: 0 }}>Color Match</h2>
        </div>
      </div>

      {/* Info bar */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="game-stat-card">
            <span>Score:</span>
            <strong>{score}</strong>
          </div>
          <div className="game-stat-card" style={{ color: combo >= 5 ? 'var(--color-warning)' : 'inherit' }}>
            <span>Combo:</span>
            <strong>{combo}</strong>
          </div>
          <div className="game-stat-card" style={{ color: timeLeft <= 8 ? 'var(--color-danger)' : 'inherit' }}>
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

      {/* Game board */}
      <div style={{ maxWidth: '460px', width: '100%', margin: '0 auto' }}>
        <div className="glass-panel" style={{ padding: '40px 24px', minHeight: '340px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          
          {gameState === 'idle' && (
            <div className="animate-pop">
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>🎨</span>
              <h3 style={{ fontSize: '22px', marginBottom: '12px' }}>Stroop Effect Challenge</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px', maxWidth: '360px' }}>
                Determine if the written word name matches the color of the text ink. Solve as many matches as you can under a 45-second timer! Correct streaks yield higher point multipliers.
              </p>
              <button className="btn btn-primary" onClick={startNewGame} style={{ width: '100%', justifyContent: 'center' }}>
                Start Game
              </button>
            </div>
          )}

          {gameState === 'playing' && (
            <div style={{ width: '100%' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '20px', fontWeight: 700 }}>
                Does the text color match the word meaning?
              </span>

              {/* Stroop Word Display */}
              <div style={{ 
                background: 'rgba(255,255,255,0.01)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--border-radius-md)',
                padding: '30px 20px',
                marginBottom: '40px'
              }}>
                <h1 style={{ 
                  fontSize: '56px', 
                  fontWeight: 800, 
                  color: currentInkColor, 
                  margin: 0,
                  fontFamily: 'var(--font-heading)',
                  letterSpacing: '0.05em',
                  textShadow: '0 4px 12px rgba(0,0,0,0.15)'
                }}>
                  {currentWord}
                </h1>
              </div>

              {/* YES / NO Choices */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', width: '100%' }}>
                <button 
                  className="btn btn-danger" 
                  onClick={() => handleAnswer(false)}
                  style={{ padding: '16px', fontSize: '18px', justifyContent: 'center' }}
                >
                  <X size={18} />
                  <span>No</span>
                </button>
                
                <button 
                  className="btn btn-success" 
                  onClick={() => handleAnswer(true)}
                  style={{ padding: '16px', fontSize: '18px', justifyContent: 'center' }}
                >
                  <Check size={18} />
                  <span>Yes</span>
                </button>
              </div>
            </div>
          )}

          {gameState === 'gameover' && (
            <div className="animate-pop" style={{ width: '100%' }}>
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>⏱️</span>
              <h2 style={{ fontSize: '28px', color: 'var(--color-danger)', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Time's Up!</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                You scored <strong style={{ color: 'var(--text-primary)' }}>{score} points</strong>!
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

export default ColorMatch;
