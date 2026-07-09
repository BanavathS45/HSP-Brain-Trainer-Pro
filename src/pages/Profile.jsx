import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { AVATAR_OPTIONS } from './Auth';
import { User, ShieldAlert, Sparkles, Coins, Check, Lock, Edit2, CheckSquare } from 'lucide-react';
import sound from '../utils/sound';

const SHOP_AVATARS = [
  { id: 'avatar4', emoji: '🕵️', label: 'Detective', cost: 30 },
  { id: 'avatar5', emoji: '🤖', label: 'Cyborg', cost: 40 },
  { id: 'avatar6', emoji: '🦄', label: 'Pegasus', cost: 50 },
  { id: 'avatar7', emoji: '🚀', label: 'Cosmonaut', cost: 60 },
  { id: 'avatar8', emoji: '💎', label: 'Diamond', cost: 80 },
  { id: 'avatar9', emoji: '👑', label: 'Royalty', cost: 100 },
  { id: 'avatar10', emoji: '👽', label: 'Martian', cost: 120 },
  { id: 'avatar11', emoji: '🦊', label: 'Kitsune', cost: 150 },
  { id: 'avatar12', emoji: '🐉', label: 'Dragon', cost: 200 }
];

const ALL_AVATARS = [...AVATAR_OPTIONS.slice(0, 3), ...SHOP_AVATARS];

