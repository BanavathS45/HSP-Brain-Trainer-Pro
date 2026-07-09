import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { Play, RotateCcw, HelpCircle, Shuffle, Volume2, Pause, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';

const EMOJI_POOL = [
  '🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍒', '🍑', '🍍', '🥥', '🥝',
  '🥑', '🍆', '🥔', '🥕', '🌽', '🌶️', '🥬', '🥦', '🍄', '🥜', '🌰', '🧀',
  '🍖', '🍗', '🥩', '🥓', '🍔', '🍟', '🍕', '🌭', '🌮', '🌯', '🥚', '🍳'
];

const MemoryMatch = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  const [gridSize, setGridSize] = useState(16); // 16 (4x4), 36 (6x6), 64 (8x8)
  const [cards, setCards] = useState([]);
  const [selectedCards, setSelectedCards] = useState([]);
  const [matches, setMatches] = useState(0);
  const [moves, setMoves] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [isRevealing, setIsRevealing] = useState(false);
  const [bestScore, setBestScore] = useState(null);
  const [gameOver, setGameOver] = useState(false);
  const [reward, setReward] = useState(null);

  const timerRef = useRef(null);

  useEffect(() => {
    const savedBest = localStorage.getItem(`memory_best_${gridSize}`);
    setBestScore(savedBest ? parseInt(savedBest) : null);
    resetGame(gridSize);
    return () => clearInterval(timerRef.current);
  }, [gridSize]);

  useEffect(() => {
    if (isStarted && !isPaused && !gameOver) {
      timerRef.current = setInterval(() => {
        setTimer((t) => t + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isStarted, isPaused, gameOver]);

  const resetGame = (size = gridSize) => {
    clearInterval(timerRef.current);
    const pairCount = size / 2;
    const selectedEmojis = EMOJI_POOL.slice(0, pairCount);
    
    // Duplicate emojis and shuffle
    const deck = [...selectedEmojis, ...selectedEmojis]
      .map((emoji, index) => ({
        id: index,
        emoji,
        isFlipped: false,
        isMatched: false
      }));

    shuffleDeck(deck);
    setCards(deck);
    setSelectedCards([]);
    setMatches(0);
    setMoves(0);
    setTimer(0);
    setIsStarted(false);
    setIsPaused(false);
    setHintsLeft(3);
    setIsRevealing(false);
    setGameOver(false);
    setReward(null);
  };

  const shuffleDeck = (deck) => {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  };

  // Reshuffle only unmatched cards
  const handleShuffleUnmatched = () => {
    if (!isStarted || isPaused || gameOver || isRevealing) return;
    sound.playClick();
    
    const unmatchedIndices = [];
    const unmatchedElements = [];

    cards.forEach((card, index) => {
      if (!card.isMatched) {
        unmatchedIndices.push(index);
        unmatchedElements.push({ ...card });
      }
    });

    if (unmatchedElements.length <= 1) return;

    // Shuffle the elements
    for (let i = unmatchedElements.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [unmatchedElements[i], unmatchedElements[j]] = [unmatchedElements[j], unmatchedElements[i]];
    }

    const newCards = [...cards];
    unmatchedIndices.forEach((cardIndex, i) => {
      newCards[cardIndex] = unmatchedElements[i];
    });

    setCards(newCards);
    setSelectedCards([]); // Clear selection to prevent glitches
  };

  // Hint: briefly reveal all unmatched cards
  const handleUseHint = () => {
    if (hintsLeft <= 0 || isRevealing || isPaused || gameOver) return;
    
    sound.playTone(400, 'sine', 0.15);
    setHintsLeft((h) => h - 1);
    setIsRevealing(true);

    // Flip all unmatched cards face up
    setCards((prevCards) =>
      prevCards.map((card) =>
        card.isMatched ? card : { ...card, isFlipped: true }
      )
    );

    setTimeout(() => {
      // Flip them back face down
      setCards((prevCards) =>
        prevCards.map((card) =>
          card.isMatched ? card : { ...card, isFlipped: false }
        )
      );
      setIsRevealing(false);
    }, 1200);
  };

  const handleCardClick = (id) => {
    if (!isStarted) setIsStarted(true);
    if (isPaused || isRevealing || gameOver) return;

    const clickedCardIndex = cards.findIndex((c) => c.id === id);
    const clickedCard = cards[clickedCardIndex];

    // Ignore already flipped or matched cards
    if (clickedCard.isFlipped || clickedCard.isMatched) return;

    // Limit active selections to 2
    if (selectedCards.length >= 2) return;

    sound.playFlip();

    const updatedCards = [...cards];
    updatedCards[clickedCardIndex] = { ...clickedCard, isFlipped: true };
    setCards(updatedCards);

    const newSelections = [...selectedCards, clickedCardIndex];
    setSelectedCards(newSelections);

    if (newSelections.length === 2) {
      setMoves((m) => m + 1);
      const [firstIdx, secondIdx] = newSelections;
      const card1 = cards[firstIdx];
      const card2 = cards[secondIdx];

      if (card1.emoji === card2.emoji) {
        // MATCH
        setTimeout(() => {
          setCards((prev) => {
            const next = [...prev];
            next[firstIdx].isMatched = true;
            next[secondIdx].isMatched = true;
            return next;
          });
          sound.playMatch();
          setMatches((m) => m + 1);
          setSelectedCards([]);

          // Check win condition
          if (matches + 1 === gridSize / 2) {
            handleGameWin();
          }
        }, 300);
      } else {
        // MISMATCH - Flip back after delay
        setIsRevealing(true);
        setTimeout(() => {
          setCards((prev) => {
            const next = [...prev];
            next[firstIdx].isFlipped = false;
            next[secondIdx].isFlipped = false;
            return next;
          });
          sound.playFailure();
          setSelectedCards([]);
          setIsRevealing(false);
        }, 1000);
      }
    }
  };

  const handleGameWin = () => {
    setGameOver(true);
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    sound.playLevelUp();

    // Calculate score
    // Higher gridSize gives more score, fewer moves gives more score, faster time gives more score.
    const baseScore = gridSize * 15;
    const movesDeduction = moves * 3;
    const timeDeduction = Math.floor(timer / 2);
    const finalScore = Math.max(10, baseScore - movesDeduction - timeDeduction);

    // Save to best score
    const currentBest = localStorage.getItem(`memory_best_${gridSize}`);
    if (!currentBest || finalScore > parseInt(currentBest)) {
      localStorage.setItem(`memory_best_${gridSize}`, finalScore.toString());
      setBestScore(finalScore);
    }

    // Add session to dashboard context
    const rewards = addGameSession('MemoryMatch', {
      score: finalScore,
      timeSeconds: timer,
      moves: moves,
      difficulty: gridSize,
      won: true
    });
    setReward(rewards);
  };

  const getGridCols = () => {
    if (gridSize === 16) return 'repeat(4, 1fr)';
    if (gridSize === 36) return 'repeat(6, 1fr)';
    return 'repeat(8, 1fr)';
  };

  const formatTime = (secs) => {
    const minutes = Math.floor(secs / 60);
    const seconds = secs % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  return (
    <div className="game-container animate-fade-in">
      
      {/* Game Title Header */}
      <div className="game-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="icon-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={16} />
          </button>
          <h2 style={{ fontSize: '24px', margin: 0 }}>Memory Match Pro</h2>
        </div>

        {/* Level Toggles */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className={`btn ${gridSize === 16 ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => setGridSize(16)}>4x4</button>
          <button className={`btn ${gridSize === 36 ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => setGridSize(36)}>6x6</button>
          <button className={`btn ${gridSize === 64 ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => setGridSize(64)}>8x8</button>
        </div>
      </div>

      {/* Statistics Row */}
      <div className="game-stats-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="game-stat-card">
            <span>Moves:</span>
            <strong>{moves}</strong>
          </div>
          <div className="game-stat-card">
            <span>Matches:</span>
            <strong>{matches} / {gridSize / 2}</strong>
          </div>
          <div className="game-stat-card">
            <span>Time:</span>
            <strong>{formatTime(timer)}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          {bestScore !== null && (
            <div className="game-stat-card" style={{ color: 'var(--color-warning)' }}>
              <span>Best Score:</span>
              <strong>{bestScore} pts</strong>
            </div>
          )}

          <button className="btn btn-secondary" onClick={() => setIsPaused(!isPaused)} disabled={!isStarted || gameOver}>
            <Pause size={14} />
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button className="btn btn-secondary" onClick={() => resetGame()}>
            <RotateCcw size={14} />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Game board */}
      <div className="game-body glass-panel" style={{ position: 'relative' }}>
        {isPaused && (
          <div className="modal-overlay" style={{ position: 'absolute', background: 'rgba(10, 13, 22, 0.9)', zIndex: 10 }}>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ fontSize: '32px', marginBottom: '16px' }}>Game Paused</h2>
              <button className="btn btn-primary" onClick={() => setIsPaused(false)}>Resume Game</button>
            </div>
          </div>
        )}

        <div 
          className="memory-grid" 
          style={{ 
            gridTemplateColumns: getGridCols(), 
            maxWidth: gridSize === 64 ? '700px' : '500px',
            gap: gridSize === 64 ? '6px' : '12px'
          }}
        >
          {cards.map((card) => (
            <div
              key={card.id}
              className={`card-container ${card.isFlipped || card.isMatched ? 'flipped' : ''} ${card.isMatched ? 'matched' : ''}`}
              onClick={() => handleCardClick(card.id)}
              style={{ pointerEvents: (isPaused || isRevealing || card.isMatched) ? 'none' : 'auto' }}
            >
              <div className="card-inner">
                <div className="card-front">
                  <span style={{ fontSize: gridSize === 64 ? '18px' : gridSize === 36 ? '24px' : '32px' }}>❓</span>
                </div>
                <div className="card-back">
                  <span style={{ fontSize: gridSize === 64 ? '18px' : gridSize === 36 ? '24px' : '32px' }}>
                    {card.emoji}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Controls (Hints / Shuffler) */}
      <div className="game-controls">
        <button 
          className="btn btn-outline" 
          onClick={handleUseHint} 
          disabled={hintsLeft <= 0 || isRevealing || !isStarted || gameOver}
          style={{ borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}
        >
          <HelpCircle size={16} />
          <span>Reveal Hint ({hintsLeft} left)</span>
        </button>

        <button 
          className="btn btn-outline" 
          onClick={handleShuffleUnmatched}
          disabled={isRevealing || !isStarted || gameOver}
          style={{ borderColor: 'var(--color-secondary)', color: 'var(--color-secondary)' }}
        >
          <Shuffle size={16} />
          <span>Shuffle Remaining</span>
        </button>
      </div>

      {/* Completion Modal */}
      {gameOver && (
        <div className="modal-overlay">
          <div className="modal-content text-center animate-pop" style={{ textAlign: 'center' }}>
            <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>🏆</span>
            <h2 style={{ fontSize: '28px', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Victory!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
              You matched all pairs in <strong style={{ color: 'var(--text-primary)' }}>{moves} moves</strong> and <strong style={{ color: 'var(--text-primary)' }}>{formatTime(timer)}</strong>!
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
              <button className="btn btn-primary" onClick={() => resetGame()}>Play Again</button>
              <button className="btn btn-secondary" onClick={() => navigate('/')}>Dashboard</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default MemoryMatch;
