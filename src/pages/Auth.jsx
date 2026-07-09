import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { useNavigate } from 'react-router-dom';
import { Brain, Star, ArrowRight } from 'lucide-react';

const AVATAR_OPTIONS = [
  { id: 'avatar1', emoji: '🧠', label: 'Brainiac', color: '#8b5cf6' },
  { id: 'avatar2', emoji: '⚡', label: 'Sparky', color: '#06b6d4' },
  { id: 'avatar3', emoji: '🎓', label: 'Scholar', color: '#10b981' },
  { id: 'avatar4', emoji: '🕵️', label: 'Sleuth', color: '#f59e0b' },
  { id: 'avatar5', emoji: '🤖', label: 'RoboMind', color: '#ef4444' },
  { id: 'avatar6', emoji: '🦄', label: 'Unique', color: '#ec4899' }
];

const Auth = () => {
  const { login } = useGame();
  const [username, setUsername] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('avatar1');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }
    if (username.length > 15) {
      setError('Username must be 15 characters or less');
      return;
    }

    login(username.trim());
    navigate('/');
  };

  return (
    <div style={{ maxWidth: '480px', margin: '60px auto', width: '100%' }} className="animate-slide-up">
      <div className="glass-panel" style={{ textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          top: '-50px',
          right: '-50px',
          width: '150px',
          height: '150px',
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.2) 0%, transparent 70%)',
          borderRadius: '50%'
        }}></div>

        <div style={{ display: 'inline-flex', padding: '16px', background: 'rgba(139, 92, 246, 0.1)', borderRadius: '50%', marginBottom: '16px', color: 'var(--color-primary)' }}>
          <Brain size={48} />
        </div>

        <h1 style={{ fontSize: '32px', margin: '0 0 8px 0', fontFamily: 'var(--font-heading)' }}>
          HSP Brain Trainer Pro
        </h1>
        <p style={{ marginBottom: '32px', color: 'var(--text-secondary)' }}>
          Enhance your cognitive skills daily and track your progression.
        </p>

        <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: 'var(--text-primary)' }}>
              Choose Your Username
            </label>
            <input
              type="text"
              placeholder="e.g., Einstein99"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError('');
              }}
              className="form-input"
              maxLength={15}
              autoFocus
            />
            {error && <span style={{ color: 'var(--color-danger)', fontSize: '13px', display: 'block', marginTop: '6px' }}>{error}</span>}
          </div>

          <div style={{ marginBottom: '32px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '12px', color: 'var(--text-primary)' }}>
              Select Starter Avatar
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
              {AVATAR_OPTIONS.slice(0, 3).map((avatar) => (
                <div
                  key={avatar.id}
                  onClick={() => setSelectedAvatar(avatar.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '16px 8px',
                    borderRadius: 'var(--border-radius-sm)',
                    background: selectedAvatar === avatar.id ? 'rgba(139, 92, 246, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                    border: `1.5px solid ${selectedAvatar === avatar.id ? 'var(--color-primary)' : 'var(--border-color)'}`,
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                  className="glass-panel-hover"
                >
                  <span style={{ fontSize: '32px', marginBottom: '4px' }}>{avatar.emoji}</span>
                  <span style={{ fontSize: '12px', fontWeight: '600', color: selectedAvatar === avatar.id ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                    {avatar.label}
                  </span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center' }}>
              More avatars can be unlocked later using Coins!
            </p>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', justifyContent: 'center' }}>
            <span>Enter the Arena</span>
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default Auth;
export { AVATAR_OPTIONS };
