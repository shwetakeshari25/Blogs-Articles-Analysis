import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import Editor from './components/Editor';
import Reader from './components/Reader';
import Settings from './components/Settings';
import { Sun, Moon } from 'lucide-react';

function App() {
  const [view, setView] = useState('dashboard'); // dashboard | editor | published
  const [activeArticleId, setActiveArticleId] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Hash router logic
  useEffect(() => {
    const parseHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/editor/')) {
        const id = hash.replace('#/editor/', '');
        setView('editor');
        setActiveArticleId(id);
      } else if (hash.startsWith('#/published/')) {
        const id = hash.replace('#/published/', '');
        setView('published');
        setActiveArticleId(id);
      } else {
        setView('dashboard');
        setActiveArticleId(null);
      }
    };

    window.addEventListener('hashchange', parseHash);
    parseHash(); // run once on load

    return () => window.removeEventListener('hashchange', parseHash);
  }, []);

  // Sync state to URL hash
  const navigateTo = (newView, id = null) => {
    if (newView === 'editor') {
      window.location.hash = `#/editor/${id}`;
    } else if (newView === 'published') {
      window.location.hash = `#/published/${id}`;
    } else {
      window.location.hash = `#/`;
    }
  };

  // Dark Mode Sync
  useEffect(() => {
    const isDark = localStorage.getItem('app_dark_mode') === 'true';
    setDarkMode(isDark);
    if (isDark) {
      document.body.classList.add('app-dark');
    } else {
      document.body.classList.remove('app-dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    localStorage.setItem('app_dark_mode', String(nextDark));
    if (nextDark) {
      document.body.classList.add('app-dark');
    } else {
      document.body.classList.remove('app-dark');
    }
  };

  const viewPublishedArticle = (id) => {
    window.open(`${window.location.origin}${window.location.pathname}#/published/${id}`, '_blank');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Dark/Light mode toggle button - fixed at bottom right for easy access */}
      <button 
        onClick={toggleDarkMode}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          backgroundColor: 'var(--bg-card)',
          color: 'var(--text-main)',
          border: '1px solid var(--border)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 10000,
          transition: 'all 0.2s'
        }}
        title="Toggle Theme"
        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.08)'}
        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
      >
        {darkMode ? <Sun size={20} className="text-accent" /> : <Moon size={20} className="text-accent" />}
      </button>

      {/* View router renderer */}
      {view === 'dashboard' && (
        <Dashboard 
          onEditArticle={(id) => navigateTo('editor', id)}
          onViewPublished={viewPublishedArticle}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {view === 'editor' && (
        <Editor 
          articleId={activeArticleId}
          onBackToDashboard={() => navigateTo('dashboard')}
          onViewPublished={viewPublishedArticle}
        />
      )}

      {view === 'published' && (
        <Reader 
          articleId={activeArticleId}
          onBackToDashboard={() => navigateTo('dashboard')}
        />
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <Settings onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}

export default App;
