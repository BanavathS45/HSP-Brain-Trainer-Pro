import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { Trophy, Clock, Zap, Star } from 'lucide-react';
import { AVATAR_OPTIONS } from './Auth';

const GAMES_LIST = [
  { id: 'MemoryMatch', name: 'Memory Match' },
  { id: 'Sudoku', name: 'Sudoku' },
  { id: 'Simon', name: 'Simon Says' },
  { id: 'NumberMemory', name: 'Number Memory' },
  { id: 'Pattern', name: 'Pattern Recognition' },
  { id: 'MathGame', name: 'Math Challenge' },
  { id: 'WordMemory', name: 'Word Memory' },
  { id: 'ReactionTime', name: 'Reaction Time' },
  { id: 'ColorMatch', name: 'Color Match' },
  { id: 'Maze', name: 'Maze Escape' }
];

const ALL_EMOJIS = {
  avatar1: '🧠', avatar2: '⚡', avatar3: '🎓', avatar4: '🕵️',
  avatar5: '🤖', avatar6: '🦄', avatar7: '🚀', avatar8: '💎',
  avatar9: '👑', avatar10: '👽', avatar11: '🦊', avatar12: '🐉'
};

const Leaderboard = () => {
  const { leaderboards } = useGame();
  const [selectedGame, setSelectedGame] = useState('MemoryMatch');

  const scores = leaderboards[selectedGame] || [];

  const getRankBadge = (index) => {
    if (index === 0) return <span style={{ fontSize: '20px' }}>🥇</span>;
    if (index === 1) return <span style={{ fontSize: '20px' }}>🥈</span>;
    if (index === 2) return <span style={{ fontSize: '20px' }}>🥉</span>;
    return <span style={{ fontWeight: 700, color: 'var(--text-muted)' }}>#{index + 1}</span>;
  };

  const getScoreDisplay = (entry) => {
    if (selectedGame === 'ReactionTime') {
      return `${entry.score} ms`;
    }
    if (selectedGame === 'Sudoku' || selectedGame === 'Maze') {
      const minutes = Math.floor(entry.time / 60);
      const seconds = entry.time % 60;
      const formattedTime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
      return (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{formattedTime}</span>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
            {entry.difficulty || 'Normal'}
          </span>
        </div>
      );
    }
    return (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{entry.score} pts</span>
        {entry.difficulty && (
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Level: {entry.difficulty}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Page Header */}
      <div style={{ textAlign: 'center', marginBottom: '12px' }}>
        <h1 style={{ fontSize: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
          <Trophy size={36} className="text-warning" style={{ color: 'var(--color-warning)' }} />
          Global Leaderboards
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Compare your scores with local records and challenge yourself.
        </p>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        gap: '8px',
        overflowX: 'auto',
        paddingBottom: '8px',
        whiteSpace: 'nowrap',
        borderBottom: '1px solid var(--border-color)'
      }}>
        {GAMES_LIST.map((game) => (
          <button
            key={game.id}
            className={`btn ${selectedGame === game.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSelectedGame(game.id)}
            style={{ padding: '8px 16px', fontSize: '14px', borderRadius: '20px' }}
          >
            {game.name}
          </button>
        ))}
      </div>

      {/* Leaderboard Board */}
      <div className="glass-panel" style={{ padding: '0px', overflow: 'hidden' }}>
        {scores.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 24px' }}>
            <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px' }}>🏆</span>
            <h3 style={{ fontSize: '20px', marginBottom: '8px' }}>No records set yet!</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto' }}>
              Play this game and finish with a high score to establish a place on the leaderboards!
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.02)' }}>
                  <th style={{ padding: '16px 24px', width: '80px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 700 }}>RANK</th>
                  <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 700 }}>PLAYER</th>
                  <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 700 }}>SCORE / RESULT</th>
                  <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 700 }}>DATE</th>
                </tr>
              </thead>
              <tbody>
                {scores.map((entry, index) => (
                  <tr 
                    key={index} 
                    style={{ 
                      borderBottom: index === scores.length - 1 ? 'none' : '1px solid var(--border-color)',
                      background: index === 0 ? 'rgba(251, 191, 36, 0.03)' : 'transparent',
                      transition: 'background var(--transition-fast)'
                    }}
                    className="glass-panel-hover"
                  >
                    <td style={{ padding: '18px 24px' }}>
                      {getRankBadge(index)}
                    </td>
                    <td style={{ padding: '18px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '24px' }}>{ALL_EMOJIS[entry.avatar] || '🧠'}</span>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{entry.username}</span>
                      </div>
                    </td>
                    <td style={{ padding: '18px 24px' }}>
                      {getScoreDisplay(entry)}
                    </td>
                    <td style={{ padding: '18px 24px', color: 'var(--text-muted)', fontSize: '14px' }}>
                      {entry.date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default Leaderboard;
export { ALL_EMOJIS };
