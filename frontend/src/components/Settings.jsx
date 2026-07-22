import React, { useState, useEffect } from 'react';
import { Key, Save, AlertCircle, CheckCircle } from 'lucide-react';

export default function Settings({ onClose }) {
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const key = localStorage.getItem('gemini_api_key') || '';
    setApiKey(key);
  }, []);

  const handleSave = () => {
    localStorage.setItem('gemini_api_key', apiKey.trim());
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      if (onClose) onClose();
    }, 1500);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '500px' }}>
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px' }}>
            <Key size={20} className="text-accent" /> Configure Gemini API Key
          </h2>
          <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ padding: '20px' }}>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '16px' }}>
            To generate unique articles and run real semantic audits, configure a Gemini API key.
            Your key is saved locally in your browser storage and is never sent to third parties other than Google Gemini.
          </p>

          <div style={{ marginBottom: '16px' }}>
            <label className="config-label">Gemini API Key</label>
            <input
              type="password"
              className="input-field"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              style={{ fontFamily: 'monospace' }}
            />
          </div>

          {!apiKey && (
            <div style={{
              display: 'flex',
              gap: '8px',
              padding: '10px',
              backgroundColor: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#d97706',
              marginBottom: '16px'
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>
                No API Key set. The platform will run in **Simulated AI mode**, allowing you to test scraping and editing using a high-fidelity local rewriter engine.
              </span>
            </div>
          )}

          {saved && (
            <div style={{
              display: 'flex',
              gap: '8px',
              padding: '10px',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#059669',
              marginBottom: '16px'
            }}>
              <CheckCircle size={16} />
              <span>API key configuration saved successfully!</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" onClick={handleSave}>
              <Save size={16} /> Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
