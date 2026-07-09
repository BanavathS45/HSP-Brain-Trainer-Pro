import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { ALL_EMOJIS } from './Leaderboard';
import { 
  Brain, Trophy, Play, Star, Calendar, 
  Sparkles, Zap, Flame, Coins, CheckCircle, 
  HelpCircle, ChevronRight, History
} from 'lucide-react';

const GAMES_METADATA = [
  { id: 'memory-match', path: '/games/memory-match', name: 'Memory Match Pro', category: 'Memory', desc: 'Flip and match hidden card pairs in minimal moves.', emoji: '🃏', gradient: 'var(--gradient-memory)' },
  { id: 'sudoku', path: '/games/sudoku', name: 'Sudoku Master', category: 'Logic', desc: 'Solve classic logical number placement puzzles.', emoji: '🔢', gradient: 'var(--gradient-logic)' },
  { id: 'simon', path: '/games/simon', name: 'Simon Says', category: 'Memory', desc: 'Repeat the growing sequence of light and sound keys.', emoji: '🔴', gradient: 'var(--gradient-memory)' },
  { id: 'number-memory', path: '/games/number-memory', name: 'Number Recall', category: 'Memory', desc: 'Memorize and type increasingly long digit strings.', emoji: '🧮', gradient: 'var(--gradient-memory)' },
  { id: 'pattern', path: '/games/pattern', name: 'Pattern Finder', category: 'Logic', desc: 'Identify the next logical item in a visual sequence.', emoji: '🌀', gradient: 'var(--gradient-logic)' },
  { id: 'math-game', path: '/games/math', name: 'Math Challenge', category: 'Math', desc: 'Solve quick arithmetic problems under time pressure.', emoji: '⚡', gradient: 'var(--gradient-math)' },
  { id: 'word-memory', path: '/games/word-memory', name: 'Word Memory', category: 'Memory', desc: 'Memorize a word list, then identify them from a mix.', emoji: '📚', gradient: 'var(--gradient-memory)' },
  { id: 'reaction-time', path: '/games/reaction-time', name: 'Reaction Test', category: 'Focus', desc: 'Test your reflexes and measure your response time.', emoji: '⏱️', gradient: 'var(--gradient-focus)' },
  { id: 'color-match', path: '/games/color-match', name: 'Color Match', category: 'Focus', desc: 'Stroop effect challenge: Match color names and ink colors.', emoji: '🎨', gradient: 'var(--gradient-focus)' },
  { id: 'maze', path: '/games/maze', name: 'Maze Escape', category: 'Logic', desc: 'Navigate a randomly generated maze to the exit.', emoji: '🌀', gradient: 'var(--gradient-logic)' }
];

