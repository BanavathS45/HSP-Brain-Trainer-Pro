import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { ArrowLeft, Play, RotateCcw, Award } from 'lucide-react';
import confetti from 'canvas-confetti';

const Simon = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  const [sequence, setSequence] = useState([]);
  const [userSequence, setUserSequence] = useState([]);
  const [activePad, setActivePad] = useState(null);
  
  const [isPlayingSequence, setIsPlayingSequence] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [statusText, setStatusText] = useState('Tap START to begin');
  const [reward, setReward] = useState(null);

  // Retrieve best score on mount
  useEffect(() => {
    const savedBest = localStorage.getItem('simon_best_score');
    setBestScore(savedBest ? parseInt(savedBest) : 0);
  }, []);

  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  // Adaptive flashing speed (gets faster as level increases)
  const getFlashSpeed = (round) => {
    return Math.max(220, 600 - (round * 20)); // Starts at 600ms, caps at 220ms
  };

  const startNewGame = () => {
    sound.playLevelUp();
    setSequence([]);
    setUserSequence([]);
    setScore(0);
    setGameOver(false);
    setIsStarted(true);
    setReward(null);
    nextRound([]);
  };

  const nextRound = (currentSeq) => {
    const nextSeq = [...currentSeq, Math.floor(Math.random() * 4)];
    setSequence(nextSeq);
    setUserSequence([]);
    setScore(nextSeq.length - 1);
    
    // Play the sequence after a brief pause
    setTimeout(() => {
      playSequence(nextSeq);
    }, 800);
  };

  const playSequence = async (seq) => {
    setIsPlayingSequence(true);
    setStatusText('Watch closely...');
    
    const speed = getFlashSpeed(seq.length);
    
    for (let i = 0; i < seq.length; i++) {
      const padIdx = seq[i];
      setActivePad(padIdx);
      sound.playSimonTone(padIdx);
      await delay(speed);
      setActivePad(null);
      await delay(80); // brief off-time between flashes
    }
    
    setIsPlayingSequence(false);
    setStatusText('Your turn!');
  };

  const handlePadClick = async (padIdx) => {
    if (!isStarted || isPlayingSequence || gameOver) return;

    // Flash the pad visually and play sound
    setActivePad(padIdx);
    sound.playSimonTone(padIdx);
    setTimeout(() => setActivePad(null), 150);

    const nextUserSeq = [...userSequence, padIdx];
    setUserSequence(nextUserSeq);

    // Validate input
    const currentStep = nextUserSeq.length - 1;
    if (nextUserSeq[currentStep] !== sequence[currentStep]) {
      // Mistake!
      handleGameOver();
      return;
    }

    // Check if round completed
    if (nextUserSeq.length === sequence.length) {
      sound.playSuccess();
      setStatusText('Correct!');
      setIsPlayingSequence(true);
      await delay(500);
      nextRound(sequence);
    }
  };

  const handleGameOver = () => {
    setGameOver(true);
    sound.playGameOver();
    
    // Update best score
    const finalScore = score;
    const currentBest = localStorage.getItem('simon_best_score');
    if (!currentBest || finalScore > parseInt(currentBest)) {
      localStorage.setItem('simon_best_score', finalScore.toString());
      setBestScore(finalScore);
    }

    // Submit session
    const rewards = addGameSession('Simon', {
      score: finalScore,
      timeSeconds: 0, // Not strictly timed
      moves: sequence.length,
      difficulty: 'Classic',
      won: finalScore >= 5
    });

    if (finalScore >= 5) {
      confetti({ particleCount: 80, spread: 60 });
    }

    setReward(rewards);
    setStatusText('Game Over');
  };

  return (
    <div className="game-container animate-fade-in">
      
      {/* Header */}
      <div className="game-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="icon-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={16} />
          </button>
          <h2 style={{ fontSize: '24px', margin: 0 }}>Simon Says</h2>
        </div>
      </div>

      {/* Info board */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="game-stat-card">
            <span>Score:</span>
            <strong>{score}</strong>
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
          <span>{isStarted ? 'Restart' : 'Start'}</span>
        </button>
      </div>

      {/* Simon Pad Arena */}
      <div className="simon-container">
        <div 
          className="glass-panel" 
          style={{ 
            padding: '24px', 
            background: 'var(--bg-card)', 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center' 
          }}
        >
          {/* Status Label */}
          <h3 style={{ 
            fontSize: '18px', 
            marginBottom: '20px', 
            color: isPlayingSequence ? 'var(--color-secondary)' : 'var(--text-primary)',
            fontWeight: 700
          }}>
            {statusText}
          </h3>

          <div className="simon-board">
            {/* The 4 Quadrants */}
            {[0, 1, 2, 3].map((idx) => (
              <button
                key={idx}
                className={`simon-pad simon-pad-${idx} ${activePad === idx ? 'active' : ''}`}
                onClick={() => handlePadClick(idx)}
                disabled={isPlayingSequence || !isStarted || gameOver}
                style={{
                  pointerEvents: (isPlayingSequence || !isStarted || gameOver) ? 'none' : 'auto'
                }}
              />
            ))}

            {/* Central Score Center */}
            <div className="simon-center">
              <span className="simon-center-score">{score}</span>
              <span className="simon-center-label">Round</span>
            </div>
          </div>

          {!isStarted && (
            <button className="btn btn-primary" onClick={startNewGame} style={{ width: '100%', padding: '12px', justifyContent: 'center' }}>
              <Play size={16} fill="currentColor" />
              <span>Start Training</span>
            </button>
          )}
        </div>
      </div>

      {/* Game Over Modal */}
      {gameOver && (
        <div className="modal-overlay">
          <div className="modal-content text-center animate-pop" style={{ textAlign: 'center' }}>
            <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>👾</span>
            <h2 style={{ fontSize: '28px', color: 'var(--color-danger)', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>
              Mistake!
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
              You reached Round <strong style={{ color: 'var(--text-primary)' }}>{score}</strong> before making a mistake.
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
        </div>
      )}

    </div>
  );
};

export default Simon;
