import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { ArrowLeft, Play, RotateCcw, Heart, Eye, Award } from 'lucide-react';
import confetti from 'canvas-confetti';

const WORD_CATEGORIES = {
  animals: ['Elephant', 'Giraffe', 'Leopard', 'Penguin', 'Dolphin', 'Kangaroo', 'Cheetah', 'Squirrel', 'Chimpanzee', 'Octopus', 'Flamingo', 'Hedgehog', 'Meerkat', 'Koala', 'Platypus', 'Chameleon'],
  foods: ['Spaghetti', 'Hamburger', 'Croissant', 'Pineapple', 'Chocolate', 'Avocado', 'Pistachio', 'Blueberry', 'Cheesecake', 'Sandwich', 'Broccoli', 'Dumpling', 'Milkshake', 'Pancakes', 'Cinnamon', 'Macaroni'],
  tech: ['Algorithm', 'Database', 'Processor', 'Bluetooth', 'Framework', 'Interface', 'Cybersecurity', 'Compiler', 'Encryption', 'Metadata', 'Hardware', 'Bandwidth', 'Repository', 'Hyperlink', 'Pixel', 'Emulator'],
  countries: ['Switzerland', 'Argentina', 'Australia', 'Singapore', 'Madagascar', 'Japan', 'Brazil', 'Canada', 'Netherlands', 'Germany', 'Portugal', 'Egypt', 'Thailand', 'NewZealand', 'Norway', 'Mexico']
};

