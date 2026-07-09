import React, { createContext, useContext, useState, useEffect } from 'react';
import sound from '../utils/sound';

const GameContext = createContext();

const ACHIEVEMENTS_LIST = [
  { id: 'first_steps', title: 'First Steps', description: 'Complete your first brain-training game', xpReward: 100, coinReward: 10, icon: '🧠' },
  { id: 'memory_master', title: 'Memory Master', description: 'Complete a 6x6 or 8x8 Memory Match game', xpReward: 150, coinReward: 20, icon: '🃏' },
  { id: 'sudoku_solver', title: 'Sudoku Genius', description: 'Complete any Sudoku puzzle', xpReward: 200, coinReward: 30, icon: '🔢' },
  { id: 'math_wizard', title: 'Math Speed Demon', description: 'Score 15+ correct answers in a Math Challenge', xpReward: 150, coinReward: 20, icon: '⚡' },
  { id: 'simon_expert', title: 'Simon\'s Equal', description: 'Reach level 10 in Simon Says', xpReward: 150, coinReward: 20, icon: '🔴' },
  { id: 'maze_escape_pro', title: 'Maze Escape Artist', description: 'Complete a Maze Escape game', xpReward: 150, coinReward: 25, icon: '🌀' },
  { id: 'reaction_pro', title: 'Lightning Reflexes', description: 'React in under 200ms in the Reaction Test', xpReward: 150, coinReward: 20, icon: '⏱️' },
  { id: 'color_champion', title: 'Stroop Master', description: 'Score 20+ points in Color Match', xpReward: 150, coinReward: 20, icon: '🎨' },
  { id: 'word_pro', title: 'Word Wizard', description: 'Score 10+ words in Word Memory Challenge', xpReward: 150, coinReward: 20, icon: '📚' },
  { id: 'number_pro', title: 'Digit Recall Champion', description: 'Recall a number of 10+ digits', xpReward: 150, coinReward: 20, icon: '🔢' },
  { id: 'streak_3', title: 'Dedicated Mind', description: 'Maintain a 3-day play streak', xpReward: 300, coinReward: 50, icon: '🔥' },
  { id: 'coin_hoarder', title: 'Wealthy Brain', description: 'Accumulate 100 or more coins', xpReward: 100, coinReward: 20, icon: '🪙' }
];

export const useGame = () => useContext(GameContext);

