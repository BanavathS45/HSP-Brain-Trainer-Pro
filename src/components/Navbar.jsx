import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { Brain, Trophy, Volume2, VolumeX, Sun, Moon, Flame, Coins, User, RotateCcw } from 'lucide-react';

const Navbar = () => {
  const { profile, theme, isMuted, toggleTheme, toggleMute, getPlayerLevel } = useGame();
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <div className="nav-logo" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
        <Brain size={28} className="logo-icon" />
        <span>HSP Brain Trainer Pro</span>
      </div>

      <div className="nav-actions">
        {profile.username && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginRight: '16px' }} className="nav-stats">
            {/* Streak */}
            <div className="badge badge-amber" title="Daily Login Streak">
              <Flame size={16} fill="currentColor" />
              <span>{profile.streak} Days</span>
            </div>

            {/* Coins */}
            <div className="badge badge-cyan" title="Coins" style={{ cursor: 'pointer' }} onClick={() => navigate('/profile')}>
              <Coins size={16} fill="currentColor" />
              <span>{profile.coins}</span>
            </div>

            {/* Level */}
            <div className="badge badge-purple" title="Player Level">
              <User size={16} />
              <span>Lvl {getPlayerLevel()}</span>
            </div>
          </div>
        )}

        {/* Navigation links */}
        <nav style={{ display: 'flex', gap: '8px' }}>
          <button className="icon-btn" onClick={() => navigate('/leaderboard')} title="Leaderboards">
            <Trophy size={18} />
          </button>
          
          <button className="icon-btn" onClick={toggleMute} title={isMuted ? "Unmute sounds" : "Mute sounds"}>
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <button className="icon-btn" onClick={toggleTheme} title="Toggle Theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {profile.username && (
            <button className="icon-btn" onClick={() => navigate('/profile')} title="Profile settings">
              <User size={18} />
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
