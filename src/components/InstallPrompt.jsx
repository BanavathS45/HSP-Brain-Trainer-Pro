import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

const InstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) return;

    const dismissedAt = localStorage.getItem('hsp_install_dismissed');
    if (dismissedAt && Date.now() - parseInt(dismissedAt) < 86400000) return;

    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    setIsIOS(isIOSDevice);

    if (isIOSDevice) {
      const t = setTimeout(() => setShowBanner(true), 3500);
      return () => clearTimeout(t);
    }

    const handlePrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setTimeout(() => setShowBanner(true), 2500);
    };

    window.addEventListener('beforeinstallprompt', handlePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowBanner(false);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('hsp_install_dismissed', Date.now().toString());
  };

  if (!showBanner) return null;

  return (
    <>
      <style>{`
        .install-overlay {
          position: fixed;
          bottom: 20px;
          left: 16px;
          right: 16px;
          max-width: 400px;
          margin: 0 auto;
          background: rgba(17, 24, 39, 0.95);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(139, 92, 246, 0.3);
          border-radius: 16px;
          padding: 16px;
          display: flex;
          align-items: center;
          gap: 16px;
          z-index: 99999;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 20px rgba(139, 92, 246, 0.15);
          animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          box-sizing: border-box;
        }

        .install-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: linear-gradient(135deg, #8b5cf6, #d946ef);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          flex-shrink: 0;
          box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
        }

        .install-content {
          flex: 1;
          min-width: 0;
        }

        .install-title {
          font-family: 'Space Grotesk', sans-serif;
          font-weight: 700;
          font-size: 15px;
          color: #fff;
          margin-bottom: 4px;
        }

        .install-text {
          font-size: 13px;
          color: #9ca3af;
          line-height: 1.4;
        }

        .install-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .btn-install {
          background: #8b5cf6;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 8px 16px;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.2s;
        }

        .btn-install:active {
          background: #7c3aed;
        }

        .btn-dismiss {
          background: transparent;
          color: #6b7280;
          border: none;
          padding: 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
        }

        @media (max-width: 360px) {
          .install-overlay { padding: 12px; gap: 12px; }
          .install-icon { width: 40px; height: 40px; font-size: 20px; }
          .install-title { font-size: 14px; }
          .install-text { font-size: 12px; }
          .btn-install { padding: 6px 12px; font-size: 12px; }
        }
      `}</style>

      <div className="install-overlay" role="alert" aria-live="polite">
        <div className="install-icon">🧠</div>
        
        <div className="install-content">
          <div className="install-title">Brain Trainer Pro</div>
          {isIOS ? (
            <div className="install-text">
              Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>
            </div>
          ) : (
            <div className="install-text">
              Install app for offline play
            </div>
          )}
        </div>

        <div className="install-actions">
          {!isIOS && (
            <button className="btn-install" onClick={handleInstall}>
              Install
            </button>
          )}
          <button className="btn-dismiss" onClick={handleDismiss} aria-label="Close">
            <X size={20} />
          </button>
        </div>
      </div>
    </>
  );
};

export default InstallPrompt;