const Dashboard = () => {
  const { 
    profile, gameHistory, dailyChallenges, dailyClaimed, claimDailyBonus, getPlayerLevel, getXpProgress 
  } = useGame();
  
  const navigate = useNavigate();
  const [claimMessage, setClaimMessage] = useState('');
  
  const currentLevelInfo = getXpProgress();
  const activeAvatarObj = ALL_EMOJIS[profile.avatar] || '🧠';

  const handleClaimReward = () => {
    if (dailyClaimed) return;
    const bonus = claimDailyBonus();
    if (bonus) {
      setClaimMessage(`Claimed! +${bonus.xp} XP & +${bonus.coins} Coins!`);
      setTimeout(() => setClaimMessage(''), 4000);
    }
  };

  if (!profile.username) return null;

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Top Banner Row: Profile Summary & Daily rewards */}
      <div className="dashboard-grid">
        
        {/* Profile Card */}
        <div className="glass-panel" style={{ display: 'flex', gap: '20px', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute',
            top: '-20px',
            left: '-20px',
            width: '100px',
            height: '100px',
            background: 'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 60%)',
            borderRadius: '50%'
          }}></div>
          
          <div style={{ fontSize: '64px', background: 'rgba(255,255,255,0.03)', width: '100px', height: '100px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', border: '1px solid var(--border-color)' }}>
            {activeAvatarObj}
          </div>

          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '24px', margin: '0 0 4px 0' }}>Welcome, {profile.username}!</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span className="badge badge-purple">Level {currentLevelInfo.level}</span>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{profile.xp} total XP</span>
            </div>
            
            {/* XP progress bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '2px', fontWeight: 600 }}>
                <span style={{ color: 'var(--text-muted)' }}>LEVEL PROGRESS</span>
                <span>{currentLevelInfo.percentage}%</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${currentLevelInfo.percentage}%`,
                  background: 'var(--gradient-primary)',
                  borderRadius: '4px'
                }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Daily Bonus Claim Panel */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', position: 'relative' }}>
          <h3 style={{ fontSize: '18px', marginBottom: '6px', fontFamily: 'var(--font-heading)' }}>Daily Login Bonus</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            Current streak: <strong style={{ color: 'var(--color-warning)' }}>{profile.streak} days</strong>
          </p>

          {dailyClaimed ? (
            <div style={{ color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
              <CheckCircle size={20} />
              <span>Claimed Today!</span>
            </div>
          ) : (
            <button 
              className="btn btn-warning" 
              onClick={handleClaimReward}
              style={{ animation: 'pulse-glow 2s infinite', fontWeight: 700 }}
            >
              <Sparkles size={16} /> Claim Daily Reward
            </button>
          )}

          {claimMessage && (
            <div className="animate-pop" style={{ position: 'absolute', bottom: '8px', fontSize: '12px', color: 'var(--color-success)', fontWeight: 600 }}>
              {claimMessage}
            </div>
          )}
        </div>
      </div>

      {/* Second Row: Daily Challenges & Recent Activity */}
      <div className="dashboard-grid">
        
        {/* Daily Challenges */}
        <div className="glass-panel">
          <h3 style={{ fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={20} className="text-secondary" style={{ color: 'var(--color-secondary)' }} />
            Daily Challenges
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {dailyChallenges.map((challenge, idx) => {
              const isCompleted = challenge.type === 'reaction_time' 
                ? challenge.current <= challenge.target
                : challenge.current >= challenge.target;

              const percent = challenge.type === 'reaction_time'
                ? (isCompleted ? 100 : 0)
                : Math.min(100, Math.floor((challenge.current / challenge.target) * 100));

              return (
                <div key={idx} style={{ 
                  padding: '12px 16px', 
                  borderRadius: 'var(--border-radius-sm)', 
                  background: isCompleted ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${isCompleted ? 'rgba(16, 185, 129, 0.2)' : 'var(--border-color)'}`
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 600, fontSize: '14px', textDecoration: isCompleted ? 'line-through' : 'none', color: isCompleted ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                      {challenge.text}
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: isCompleted ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                      {challenge.type === 'reaction_time' 
                        ? (isCompleted ? `${challenge.current} ms` : 'Not yet')
                        : `${challenge.current}/${challenge.target}`
                      }
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ flex: 1, height: '6px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%',
                        width: `${percent}%`,
                        background: isCompleted ? 'var(--color-success)' : 'var(--color-secondary)',
                        borderRadius: '3px'
                      }}></div>
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-warning)', whiteSpace: 'nowrap' }}>
                      +{challenge.xp} XP / +{challenge.coins} c
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Session History */}
        <div className="glass-panel">
          <h3 style={{ fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={20} className="text-primary" />
            Recent Brain Activity
          </h3>

          {gameHistory.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '140px', color: 'var(--text-muted)', fontSize: '14px' }}>
              <Brain size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
              <p>No games played yet. Let's start!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {gameHistory.slice(0, 4).map((session) => (
                <div key={session.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 'var(--border-radius-sm)', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)' }}>
                  <div>
                    <h5 style={{ fontSize: '14px', margin: 0 }}>
                      {GAMES_METADATA.find(g => g.id === session.gameName.toLowerCase().replace(/[^a-z0-9]/g, ''))?.name || session.gameName}
                    </h5>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {new Date(session.date).toLocaleDateString()} &bull; {session.won ? 'Completed' : 'Attempted'}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)' }}>+{session.xpEarned} XP</span>
                    <span style={{ fontSize: '11px', color: 'var(--color-warning)', fontWeight: 600 }}>+{session.coinsEarned} coins</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Game Selection Arena */}
      <div>
        <h2 style={{ fontSize: '24px', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>Brain Training Arena</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>Select a cognitive training game below to level up your brain metrics.</p>
        
        <div className="games-grid">
          {GAMES_METADATA.map((game) => (
            <div 
              key={game.id} 
              className="glass-panel glass-panel-hover" 
              style={{ 
                display: 'flex', 
                flexDirection: 'column',
                height: '100%',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              {/* Card Category Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                  {game.category}
                </span>
                <span style={{ fontSize: '32px' }}>{game.emoji}</span>
              </div>

              {/* Card Body */}
              <div style={{ flex: 1, marginBottom: '20px' }}>
                <h3 style={{ fontSize: '18px', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>{game.name}</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{game.desc}</p>
              </div>

              {/* Play Button */}
              <button 
                className="btn btn-primary" 
                onClick={() => navigate(game.path)}
                style={{ 
                  width: '100%', 
                  background: game.gradient,
                  justifyContent: 'center',
                  fontWeight: 700
                }}
              >
                <span>Play Now</span>
                <Play size={14} fill="currentColor" />
              </button>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