const Profile = () => {
  const { profile, ACHIEVEMENTS_LIST, updateProfile, buyAvatar, resetAllProgress, getPlayerLevel, getXpProgress } = useGame();
  
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState(profile.username);
  const [nameError, setNameError] = useState('');
  const [resetConfirm, setResetConfirm] = useState(0); // 0: initial, 1: clicked once, 2: double confirmed

  const currentLevelInfo = getXpProgress();

  const handleSaveName = () => {
    if (!tempName.trim()) {
      setNameError('Username cannot be empty');
      return;
    }
    if (tempName.length > 15) {
      setNameError('Username must be under 15 characters');
      return;
    }
    updateProfile({ username: tempName.trim() });
    setEditingName(false);
    setNameError('');
    sound.playSuccess();
  };

  const handleSelectAvatar = (avatarId) => {
    if (profile.unlockedAvatars.includes(avatarId)) {
      updateProfile({ avatar: avatarId });
      sound.playClick();
    }
  };

  const handleBuyAvatar = (avatar) => {
    if (profile.coins >= avatar.cost) {
      const success = buyAvatar(avatar.id, avatar.cost);
      if (success) {
        updateProfile({ avatar: avatar.id });
      }
    } else {
      sound.playFailure();
      alert("Not enough coins! Play more games or complete challenges to earn coins.");
    }
  };

  const handleReset = () => {
    if (resetConfirm === 0) {
      setResetConfirm(1);
      sound.playClick();
    } else if (resetConfirm === 1) {
      setResetConfirm(2);
      resetAllProgress();
      window.location.reload(); // refresh to reset app state completely
    }
  };

  const activeAvatarObj = ALL_AVATARS.find(a => a.id === profile.avatar) || ALL_AVATARS[0];

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Top Banner / Hero Profile */}
      <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap', position: 'relative' }}>
        <div style={{
          fontSize: '72px',
          background: 'rgba(255, 255, 255, 0.05)',
          width: '120px',
          height: '120px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '2px solid var(--color-primary)',
          boxShadow: 'var(--shadow-glow)'
        }}>
          {activeAvatarObj.emoji}
        </div>

        <div style={{ flex: 1, minWidth: '250px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            {editingName ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    className="form-input"
                    style={{ padding: '6px 12px', width: '200px' }}
                    maxLength={15}
                  />
                  <button className="btn btn-primary" style={{ padding: '6px 12px' }} onClick={handleSaveName}>Save</button>
                  <button className="btn btn-secondary" style={{ padding: '6px 12px' }} onClick={() => { setEditingName(false); setTempName(profile.username); }}>Cancel</button>
                </div>
                {nameError && <span style={{ color: 'var(--color-danger)', fontSize: '12px' }}>{nameError}</span>}
              </div>
            ) : (
              <>
                <h1 style={{ fontSize: '28px', margin: 0 }}>{profile.username}</h1>
                <button className="icon-btn" style={{ width: '28px', height: '28px' }} onClick={() => setEditingName(true)}>
                  <Edit2 size={12} />
                </button>
              </>
            )}
          </div>

          <p style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span className="badge badge-purple">Level {currentLevelInfo.level}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              {profile.xp} total XP
            </span>
          </p>

          {/* Level Progress Bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px', fontWeight: 600 }}>
              <span style={{ color: 'var(--text-secondary)' }}>XP PROGRESS</span>
              <span>{currentLevelInfo.xpInLevel} / {currentLevelInfo.totalLevelXp} XP</span>
            </div>
            <div style={{ width: '100%', height: '12px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
              <div style={{
                height: '100%',
                width: `${currentLevelInfo.percentage}%`,
                background: 'var(--gradient-primary)',
                borderRadius: '6px',
                transition: 'width var(--transition-slow)'
              }}></div>
            </div>
          </div>
        </div>

        {/* Currency and Streaks widget */}
        <div style={{ display: 'flex', gap: '16px' }} className="stats-box">
          <div className="glass-panel" style={{ padding: '16px', textAlign: 'center', minWidth: '100px', flex: 1 }}>
            <div style={{ color: 'var(--color-warning)', display: 'flex', justifyContent: 'center', marginBottom: '4px' }}>
              <Coins size={24} fill="currentColor" />
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{profile.coins}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Coins Balance</div>
          </div>
          <div className="glass-panel" style={{ padding: '16px', textAlign: 'center', minWidth: '100px', flex: 1 }}>
            <div style={{ color: 'var(--color-accent)', display: 'flex', justifyContent: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '24px' }}>🔥</span>
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{profile.streak}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Day Streak</div>
          </div>
        </div>
      </div>

      {/* Avatar Customization & Shop */}
      <div>
        <h2 style={{ fontSize: '22px', marginBottom: '16px', fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={20} className="text-purple" />
          Avatar Customization & Shop
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '16px' }}>
          {ALL_AVATARS.map((avatar) => {
            const isUnlocked = profile.unlockedAvatars.includes(avatar.id);
            const isActive = profile.avatar === avatar.id;
            const isStarter = AVATAR_OPTIONS.some(a => a.id === avatar.id);
            
            return (
              <div
                key={avatar.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '16px 12px',
                  borderRadius: 'var(--border-radius-md)',
                  background: isActive 
                    ? 'rgba(139, 92, 246, 0.15)' 
                    : isUnlocked 
                      ? 'rgba(255, 255, 255, 0.03)' 
                      : 'rgba(0, 0, 0, 0.15)',
                  border: `1.5px solid ${isActive ? 'var(--color-primary)' : isUnlocked ? 'var(--border-color)' : 'rgba(255, 255, 255, 0.03)'}`,
                  cursor: isUnlocked ? 'pointer' : 'default',
                  position: 'relative',
                  opacity: isUnlocked ? 1 : 0.7,
                  transition: 'all var(--transition-fast)'
                }}
                className={isUnlocked ? "glass-panel-hover" : ""}
                onClick={() => isUnlocked && handleSelectAvatar(avatar.id)}
              >
                <span style={{ fontSize: '40px', marginBottom: '8px' }}>{avatar.emoji}</span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', textAlign: 'center' }}>
                  {avatar.label}
                </span>

                {isActive ? (
                  <span className="badge badge-purple" style={{ fontSize: '10px', padding: '2px 8px' }}>
                    <Check size={10} style={{ marginRight: '2px' }} /> Active
                  </span>
                ) : isUnlocked ? (
                  <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', fontSize: '10px', padding: '2px 8px' }}>
                    Use
                  </span>
                ) : (
                  <button
                    className="btn btn-warning"
                    style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', width: '100%' }}
                    onClick={() => handleBuyAvatar(avatar)}
                  >
                    <Coins size={10} fill="currentColor" /> {avatar.cost}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievements Showcase */}
      <div>
        <h2 style={{ fontSize: '22px', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>
          Achievements Unlocked ({profile.achievements.length} / {ACHIEVEMENTS_LIST.length})
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {ACHIEVEMENTS_LIST.map((ach) => {
            const isUnlocked = profile.achievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className="glass-panel"
                style={{
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'center',
                  opacity: isUnlocked ? 1 : 0.5,
                  borderColor: isUnlocked ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-color)',
                  background: isUnlocked ? 'rgba(16, 185, 129, 0.03)' : 'var(--bg-card)'
                }}
              >
                <div style={{ fontSize: '32px' }}>{ach.icon}</div>
                <div>
                  <h4 style={{ fontSize: '16px', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>{ach.title}</h4>
                  <p style={{ fontSize: '12px', margin: '0 0 6px 0', color: 'var(--text-secondary)' }}>{ach.description}</p>
                  <div style={{ display: 'flex', gap: '8px', fontSize: '11px', fontWeight: 700 }}>
                    <span style={{ color: 'var(--color-primary)' }}>+{ach.xpReward} XP</span>
                    <span style={{ color: 'var(--color-warning)' }}>+{ach.coinReward} Coins</span>
                  </div>
                </div>
                {isUnlocked && (
                  <div style={{ marginLeft: 'auto', color: 'var(--color-success)' }}>
                    <CheckSquare size={20} fill="currentColor" style={{ color: 'var(--bg-primary)' }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Critical Danger Zone */}
      <div className="glass-panel" style={{ borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.02)' }}>
        <h2 style={{ fontSize: '22px', color: 'var(--color-danger)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldAlert size={24} />
          Danger Zone
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
          Resetting your account will delete all achievements, custom avatars, game history, and high scores. This action is irreversible.
        </p>
        
        <button
          className="btn btn-danger"
          onClick={handleReset}
          style={{ width: 'auto' }}
        >
          {resetConfirm === 0 ? "Reset All Progress" : resetConfirm === 1 ? "Are you absolutely sure?" : "Resetting..."}
        </button>
        {resetConfirm === 1 && (
          <button
            className="btn btn-secondary"
            onClick={() => setResetConfirm(0)}
            style={{ marginLeft: '12px' }}
          >
            Cancel
          </button>
        )}
      </div>

    </div>
  );
};

export default Profile;
