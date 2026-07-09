import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { ArrowLeft, Play, RotateCcw, Zap, Award } from 'lucide-react';
import confetti from 'canvas-confetti';

const ReactionTime = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  // states: 'idle', 'wait', 'click', 'early', 'result', 'complete'
  const [gameState, setGameState] = useState('idle');
  const [trial, setTrial] = useState(0);
  const [results, setResults] = useState([]);
  const [currentResult, setCurrentResult] = useState(null);
  const [bestAverage, setBestAverage] = useState(null);
  const [reward, setReward] = useState(null);

  const delayTimeoutRef = useRef(null);
  const startTimeRef = useRef(null);

  useEffect(() => {
    const savedBest = localStorage.getItem('reaction_best_average');
    setBestAverage(savedBest ? parseInt(savedBest) : null);
    return () => clearTimeout(delayTimeoutRef.current);
  }, []);

  const startTest = () => {
    setTrial(1);
    setResults([]);
    setReward(null);
    setCurrentResult(null);
    nextTrial(1);
  };

  const nextTrial = (trialNum) => {
    setGameState('wait');
    
    // Random delay between 1.5 and 4.5 seconds
    const randomDelay = 1500 + Math.random() * 3000;
    
    delayTimeoutRef.current = setTimeout(() => {
      setGameState('click');
      startTimeRef.current = Date.now();
      sound.playTone(600, 'sine', 0.15, 0.15); // beep on green
    }, randomDelay);
  };

  const handleAreaClick = () => {
    if (gameState === 'wait') {
      // Early click!
      clearTimeout(delayTimeoutRef.current);
      setGameState('early');
      sound.playFailure();
    } else if (gameState === 'click') {
      // Valid reaction!
      const reactionTime = Date.now() - startTimeRef.current;
      sound.playSuccess();
      
      const updatedResults = [...results, reactionTime];
      setResults(updatedResults);
      setCurrentResult(reactionTime);
      setGameState('result');

      if (trial < 5) {
        // Next trial button will appear
      } else {
        // Complete the 5 trials
        handleComplete(updatedResults);
      }
    } else if (gameState === 'early' || gameState === 'result') {
      if (trial < 5) {
        const nextTr = trial + 1;
        setTrial(nextTr);
        nextTrial(nextTr);
      }
    }
  };

  const handleComplete = (finalResults) => {
    setGameState('complete');
    
    const sum = finalResults.reduce((acc, val) => acc + val, 0);
    const avg = Math.round(sum / finalResults.length);

    // Save to best average (lower is better!)
    const currentBest = localStorage.getItem('reaction_best_average');
    if (!currentBest || avg < parseInt(currentBest)) {
      localStorage.setItem('reaction_best_average', avg.toString());
      setBestAverage(avg);
    }

    // Submit session
    const rewards = addGameSession('ReactionTime', {
      score: avg, // Average ms
      timeSeconds: 0,
      moves: 5,
      difficulty: 'Reaction Test',
      won: avg <= 250 // Win if faster than 250ms
    });

    if (avg <= 230) {
      confetti({ particleCount: 80, spread: 60 });
    }
    setReward(rewards);
  };

  const getBackgroundColor = () => {
    if (gameState === 'wait') return 'rgba(239, 68, 68, 0.8)'; // Red
    if (gameState === 'click') return 'rgba(16, 185, 129, 0.8)'; // Green
    if (gameState === 'early') return 'rgba(245, 158, 11, 0.8)'; // Orange
    return 'var(--bg-card)';
  };

  return (
    <div className="game-container animate-fade-in">
      
      {/* Header */}
      <div className="game-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="icon-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={16} />
          </button>
          <h2 style={{ fontSize: '24px', margin: 0 }}>Reaction Test</h2>
        </div>
      </div>

      {/* Info bar */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          {trial > 0 && gameState !== 'complete' && (
            <div className="game-stat-card">
              <span>Trial:</span>
              <strong>{trial} / 5</strong>
            </div>
          )}
          {bestAverage !== null && (
            <div className="game-stat-card" style={{ color: 'var(--color-warning)' }}>
              <Award size={16} />
              <span>Best Avg:</span>
              <strong>{bestAverage} ms</strong>
            </div>
          )}
        </div>

        <button className="btn btn-secondary" onClick={startTest}>
          <RotateCcw size={14} />
          <span>{gameState !== 'idle' ? 'Restart' : 'Start'}</span>
        </button>
      </div>

      {/* Reaction click box */}
      <div style={{ maxWidth: '600px', width: '100%', margin: '0 auto' }}>
        <div 
          onClick={gameState !== 'idle' && gameState !== 'complete' ? handleAreaClick : undefined}
          className="glass-panel" 
          style={{ 
            padding: '0px', 
            minHeight: '360px', 
            display: 'flex', 
            flexDirection: 'column', 
            justifyContent: 'center', 
            alignItems: 'center', 
            textAlign: 'center',
            background: getBackgroundColor(),
            border: '2px solid var(--border-color)',
            cursor: (gameState !== 'idle' && gameState !== 'complete') ? 'pointer' : 'default',
            userSelect: 'none',
            transition: 'background 0.05s ease'
          }}
        >
          {gameState === 'idle' && (
            <div className="animate-pop" style={{ padding: '24px' }}>
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>⏱️</span>
              <h3 style={{ fontSize: '22px', marginBottom: '12px', color: 'var(--text-primary)' }}>Reaction Time Test</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px', maxWidth: '360px' }}>
                When the red screen turns green, click as fast as you can. We will measure your average reflex speed over 5 trials.
              </p>
              <button className="btn btn-primary" onClick={startTest} style={{ width: '100%', justifyContent: 'center' }}>
                Start Test
              </button>
            </div>
          )}

          {gameState === 'wait' && (
            <div style={{ color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
              <h2 style={{ fontSize: '32px', fontWeight: 800 }}>WAIT FOR GREEN</h2>
              <p style={{ opacity: 0.9 }}>Hold your finger/mouse ready...</p>
            </div>
          )}

          {gameState === 'click' && (
            <div style={{ color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.3)', animation: 'pop 0.1s ease-out' }}>
              <h2 style={{ fontSize: '48px', fontWeight: 900 }}>CLICK NOW!</h2>
              <p style={{ opacity: 0.9 }}>Fast!</p>
            </div>
          )}

          {gameState === 'early' && (
            <div style={{ color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.3)', padding: '24px' }}>
              <h2 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }}>Too Early!</h2>
              <p style={{ opacity: 0.9, marginBottom: '20px' }}>You clicked before the screen turned green.</p>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: '14px', padding: '6px 16px' }}>
                Tap to try this trial again
              </span>
            </div>
          )}

          {gameState === 'result' && (
            <div style={{ padding: '24px' }} className="animate-pop">
              <span style={{ fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                Trial {trial} Result
              </span>
              <h2 style={{ fontSize: '48px', fontWeight: 800, color: 'var(--color-secondary)', fontFamily: 'var(--font-heading)', marginBottom: '16px' }}>
                {currentResult} ms
              </h2>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '14px', padding: '6px 16px' }}>
                Tap to continue ({trial} / 5)
              </span>
            </div>
          )}

          {gameState === 'complete' && (
            <div className="animate-pop" style={{ padding: '32px 24px', width: '100%' }}>
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>⚡</span>
              <h2 style={{ fontSize: '28px', color: 'var(--text-primary)', marginBottom: '4px', fontFamily: 'var(--font-heading)' }}>Test Complete</h2>
              
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', margin: '20px 0' }}>
                {results.map((res, i) => (
                  <div key={i} style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '12px' }}>
                    T{i+1}: <strong>{res}ms</strong>
                  </div>
                ))}
              </div>

              <div style={{ margin: '20px 0' }}>
                <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>AVERAGE SPEED</span>
                <div style={{ fontSize: '36px', fontWeight: 800, color: 'var(--color-primary)' }}>
                  {Math.round(results.reduce((a, b) => a + b, 0) / results.length)} ms
                </div>
              </div>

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
                <button className="btn btn-primary" onClick={startTest}>Try Again</button>
                <button className="btn btn-secondary" onClick={() => navigate('/')}>Dashboard</button>
              </div>
            </div>
          )}

        </div>
      </div>

    </div>
  );
};

export default ReactionTime;
