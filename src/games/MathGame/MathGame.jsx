import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import sound from '../../utils/sound';
import { ArrowLeft, Play, RotateCcw, Heart, Zap, Award } from 'lucide-react';
import confetti from 'canvas-confetti';

const MathGame = () => {
  const { addGameSession } = useGame();
  const navigate = useNavigate();

  const [difficulty, setDifficulty] = useState('easy'); // easy, medium, hard, expert
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(15); // 15s per question
  
  const [gameState, setGameState] = useState('idle'); // 'idle', 'playing', 'gameover'
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(null);
  const [bestScore, setBestScore] = useState(0);
  const [reward, setReward] = useState(null);

  const questionTimerRef = useRef(null);
  const startTimeRef = useRef(null);

  useEffect(() => {
    const savedBest = localStorage.getItem('math_best_score');
    setBestScore(savedBest ? parseInt(savedBest) : 0);
    return () => clearInterval(questionTimerRef.current);
  }, []);

  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0 && !isAnswered) {
      questionTimerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(questionTimerRef.current);
            handleTimeOut();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(questionTimerRef.current);
    }
    return () => clearInterval(questionTimerRef.current);
  }, [gameState, timeLeft, isAnswered]);

  const generateQuestion = (diff = difficulty) => {
    let a, b, answer, operator, questionText;
    let options = [];

    if (diff === 'easy') {
      const mode = Math.random() > 0.5 ? '+' : '-';
      if (mode === '+') {
        a = Math.floor(Math.random() * 20) + 1;
        b = Math.floor(Math.random() * 20) + 1;
        answer = a + b;
        operator = '+';
      } else {
        a = Math.floor(Math.random() * 20) + 5;
        b = Math.floor(Math.random() * a) + 1;
        answer = a - b;
        operator = '-';
      }
      questionText = `${a} ${operator} ${b} = ?`;
    } 
    
    else if (diff === 'medium') {
      const mode = Math.floor(Math.random() * 3); // +, -, *
      if (mode === 0) {
        a = Math.floor(Math.random() * 80) + 10;
        b = Math.floor(Math.random() * 80) + 10;
        answer = a + b;
        operator = '+';
      } else if (mode === 1) {
        a = Math.floor(Math.random() * 100) + 20;
        b = Math.floor(Math.random() * a) + 1;
        answer = a - b;
        operator = '-';
      } else {
        a = Math.floor(Math.random() * 10) + 2;
        b = Math.floor(Math.random() * 10) + 2;
        answer = a * b;
        operator = '&times;';
      }
      questionText = `${a} ${operator} ${b} = ?`;
    } 
    
    else if (diff === 'hard') {
      const mode = Math.floor(Math.random() * 3); // *, /, %
      if (mode === 0) {
        a = Math.floor(Math.random() * 20) + 5;
        b = Math.floor(Math.random() * 12) + 2;
        answer = a * b;
        operator = '&times;';
        questionText = `${a} ${operator} ${b} = ?`;
      } else if (mode === 1) {
        b = Math.floor(Math.random() * 10) + 3;
        answer = Math.floor(Math.random() * 12) + 2;
        a = b * answer; // ensures no remainder
        operator = '&divide;';
        questionText = `${a} ${operator} ${b} = ?`;
      } else {
        const percentages = [10, 20, 25, 50, 75];
        const pct = percentages[Math.floor(Math.random() * percentages.length)];
        const values = [40, 80, 100, 120, 160, 200, 300, 400];
        const val = values[Math.floor(Math.random() * values.length)];
        answer = (pct / 100) * val;
        questionText = `${pct}% of ${val} = ?`;
      }
    } 
    
    else {
      // expert
      const mode = Math.floor(Math.random() * 3); // percentage, multi-step, larger math
      if (mode === 0) {
        const pct = (Math.floor(Math.random() * 6) + 1) * 5; // e.g. 5, 10, 15, 20, 25, 30
        const val = (Math.floor(Math.random() * 20) + 1) * 20; // values up to 400
        answer = (pct / 100) * val;
        questionText = `${pct}% of ${val} = ?`;
      } else if (mode === 1) {
        // (A + B) * C
        a = Math.floor(Math.random() * 10) + 2;
        b = Math.floor(Math.random() * 10) + 2;
        const c = Math.floor(Math.random() * 5) + 2;
        answer = (a + b) * c;
        questionText = `(${a} + ${b}) &times; ${c} = ?`;
      } else {
        a = Math.floor(Math.random() * 25) + 5;
        b = Math.floor(Math.random() * 25) + 5;
        answer = a * b;
        questionText = `${a} &times; ${b} = ?`;
      }
    }

    // Generate option distractors
    options.push(answer);
    while (options.length < 4) {
      let offset = Math.floor(Math.random() * 10) + 1;
      if (Math.random() > 0.5) offset = -offset;
      const distractor = answer + offset;
      
      if (!options.includes(distractor) && distractor >= 0) {
        options.push(distractor);
      }
    }

    // Shuffle options
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }

    setCurrentQuestion({
      questionHtml: questionText,
      answer,
      options
    });
    
    setIsAnswered(false);
    setSelectedOption(null);
    setIsCorrect(null);
    setTimeLeft(15);
    startTimeRef.current = Date.now();
  };

  const startNewGame = (diff = difficulty) => {
    setScore(0);
    setCombo(0);
    setLives(3);
    setDifficulty(diff);
    setGameState('playing');
    setReward(null);
    sound.playLevelUp();
    generateQuestion(diff);
  };

  const handleOptionSelect = (option) => {
    if (isAnswered || gameState !== 'playing') return;

    setSelectedOption(option);
    setIsAnswered(true);

    const correct = option === currentQuestion.answer;
    setIsCorrect(correct);

    if (correct) {
      const answerTimeSecs = (Date.now() - startTimeRef.current) / 1000;
      
      // Points calculation
      let pointsEarned = 10;
      let isSpeedBonus = false;

      // Speed bonus: answered in under 3 seconds
      if (answerTimeSecs <= 3) {
        pointsEarned += 5;
        isSpeedBonus = true;
        sound.playTone(880, 'sine', 0.1, 0.2);
      }

      // Combo multiplier
      const newCombo = combo + 1;
      setCombo(newCombo);
      
      const multiplier = Math.floor(newCombo / 5) + 1; // x2 at combo 5, x3 at combo 10...
      pointsEarned *= multiplier;

      setScore((s) => s + pointsEarned);
      sound.playCombo(newCombo);

      // Auto advance
      setTimeout(() => {
        generateQuestion();
      }, 850);

    } else {
      sound.playFailure();
      setCombo(0);
      const nextLives = lives - 1;
      setLives(nextLives);

      if (nextLives <= 0) {
        setTimeout(handleGameOver, 1000);
      } else {
        setTimeout(() => {
          generateQuestion();
        }, 1500);
      }
    }
  };

  const handleTimeOut = () => {
    setIsAnswered(true);
    sound.playFailure();
    setCombo(0);
    const nextLives = lives - 1;
    setLives(nextLives);

    if (nextLives <= 0) {
      setTimeout(handleGameOver, 1000);
    } else {
      setTimeout(() => {
        generateQuestion();
      }, 1500);
    }
  };

  const handleGameOver = () => {
    setGameState('gameover');
    sound.playGameOver();

    // Update best score
    const finalScore = score;
    const currentBest = localStorage.getItem('math_best_score');
    if (!currentBest || finalScore > parseInt(currentBest)) {
      localStorage.setItem('math_best_score', finalScore.toString());
      setBestScore(finalScore);
    }

    // Submit session
    const rewards = addGameSession('MathGame', {
      score: finalScore,
      timeSeconds: 0,
      moves: score,
      difficulty: difficulty,
      won: finalScore >= 50
    });

    if (finalScore >= 50) {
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
          <h2 style={{ fontSize: '24px', margin: 0 }}>Math Challenge</h2>
        </div>

        {/* Difficulty buttons */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {['easy', 'medium', 'hard', 'expert'].map((diff) => (
            <button
              key={diff}
              className={`btn ${difficulty === diff ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 12px', fontSize: '12px', textTransform: 'capitalize' }}
              onClick={() => startNewGame(diff)}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {/* Info row */}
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
          <div className="game-stat-card" style={{ color: combo >= 5 ? 'var(--color-warning)' : 'inherit' }}>
            <Zap size={16} fill={combo >= 5 ? 'currentColor' : 'none'} />
            <span>Combo:</span>
            <strong>{combo}</strong>
          </div>
          <div className="game-stat-card" style={{ color: timeLeft <= 4 ? 'var(--color-danger)' : 'inherit' }}>
            <span>Time:</span>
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

        <button className="btn btn-secondary" onClick={() => startNewGame(difficulty)}>
          <RotateCcw size={14} />
          <span>{gameState !== 'idle' ? 'Restart' : 'Start'}</span>
        </button>
      </div>

      {/* Question panel */}
      <div style={{ maxWidth: '500px', width: '100%', margin: '0 auto' }}>
        <div className="glass-panel" style={{ padding: '40px 24px', minHeight: '340px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          
          {gameState === 'idle' && (
            <div className="animate-pop">
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>⚡</span>
              <h3 style={{ fontSize: '22px', marginBottom: '12px' }}>Math Brain Challenge</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px', maxWidth: '360px' }}>
                Solve arithmetic questions as quickly as possible. Answer in under 3 seconds for speed points, and build combinations to multiply your scores! One wrong answer breaks your combo.
              </p>
              <button className="btn btn-primary" onClick={() => startNewGame(difficulty)} style={{ width: '100%', justifyContent: 'center' }}>
                Start Game
              </button>
            </div>
          )}

          {gameState === 'playing' && currentQuestion && (
            <div style={{ width: '100%' }}>
              
              {/* Equation */}
              <div 
                style={{ 
                  fontSize: '44px', 
                  fontWeight: 800, 
                  color: 'var(--text-primary)', 
                  fontFamily: 'var(--font-heading)',
                  marginBottom: '40px'
                }}
                dangerouslySetInnerHTML={{ __html: currentQuestion.questionHtml }}
              />

              {/* Progress question timer bar */}
              <div style={{ width: '80%', height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden', margin: '0 auto 40px' }}>
                <div style={{
                  height: '100%',
                  width: `${(timeLeft / 15) * 100}%`,
                  background: timeLeft <= 4 ? 'var(--color-danger)' : 'var(--color-secondary)',
                  borderRadius: '2px',
                  transition: 'width 1s linear'
                }}></div>
              </div>

              {/* Options */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedOption === option;
                  let btnBg = 'rgba(255,255,255,0.03)';
                  let btnBorder = 'var(--border-color)';
                  
                  if (isAnswered) {
                    if (option === currentQuestion.answer) {
                      btnBg = 'rgba(16, 185, 129, 0.15)';
                      btnBorder = 'var(--color-success)';
                    } else if (isSelected) {
                      btnBg = 'rgba(239, 68, 68, 0.15)';
                      btnBorder = 'var(--color-danger)';
                    }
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
                        fontSize: '22px',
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
              <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>💀</span>
              <h2 style={{ fontSize: '28px', color: 'var(--color-danger)', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Game Over</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                You ran out of lives with a score of <strong style={{ color: 'var(--text-primary)' }}>{score} points</strong>!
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
                <button className="btn btn-primary" onClick={() => startNewGame(difficulty)}>Try Again</button>
                <button className="btn btn-secondary" onClick={() => navigate('/')}>Dashboard</button>
              </div>
            </div>
          )}

        </div>
      </div>

    </div>
  );
};

export default MathGame;