const WordMemory = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  const [category, setCategory] = useState('animals');
  const [difficulty, setDifficulty] = useState('easy'); // easy (4 words), medium (6 words), hard (8 words)
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  
  // States: 'idle', 'countdown', 'displaying', 'recalling', 'result', 'gameover'
  const [gameState, setGameState] = useState('idle');
  const [countdown, setCountdown] = useState(3);
  const [timerPercentage, setTimerPercentage] = useState(100);
  
  const [targetWords, setTargetWords] = useState([]);
  const [boardOptions, setBoardOptions] = useState([]);
  const [selectedWords, setSelectedWords] = useState([]);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [bestScore, setBestScore] = useState(0);
  const [reward, setReward] = useState(null);

  const countdownIntervalRef = useRef(null);
  const displayTimerRef = useRef(null);

  useEffect(() => {
    const savedBest = localStorage.getItem('word_memory_best');
    setBestScore(savedBest ? parseInt(savedBest) : 0);
    return () => {
      clearInterval(countdownIntervalRef.current);
      clearInterval(displayTimerRef.current);
    };
  }, []);

  const getWordCount = (diff) => {
    if (diff === 'easy') return 4;
    if (diff === 'medium') return 6;
    return 8;
  };

  const getDistractorCount = (diff) => {
    if (diff === 'easy') return 8; // 12 total
    if (diff === 'medium') return 10; // 16 total
    return 12; // 20 total
  };

  const getDisplayTimeMs = (wordCount) => {
    return 1800 + (wordCount * 1200); // e.g. 4 words = 6.6s
  };

  const startNewGame = (diff = difficulty, cat = category) => {
    setDifficulty(diff);
    setCategory(cat);
    setScore(0);
    setLives(3);
    setHintsLeft(2);
    setGameState('countdown');
    setCountdown(3);
    setSelectedWords([]);
    setReward(null);
    sound.playLevelUp();

    startCountdown(diff, cat);
  };

  const startCountdown = (diff, cat) => {
    setCountdown(3);
    setGameState('countdown');
    
    countdownIntervalRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(countdownIntervalRef.current);
          setupRound(diff, cat);
          return 0;
        }
        sound.playTone(600, 'sine', 0.05, 0.05);
        return c - 1;
      });
    }, 1000);
  };

  const setupRound = (diff, cat) => {
    const wordPool = WORD_CATEGORIES[cat];
    const targetCount = getWordCount(diff);
    const distractorCount = getDistractorCount(diff);

    // Shuffle category words
    const shuffledPool = [...wordPool].sort(() => Math.random() - 0.5);
    const targets = shuffledPool.slice(0, targetCount);
    
    // Distractors from same category if possible, or mix other categories
    let remainingPool = shuffledPool.slice(targetCount);
    if (remainingPool.length < distractorCount) {
      // Add from other categories
      Object.keys(WORD_CATEGORIES).forEach((key) => {
        if (key !== cat) {
          remainingPool = [...remainingPool, ...WORD_CATEGORIES[key]];
        }
      });
      remainingPool = [...new Set(remainingPool)].sort(() => Math.random() - 0.5);
    }
    
    const distractors = remainingPool.slice(0, distractorCount);
    const mix = [...targets, ...distractors].sort(() => Math.random() - 0.5);

    setTargetWords(targets);
    setBoardOptions(mix);
    setSelectedWords([]);
    setGameState('displaying');
    
    startDisplayTimer(targets.length, diff, cat);
  };

  const startDisplayTimer = (wordCount, diff, cat) => {
    const displayTimeMs = getDisplayTimeMs(wordCount);
    let elapsed = 0;
    const intervalTime = 30;

    setTimerPercentage(100);

    displayTimerRef.current = setInterval(() => {
      elapsed += intervalTime;
      const leftPercent = Math.max(0, 100 - (elapsed / displayTimeMs) * 100);
      setTimerPercentage(leftPercent);

      if (elapsed >= displayTimeMs) {
        clearInterval(displayTimerRef.current);
        setGameState('recalling');
        sound.playTone(350, 'triangle', 0.12, 0.1);
      }
    }, intervalTime);
  };

  const handleWordClick = (word) => {
    if (gameState !== 'recalling' || selectedWords.includes(word)) return;

    const isCorrect = targetWords.includes(word);
    
    if (isCorrect) {
      sound.playFlip();
      const newSelected = [...selectedWords, word];
      setSelectedWords(newSelected);

      // Check if all found
      if (newSelected.length === targetWords.length) {
        sound.playSuccess();
        const scoreGain = targetWords.length * 10;
        setScore((s) => s + scoreGain);

        // Save to best score
        const currentBest = localStorage.getItem('word_memory_best');
        if (!currentBest || score + scoreGain > parseInt(currentBest)) {
          localStorage.setItem('word_memory_best', (score + scoreGain).toString());
          setBestScore(score + scoreGain);
        }

        setGameState('result');
        setTimeout(() => {
          startCountdown(difficulty, category);
        }, 1500);
      }
    } else {
      sound.playFailure();
      const nextLives = lives - 1;
      setLives(nextLives);
      
      // Flash red on click by adding to selected (we can display wrong ones in red)
      setSelectedWords((prev) => [...prev, word]);

      if (nextLives <= 0) {
        setTimeout(handleGameOver, 1200);
      }
    }
  };

  const handleUseHint = () => {
    if (hintsLeft <= 0 || gameState !== 'recalling') return;
    
    // Find a correct target word that hasn't been selected yet
    const unselectedTarget = targetWords.find(w => !selectedWords.includes(w));
    if (unselectedTarget) {
      setHintsLeft((h) => h - 1);
      sound.playTone(523.25, 'sine', 0.2, 0.15); // play nice hint chime
      
      // Auto select it!
      handleWordClick(unselectedTarget);
    }
  };

  const handleGameOver = () => {
    setGameState('gameover');
    sound.playGameOver();

    // Submit session
    const rewards = addGameSession('WordMemory', {
      score: score,
      timeSeconds: 0,
      moves: targetWords.length,
      difficulty: `${difficulty} - ${category}`,
      won: score >= 40
    });

    if (score >= 40) {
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
          <h2 style={{ fontSize: '24px', margin: 0 }}>Word Memory</h2>
        </div>

        {/* Level and Category toggles */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <select 
            value={category} 
            onChange={(e) => setCategory(e.target.value)} 
            disabled={gameState !== 'idle'}
            className="form-input"
            style={{ width: '120px', padding: '6px 12px', fontSize: '13px' }}
          >
            <option value="animals">🦊 Animals</option>
            <option value="foods">🍔 Foods</option>
            <option value="tech">💻 Tech Words</option>
            <option value="countries">🌍 Countries</option>
          </select>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button className={`btn ${difficulty === 'easy' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setDifficulty('easy')} disabled={gameState !== 'idle'}>Easy</button>
            <button className={`btn ${difficulty === 'medium' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setDifficulty('medium')} disabled={gameState !== 'idle'}>Medium</button>
            <button className={`btn ${difficulty === 'hard' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setDifficulty('hard')} disabled={gameState !== 'idle'}>Hard</button>
          </div>
        </div>
      </div>

      {/* Info board */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="game-stat-card">
            <span>Score:</span>
            <strong>{score}</strong>
          </div>
          <div className="game-stat-card">
            <Heart size={16} fill="var(--color-danger)" style={{ color: 'var(--color-danger)' }} />
            <span>Lives:</span>
            <strong style={{ color: lives === 1 ? 'var(--color-danger)' : 'inherit' }}>{lives} / 3</strong>
          </div>
          {bestScore > 0 && (
            <div className="game-stat-card" style={{ color: 'var(--color-warning)' }}>
              <span>Best Score:</span>
              <strong>{bestScore}</strong>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-outline" onClick={handleUseHint} disabled={hintsLeft <= 0 || gameState !== 'recalling'} style={{ padding: '8px 12px', fontSize: '13px' }}>
            <Eye size={14} />
            <span>Auto-Reveal Hint ({hintsLeft})</span>
          </button>
          <button className="btn btn-secondary" onClick={() => startNewGame(difficulty, category)}>
            <RotateCcw size={14} />
            <span>{gameState !== 'idle' ? 'Restart' : 'Start'}</span>
          </button>
        </div>
      </div>

      {/* Word Box */}
      <div style={{ maxWidth: '600px', width: '100%', margin: '0 auto' }}>
        <div className="glass-panel" style={{ padding: '40px 24px', minHeight: '340px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          
          {gameState === 'idle' && (
            <div className="animate-pop">
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>📚</span>
              <h3 style={{ fontSize: '22px', marginBottom: '12px' }}>Word Memory Challenge</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px', maxWidth: '360px' }}>
                Memorize the list of words that appear. After they disappear, click on the target words from the mixed list. Avoid clicking wrong words!
              </p>
              <button className="btn btn-primary" onClick={() => startNewGame(difficulty, category)} style={{ width: '100%', justifyContent: 'center' }}>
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
              <span style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '24px', fontWeight: 600 }}>
                Memorize these {targetWords.length} words:
              </span>
              
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(2, 1fr)', 
                gap: '16px', 
                marginBottom: '40px' 
              }}>
                {targetWords.map((word, idx) => (
                  <div 
                    key={idx}
                    style={{
                      padding: '14px',
                      background: 'rgba(139, 92, 246, 0.08)',
                      border: '1.5px solid var(--color-primary)',
                      color: 'var(--text-primary)',
                      fontSize: '18px',
                      fontWeight: 700,
                      borderRadius: 'var(--border-radius-sm)',
                      boxShadow: 'var(--shadow-glow)'
                    }}
                  >
                    {word}
                  </div>
                ))}
              </div>

              {/* Progress timer bar */}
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
                Select the {targetWords.length} words you memorized ({selectedWords.filter(w => targetWords.includes(w)).length} / {targetWords.length} found):
              </span>

              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', 
                gap: '12px' 
              }}>
                {boardOptions.map((word, idx) => {
                  const isSelected = selectedWords.includes(word);
                  const isCorrectWord = targetWords.includes(word);
                  
                  let btnBg = 'rgba(255,255,255,0.02)';
                  let btnBorder = 'var(--border-color)';
                  let textColor = 'var(--text-primary)';
                  
                  if (isSelected) {
                    if (isCorrectWord) {
                      btnBg = 'rgba(16, 185, 129, 0.15)';
                      btnBorder = 'var(--color-success)';
                      textColor = 'var(--color-success)';
                    } else {
                      btnBg = 'rgba(239, 68, 68, 0.15)';
                      btnBorder = 'var(--color-danger)';
                      textColor = 'var(--color-danger)';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      className="btn"
                      onClick={() => handleWordClick(word)}
                      disabled={isSelected}
                      style={{
                        padding: '12px 6px',
                        background: btnBg,
                        border: `1px solid ${btnBorder}`,
                        color: textColor,
                        fontSize: '14px',
                        fontWeight: 700,
                        borderRadius: 'var(--border-radius-sm)',
                        justifyContent: 'center',
                        wordBreak: 'break-all'
                      }}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {gameState === 'result' && (
            <div className="animate-pop">
              <div style={{ color: 'var(--color-success)' }}>
                <div style={{ fontSize: '64px', marginBottom: '16px' }}>🎉</div>
                <h3 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>Round Cleared!</h3>
                <p style={{ color: 'var(--text-secondary)' }}>Setting up next sequence...</p>
              </div>
            </div>
          )}

          {gameState === 'gameover' && (
            <div className="animate-pop" style={{ width: '100%' }}>
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>💀</span>
              <h2 style={{ fontSize: '28px', color: 'var(--color-danger)', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Game Over</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                You scored <strong style={{ color: 'var(--text-primary)' }}>{score} points</strong> before running out of lives!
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
                <button className="btn btn-primary" onClick={() => startNewGame(difficulty, category)}>Try Again</button>
                <button className="btn btn-secondary" onClick={() => navigate('/')}>Dashboard</button>
              </div>
            </div>
          )}

        </div>
      </div>

    </div>
  );
};

export default WordMemory;
export { WORD_CATEGORIES };