export const GameProvider = ({ children }) => {
  // --- STATE ---
  const [profile, setProfile] = useState(() => {
    const saved = localStorage.getItem('brain_trainer_profile');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Ensure necessary properties exist
        return {
          username: 'Brainiac',
          avatar: 'avatar1',
          xp: 0,
          coins: 0,
          streak: 1,
          lastActiveDate: new Date().toDateString(),
          achievements: [],
          unlockedAvatars: ['avatar1', 'avatar2', 'avatar3'],
          ...parsed
        };
      } catch (e) {
        console.error("Error parsing profile", e);
      }
    }
    return {
      username: '',
      avatar: 'avatar1',
      xp: 0,
      coins: 0,
      streak: 1,
      lastActiveDate: new Date().toDateString(),
      achievements: [],
      unlockedAvatars: ['avatar1', 'avatar2', 'avatar3']
    };
  });

  const [gameHistory, setGameHistory] = useState(() => {
    const saved = localStorage.getItem('brain_trainer_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [leaderboards, setLeaderboards] = useState(() => {
    const saved = localStorage.getItem('brain_trainer_leaderboards');
    return saved ? JSON.parse(saved) : {
      MemoryMatch: [],
      Sudoku: [],
      Simon: [],
      NumberMemory: [],
      Pattern: [],
      MathGame: [],
      WordMemory: [],
      ReactionTime: [],
      ColorMatch: [],
      Maze: []
    };
  });

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('brain_trainer_theme');
    return saved || 'dark';
  });

  const [isMuted, setIsMuted] = useState(() => {
    const saved = localStorage.getItem('brain_trainer_muted');
    return saved === 'true';
  });

  const [dailyChallenges, setDailyChallenges] = useState([]);
  const [dailyClaimed, setDailyClaimed] = useState(false);

  // --- ACTIONS ---
  
  // Theme management
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'light') {
      root.classList.add('light-mode');
    } else {
      root.classList.remove('light-mode');
    }
    localStorage.setItem('brain_trainer_theme', theme);
  }, [theme]);

  // Sync mute state with sound utility
  useEffect(() => {
    sound.setMute(isMuted);
  }, [isMuted]);

  // Initialize Daily Challenges & Streaks
  useEffect(() => {
    // Generate daily challenges based on date
    const todayStr = new Date().toDateString();
    const lastChallengeDate = localStorage.getItem('brain_trainer_challenge_date');
    
    // Check if daily login claimed today
    const lastClaimDate = localStorage.getItem('brain_trainer_claim_date');
    setDailyClaimed(lastClaimDate === todayStr);

    let activeChallenges = [];
    const savedChallenges = localStorage.getItem('brain_trainer_daily_challenges');
    
    if (lastChallengeDate === todayStr && savedChallenges) {
      activeChallenges = JSON.parse(savedChallenges);
    } else {
      // Generate new challenges
      activeChallenges = generateDailyChallenges(todayStr);
      localStorage.setItem('brain_trainer_challenge_date', todayStr);
      localStorage.setItem('brain_trainer_daily_challenges', JSON.stringify(activeChallenges));
    }
    setDailyChallenges(activeChallenges);

    // Update streak logic
    if (profile.username) {
      updateStreak();
    }
  }, [profile.username]);

  // Save profile helper
  const saveProfile = (newProfile) => {
    setProfile(newProfile);
    localStorage.setItem('brain_trainer_profile', JSON.stringify(newProfile));
  };

  const updateStreak = () => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    
    if (profile.lastActiveDate === today) {
      // Already logged in today, keep current streak
      return;
    } else if (profile.lastActiveDate === yesterday) {
      // Logged in consecutive day, increment streak
      const newStreak = profile.streak + 1;
      const newProfile = {
        ...profile,
        streak: newStreak,
        lastActiveDate: today
      };
      
      // Check for streak achievement
      if (newStreak >= 3 && !profile.achievements.includes('streak_3')) {
        newProfile.achievements.push('streak_3');
        newProfile.xp += 300;
        newProfile.coins += 50;
      }
      saveProfile(newProfile);
    } else {
      // Streak broken, reset to 1
      saveProfile({
        ...profile,
        streak: 1,
        lastActiveDate: today
      });
    }
  };

  const generateDailyChallenges = (dateSeedString) => {
    // Basic seed-based random to give same challenges for all users on same day
    const hash = dateSeedString.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    const challengePool = [
      { id: 'play_3', text: 'Play any 3 mini-games', type: 'play_count', target: 3, current: 0, xp: 80, coins: 15 },
      { id: 'math_10', text: 'Get 10+ score in Math Challenge', type: 'game_score', game: 'MathGame', target: 10, current: 0, xp: 100, coins: 20 },
      { id: 'memory_6x6', text: 'Complete a 6x6 Memory Match game', type: 'game_complete', game: 'MemoryMatch', target: 1, current: 0, xp: 90, coins: 15 },
      { id: 'sudoku_any', text: 'Complete a Sudoku game', type: 'game_complete', game: 'Sudoku', target: 1, current: 0, xp: 120, coins: 25 },
      { id: 'maze_any', text: 'Escape a Maze', type: 'game_complete', game: 'Maze', target: 1, current: 0, xp: 80, coins: 15 },
      { id: 'reaction_250', text: 'Reaction score under 250ms', type: 'reaction_time', target: 250, current: 9999, xp: 100, coins: 20 },
      { id: 'color_15', text: 'Score 15+ in Color Match', type: 'game_score', game: 'ColorMatch', target: 15, current: 0, xp: 90, coins: 18 }
    ];

    // Pick 3 pseudo-randomly
    const selected = [];
    let idx = hash;
    for (let i = 0; i < 3; i++) {
      idx = (idx * 31 + 17) % challengePool.length;
      // Ensure unique
      if (selected.some(c => c.id === challengePool[idx].id)) {
        idx = (idx + 1) % challengePool.length;
      }
      selected.push({ ...challengePool[idx] });
    }
    return selected;
  };

  const login = (username) => {
    const today = new Date().toDateString();
    const newProfile = {
      username,
      avatar: 'avatar1',
      xp: 100, // starting bonus
      coins: 20, // starting bonus
      streak: 1,
      lastActiveDate: today,
      achievements: [],
      unlockedAvatars: ['avatar1', 'avatar2', 'avatar3']
    };
    saveProfile(newProfile);
    sound.playLevelUp();
  };

  const updateProfile = (fields) => {
    saveProfile({
      ...profile,
      ...fields
    });
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
    sound.playClick();
  };

  const toggleMute = () => {
    setIsMuted(prev => {
      const next = !prev;
      localStorage.setItem('brain_trainer_muted', next ? 'true' : 'false');
      return next;
    });
  };

  const claimDailyBonus = () => {
    if (dailyClaimed) return;
    
    const today = new Date().toDateString();
    const xpBonus = 50 * profile.streak;
    const coinBonus = 10 * profile.streak;
    
    const newProfile = {
      ...profile,
      xp: profile.xp + xpBonus,
      coins: profile.coins + coinBonus
    };
    
    // Check coin achievement
    if (newProfile.coins >= 100 && !newProfile.achievements.includes('coin_hoarder')) {
      newProfile.achievements.push('coin_hoarder');
      newProfile.xp += 100;
      newProfile.coins += 20;
    }
    
    saveProfile(newProfile);
    setDailyClaimed(true);
    localStorage.setItem('brain_trainer_claim_date', today);
    
    sound.playSuccess();
    return { xp: xpBonus, coins: coinBonus };
  };

  // Add a completed game session
  const addGameSession = (gameName, scoreData) => {
    // scoreData: { score, timeSeconds, moves, difficulty, won, isNewBest }
    const today = new Date().toISOString();
    const newSession = {
      id: Math.random().toString(36).substring(2, 9),
      gameName,
      date: today,
      ...scoreData
    };

    // Calculate dynamic XP and Coins
    let xpEarned = 10; // participation
    let coinsEarned = 2; // participation
    
    if (scoreData.won) {
      if (gameName === 'Sudoku') {
        const diffMultiplier = scoreData.difficulty === 'hard' ? 3 : scoreData.difficulty === 'medium' ? 2 : 1;
        xpEarned = 50 * diffMultiplier;
        coinsEarned = 10 * diffMultiplier;
      } else if (gameName === 'MemoryMatch') {
        const sizeMultiplier = scoreData.difficulty === 36 ? 3 : scoreData.difficulty === 64 ? 5 : 1; // 6x6, 8x8, 4x4
        xpEarned = 30 * sizeMultiplier;
        coinsEarned = 5 * sizeMultiplier;
      } else if (gameName === 'Maze') {
        const sizeMultiplier = scoreData.difficulty === 'hard' ? 4 : scoreData.difficulty === 'medium' ? 2.5 : 1;
        xpEarned = 40 * sizeMultiplier;
        coinsEarned = 8 * sizeMultiplier;
      } else {
        // High score / progression games
        xpEarned = Math.min(100, Math.floor(scoreData.score * 5));
        coinsEarned = Math.min(25, Math.floor(scoreData.score * 1.5));
      }
    } else {
      // Score base if failed but got some score
      xpEarned = Math.min(20, Math.floor((scoreData.score || 0) * 2));
      coinsEarned = Math.min(5, Math.floor((scoreData.score || 0) * 0.5));
    }

    newSession.xpEarned = xpEarned;
    newSession.coinsEarned = coinsEarned;

    // Update History
    const newHistory = [newSession, ...gameHistory].slice(0, 100); // limit to 100 entries
    setGameHistory(newHistory);
    localStorage.setItem('brain_trainer_history', JSON.stringify(newHistory));

    // Update Leaderboards
    const gameLeaderboard = [...(leaderboards[gameName] || [])];
    const newEntry = {
      username: profile.username || 'Brainiac',
      avatar: profile.avatar,
      score: scoreData.score,
      time: scoreData.timeSeconds,
      date: new Date().toLocaleDateString(),
      difficulty: scoreData.difficulty
    };
    
    // Sort descending by score, or ascending by time for Maze/Sudoku
    gameLeaderboard.push(newEntry);
    if (gameName === 'Sudoku' || gameName === 'Maze') {
      // Filter out non-wins for timed sorting, sort by time ascending
      gameLeaderboard.sort((a, b) => {
        if (a.difficulty !== b.difficulty) return a.difficulty.localeCompare(b.difficulty);
        return a.time - b.time;
      });
    } else {
      gameLeaderboard.sort((a, b) => b.score - a.score);
    }
    
    // Keep top 10 per game
    const updatedLeaderboards = {
      ...leaderboards,
      [gameName]: gameLeaderboard.slice(0, 10)
    };
    setLeaderboards(updatedLeaderboards);
    localStorage.setItem('brain_trainer_leaderboards', JSON.stringify(updatedLeaderboards));

    // Update Profile and Check Achievements
    const newAchievements = [...profile.achievements];
    
    // Achievement: First Steps
    if (!newAchievements.includes('first_steps')) {
      newAchievements.push('first_steps');
      xpEarned += 100;
      coinsEarned += 10;
    }

    // Achievement: Memory Master
    if (gameName === 'MemoryMatch' && scoreData.won && (scoreData.difficulty === 36 || scoreData.difficulty === 64)) {
      if (!newAchievements.includes('memory_master')) {
        newAchievements.push('memory_master');
        xpEarned += 150;
        coinsEarned += 20;
      }
    }

    // Achievement: Sudoku Solver
    if (gameName === 'Sudoku' && scoreData.won) {
      if (!newAchievements.includes('sudoku_solver')) {
        newAchievements.push('sudoku_solver');
        xpEarned += 200;
        coinsEarned += 30;
      }
    }

    // Achievement: Math Wizard
    if (gameName === 'MathGame' && scoreData.score >= 15) {
      if (!newAchievements.includes('math_wizard')) {
        newAchievements.push('math_wizard');
        xpEarned += 150;
        coinsEarned += 20;
      }
    }

    // Achievement: Simon Expert
    if (gameName === 'Simon' && scoreData.score >= 10) {
      if (!newAchievements.includes('simon_expert')) {
        newAchievements.push('simon_expert');
        xpEarned += 150;
        coinsEarned += 20;
      }
    }

    // Achievement: Maze Escape Pro
    if (gameName === 'Maze' && scoreData.won) {
      if (!newAchievements.includes('maze_escape_pro')) {
        newAchievements.push('maze_escape_pro');
        xpEarned += 150;
        coinsEarned += 25;
      }
    }

    // Achievement: Reaction Pro
    if (gameName === 'ReactionTime' && scoreData.score > 0 && scoreData.score < 200) {
      if (!newAchievements.includes('reaction_pro')) {
        newAchievements.push('reaction_pro');
        xpEarned += 150;
        coinsEarned += 20;
      }
    }

    // Achievement: Color Champion
    if (gameName === 'ColorMatch' && scoreData.score >= 20) {
      if (!newAchievements.includes('color_champion')) {
        newAchievements.push('color_champion');
        xpEarned += 150;
        coinsEarned += 20;
      }
    }

    // Achievement: Word Pro
    if (gameName === 'WordMemory' && scoreData.score >= 10) {
      if (!newAchievements.includes('word_pro')) {
        newAchievements.push('word_pro');
        xpEarned += 150;
        coinsEarned += 20;
      }
    }

    // Achievement: Number Pro
    if (gameName === 'NumberMemory' && scoreData.score >= 10) {
      if (!newAchievements.includes('number_pro')) {
        newAchievements.push('number_pro');
        xpEarned += 150;
        coinsEarned += 20;
      }
    }

    // Update daily challenges progress
    const updatedChallenges = dailyChallenges.map(challenge => {
      let progressInc = 0;
      if (challenge.type === 'play_count') {
        progressInc = 1;
      } else if (challenge.type === 'game_score' && challenge.game === gameName) {
        if (scoreData.score > challenge.current) {
          challenge.current = scoreData.score; // save highest score
        }
        return challenge;
      } else if (challenge.type === 'game_complete' && challenge.game === gameName && scoreData.won) {
        progressInc = 1;
      } else if (challenge.type === 'reaction_time' && gameName === 'ReactionTime') {
        if (scoreData.score > 0 && scoreData.score < challenge.current) {
          challenge.current = scoreData.score; // save lowest reaction time
        }
        return challenge;
      }

      const nextVal = challenge.current + progressInc;
      return {
        ...challenge,
        current: Math.min(challenge.target, nextVal)
      };
    });

    // Check if any daily challenge got completed in this step to award bonus XP/coins
    let challengeBonuses = { xp: 0, coins: 0 };
    updatedChallenges.forEach((challenge, idx) => {
      const oldChal = dailyChallenges[idx];
      const isNowCompleted = challenge.current >= challenge.target || 
        (challenge.type === 'reaction_time' && challenge.current <= challenge.target) || 
        (challenge.type === 'game_score' && challenge.current >= challenge.target);
      
      const wasCompleted = oldChal.current >= oldChal.target ||
        (oldChal.type === 'reaction_time' && oldChal.current <= oldChal.target) ||
        (oldChal.type === 'game_score' && oldChal.current >= oldChal.target);

      if (isNowCompleted && !wasCompleted) {
        challengeBonuses.xp += challenge.xp;
        challengeBonuses.coins += challenge.coins;
      }
    });

    setDailyChallenges(updatedChallenges);
    localStorage.setItem('brain_trainer_daily_challenges', JSON.stringify(updatedChallenges));

    const totalXp = profile.xp + xpEarned + challengeBonuses.xp;
    const totalCoins = profile.coins + coinsEarned + challengeBonuses.coins;

    const newProfile = {
      ...profile,
      xp: totalXp,
      coins: totalCoins,
      achievements: newAchievements
    };

    // Coin Hoarder check
    if (newProfile.coins >= 100 && !newProfile.achievements.includes('coin_hoarder')) {
      newProfile.achievements.push('coin_hoarder');
      newProfile.xp += 100;
      newProfile.coins += 20;
    }

    saveProfile(newProfile);
    sound.playSuccess();

    return {
      xpEarned: xpEarned + challengeBonuses.xp,
      coinsEarned: coinsEarned + challengeBonuses.coins,
      challengeCompleted: challengeBonuses.xp > 0
    };
  };

  const getPlayerLevel = () => {
    // RPG Curve: Level = Math.floor(sqrt(XP / 50)) + 1
    return Math.floor(Math.sqrt(profile.xp / 50)) + 1;
  };

  const getXpForNextLevel = (currentLevel) => {
    // XP required for level = 50 * (Level - 1)^2
    // XP for next level = 50 * Level^2
    return 50 * Math.pow(currentLevel, 2);
  };

  const getXpProgress = () => {
    const level = getPlayerLevel();
    const prevLevelXp = 50 * Math.pow(level - 1, 2);
    const nextLevelXp = 50 * Math.pow(level, 2);
    const xpInLevel = profile.xp - prevLevelXp;
    const totalLevelXp = nextLevelXp - prevLevelXp;
    
    return {
      level,
      xpInLevel,
      totalLevelXp,
      percentage: Math.min(100, Math.floor((xpInLevel / totalLevelXp) * 100))
    };
  };

  const buyAvatar = (avatarId, cost) => {
    if (profile.coins < cost) return false;
    if (profile.unlockedAvatars.includes(avatarId)) return true;

    const newProfile = {
      ...profile,
      coins: profile.coins - cost,
      unlockedAvatars: [...profile.unlockedAvatars, avatarId]
    };
    saveProfile(newProfile);
    sound.playSuccess();
    return true;
  };

  const resetAllProgress = () => {
    const today = new Date().toDateString();
    const clearedProfile = {
      username: '',
      avatar: 'avatar1',
      xp: 0,
      coins: 0,
      streak: 1,
      lastActiveDate: today,
      achievements: [],
      unlockedAvatars: ['avatar1', 'avatar2', 'avatar3']
    };
    saveProfile(clearedProfile);
    setGameHistory([]);
    setLeaderboards({
      MemoryMatch: [],
      Sudoku: [],
      Simon: [],
      NumberMemory: [],
      Pattern: [],
      MathGame: [],
      WordMemory: [],
      ReactionTime: [],
      ColorMatch: [],
      Maze: []
    });
    localStorage.removeItem('brain_trainer_history');
    localStorage.removeItem('brain_trainer_leaderboards');
    localStorage.removeItem('brain_trainer_claim_date');
    sound.playGameOver();
  };

  // --- RETURN PROVIDER ---
  return (
    <GameContext.Provider value={{
      profile,
      gameHistory,
      leaderboards,
      theme,
      isMuted,
      dailyChallenges,
      dailyClaimed,
      ACHIEVEMENTS_LIST,
      login,
      updateProfile,
      toggleTheme,
      toggleMute,
      claimDailyBonus,
      addGameSession,
      getPlayerLevel,
      getXpProgress,
      getXpForNextLevel,
      buyAvatar,
      resetAllProgress
    }}>
      {children}
    </GameContext.Provider>
  );
};
