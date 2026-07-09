import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useGame } from './context/GameContext';

// Layout Components
import Navbar from './components/Navbar';
import InstallPrompt from './components/InstallPrompt';

// Page Components
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Leaderboard from './pages/Leaderboard';

// Games
import MemoryMatch from './games/MemoryMatch/MemoryMatch';
import Sudoku from './games/Sudoku/Sudoku';
import Simon from './games/Simon/Simon';
import NumberMemory from './games/NumberMemory/NumberMemory';
import Pattern from './games/Pattern/Pattern';
import MathGame from './games/MathGame/MathGame';
import WordMemory from './games/WordMemory/WordMemory';
import ReactionTime from './games/ReactionTime/ReactionTime';
import ColorMatch from './games/ColorMatch/ColorMatch';
import Maze from './games/Maze/Maze';

// Inner app — rendered only when profile exists and Router is available
function AppRoutes() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main className="container" style={{ flex: 1, padding: '24px 16px', display: 'flex', flexDirection: 'column' }}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/leaderboard" element={<Leaderboard />} />

          {/* Games */}
          <Route path="/games/memory-match" element={<MemoryMatch />} />
          <Route path="/games/sudoku" element={<Sudoku />} />
          <Route path="/games/simon" element={<Simon />} />
          <Route path="/games/number-memory" element={<NumberMemory />} />
          <Route path="/games/pattern" element={<Pattern />} />
          <Route path="/games/math" element={<MathGame />} />
          <Route path="/games/word-memory" element={<WordMemory />} />
          <Route path="/games/reaction-time" element={<ReactionTime />} />
          <Route path="/games/color-match" element={<ColorMatch />} />
          <Route path="/games/maze" element={<Maze />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {/* PWA Install Prompt — renders as a fixed overlay */}
      <InstallPrompt />
    </div>
  );
}

function App() {
  const { profile } = useGame();

  return (
    <Router>
      {/* Auth is inside Router so useNavigate works */}
      {!profile?.username ? <Auth /> : <AppRoutes />}
    </Router>
  );
}

export default App;
