import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Layout, Settings as ConfigIcon, Type, Eye, Save, Send, Plus, 
  Trash2, ArrowUp, ArrowDown, Image as ImageIcon, AlignLeft, AlignCenter, 
  AlignRight, AlignJustify, RotateCw, Move, Columns, HelpCircle, Upload, Check, Heading1, Heading2,
  FileText, Quote, List, ChevronRight, Sparkles, BarChart2, Clock, RotateCcw, 
  EyeOff, ShieldCheck, Undo, Redo, Palette
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { API_URL } from '../config';

export default function Editor({ articleId, onBackToDashboard, onViewPublished }) {
  const [article, setArticle] = useState(null);
  const [activeTab, setActiveTab] = useState('layout'); // layout | design | history | seo
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  
  // Undo/Redo Stacks
  const [historyStack, setHistoryStack] = useState([]);
  const [futureStack, setFutureStack] = useState([]);
  
  // Snapshots / Modals
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [activeImageSettings, setActiveImageSettings] = useState(null);
  const [activeTextSettings, setActiveTextSettings] = useState(null); // id of text block being formatted
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    fetchArticle();
  }, [articleId]);

  const fetchArticle = async () => {
    try {
      const res = await fetch(`${API_URL}/api/articles/${articleId}`);
      if (res.ok) {
        const data = await res.json();
        setArticle(data);
        setHistoryStack([]);
        setFutureStack([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Keyboard Shortcuts for Undo/Redo
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        triggerUndo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        triggerRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [article, historyStack, futureStack]);

  const commitStateChange = (nextArticleState) => {
    if (!article) return;
    
    const snapshot = JSON.parse(JSON.stringify({
      userCustomizedContent: article.userCustomizedContent,
      theme: article.theme,
      layout: article.layout,
      visibility: article.visibility
    }));

    setHistoryStack(prev => {
      const updated = [...prev, snapshot];
      if (updated.length > 30) return updated.slice(1);
      return updated;
    });

    setFutureStack([]);
    setArticle(nextArticleState);
  };

  const triggerUndo = () => {
    if (historyStack.length === 0) return;

    const previousState = historyStack[historyStack.length - 1];
    const currentState = JSON.parse(JSON.stringify({
      userCustomizedContent: article.userCustomizedContent,
      theme: article.theme,
      layout: article.layout,
      visibility: article.visibility
    }));

    setFutureStack(prev => [...prev, currentState]);
    setHistoryStack(prev => prev.slice(0, -1));

    setArticle(prev => ({
      ...prev,
      ...previousState
    }));
  };

  const triggerRedo = () => {
    if (futureStack.length === 0) return;

    const nextState = futureStack[futureStack.length - 1];
    const currentState = JSON.parse(JSON.stringify({
      userCustomizedContent: article.userCustomizedContent,
      theme: article.theme,
      layout: article.layout,
      visibility: article.visibility
    }));

    setHistoryStack(prev => [...prev, currentState]);
    setFutureStack(prev => prev.slice(0, -1));

    setArticle(prev => ({
      ...prev,
      ...nextState
    }));
  };

  // Save to database
  const handleSave = async (silent = false, createSnapshot = false, label = '') => {
    if (!article) return;
    if (!silent) setSaving(true);

    try {
      const payload = {
        userCustomizedContent: article.userCustomizedContent,
        theme: article.theme,
        layout: article.layout,
        visibility: article.visibility
      };

      if (createSnapshot) {
        payload.createSnapshot = true;
        payload.snapshotLabel = label;
      }

      const res = await fetch(`${API_URL}/api/articles/${articleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const updatedData = await res.json();
        setArticle(prev => ({
          ...prev,
          versions: updatedData.versions,
          editHistory: updatedData.editHistory
        }));
        
        if (!silent) {
          if (createSnapshot) {
            alert(`Version snapshot "${label}" saved.`);
          } else {
            alert('Draft saved successfully!');
          }
        }
      }
    } catch (err) {
      console.error(err);
      if (!silent) alert('Failed to save draft.');
    } finally {
      if (!silent) setSaving(false);
    }
  };

  const handleCreateSnapshot = () => {
    if (!snapshotLabel.trim()) {
      alert('Please provide a label for this version snapshot.');
      return;
    }
    handleSave(false, true, snapshotLabel.trim());
    setSnapshotLabel('');
  };

  const handleRestoreSnapshot = (snapshot) => {
    if (!confirm(`Restore the article to: "${snapshot.label}"?`)) return;

    commitStateChange({
      ...article,
      userCustomizedContent: snapshot.userCustomizedContent,
      theme: snapshot.theme,
      layout: snapshot.layout
    });

    alert('Snapshot restored to editor. Click "Save Draft" to write this to database.');
  };

  const handlePublish = async () => {
    if (!article) return;
    setPublishing(true);

    try {
      await handleSave(true);

      const res = await fetch(`${API_URL}/api/articles/${articleId}/publish`, {
        method: 'POST'
      });

      if (res.ok) {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 }
        });

        setTimeout(() => {
          onViewPublished(articleId);
          onBackToDashboard();
        }, 1200);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to publish article.');
    } finally {
      setPublishing(false);
    }
  };

  const updateTheme = (key, value) => {
    const nextState = {
      ...article,
      theme: { ...article.theme, [key]: value }
    };
    commitStateChange(nextState);
  };

  const updateLayout = (key, value) => {
    const nextState = {
      ...article,
      layout: { ...article.layout, [key]: value }
    };
    commitStateChange(nextState);
  };

  const updateArticleContent = (updatedContent) => {
    const nextState = {
      ...article,
      userCustomizedContent: { ...article.userCustomizedContent, ...updatedContent }
    };
    commitStateChange(nextState);
  };

  const updateVisibility = (val) => {
    const nextState = {
      ...article,
      visibility: val
    };
    commitStateChange(nextState);
  };

  const updateSection = (id, fields) => {
    const sections = [...article.userCustomizedContent.sections];
    const updateInList = (list) => {
      return list.map(item => {
        if (item.id === id) {
          return { ...item, ...fields };
        }
        if (item.type === 'grid') {
          return {
            ...item,
            columns: item.columns.map(col => ({
              ...col,
              sections: updateInList(col.sections)
            }))
          };
        }
        return item;
      });
    };

    updateArticleContent({ sections: updateInList(sections) });
  };

  const moveBlock = (index, direction) => {
    const sections = [...article.userCustomizedContent.sections];
    const newIdx = index + direction;
    if (newIdx < 0 || newIdx >= sections.length) return;

    const temp = sections[index];
    sections[index] = sections[newIdx];
    sections[newIdx] = temp;

    updateArticleContent({ sections });
  };

  const deleteBlock = (id) => {
    const sections = [...article.userCustomizedContent.sections];
    const deleteFromList = (list) => {
      return list
        .filter(item => item.id !== id)
        .map(item => {
          if (item.type === 'grid') {
            return {
              ...item,
              columns: item.columns.map(col => ({
                ...col,
                sections: deleteFromList(col.sections)
              }))
            };
          }
          return item;
        });
    };

    updateArticleContent({ sections: deleteFromList(sections) });
  };

  const addBlock = (type, listType = null) => {
    const sections = [...article.userCustomizedContent.sections];
    let newSec = {
      id: Math.random().toString(36).substr(2, 9),
      type
    };

    if (type === 'heading') {
      newSec.level = 2;
      newSec.content = 'New Heading Section';
      newSec.styles = { align: 'left', fontSize: 'normal', color: 'default' };
    } else if (type === 'paragraph') {
      newSec.content = 'Start writing your paragraph here... Click to edit.';
      newSec.styles = { align: 'left', fontSize: 'normal', color: 'default' };
    } else if (type === 'quote') {
      newSec.content = 'A beautiful blockquote summarizing an important takeaway.';
    } else if (type === 'list') {
      newSec.listType = listType || 'unordered';
      newSec.items = ['First list item', 'Second list item'];
    } else if (type === 'image') {
      newSec.content = 'Image caption here';
      newSec.media = {
        url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600',
        position: 'center',
        size: '100%',
        rotation: 0,
        borderWidth: '0px',
        borderColor: '#EADBC8',
        boxShadow: 'none',
        borderRadius: '8px',
        crop: { zoom: 1, x: 0, y: 0 }
      };
    } else if (type === 'grid') {
      newSec.columns = [
        {
          id: Math.random().toString(36).substr(2, 9),
          sections: [
            { id: Math.random().toString(36).substr(2, 9), type: 'paragraph', content: 'Left column content...', styles: { align: 'left', fontSize: 'normal', color: 'default' } }
          ]
        },
        {
          id: Math.random().toString(36).substr(2, 9),
          sections: [
            { id: Math.random().toString(36).substr(2, 9), type: 'paragraph', content: 'Right column content...', styles: { align: 'left', fontSize: 'normal', color: 'default' } }
          ]
        }
      ];
    }

    sections.push(newSec);
    updateArticleContent({ sections });
    setShowAddMenu(false);
  };

  const addBlockToColumn = (gridId, colId, type) => {
    const sections = [...article.userCustomizedContent.sections];
    
    let newSec = {
      id: Math.random().toString(36).substr(2, 9),
      type
    };

    if (type === 'heading') {
      newSec.level = 3;
      newSec.content = 'Column Heading';
      newSec.styles = { align: 'left', fontSize: 'normal', color: 'default' };
    } else if (type === 'paragraph') {
      newSec.content = 'Column text content...';
      newSec.styles = { align: 'left', fontSize: 'normal', color: 'default' };
    } else if (type === 'image') {
      newSec.content = '';
      newSec.media = {
        url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600',
        position: 'center',
        size: '100%',
        rotation: 0,
        borderWidth: '0px',
        borderColor: '#EADBC8',
        boxShadow: 'none',
        borderRadius: '8px',
        crop: { zoom: 1, x: 0, y: 0 }
      };
    }

    const updated = sections.map(sec => {
      if (sec.id === gridId) {
        return {
          ...sec,
          columns: sec.columns.map(col => {
            if (col.id === colId) {
              return {
                ...col,
                sections: [...col.sections, newSec]
              };
            }
            return col;
          })
        };
      }
      return sec;
    });

    updateArticleContent({ sections: updated });
  };

  // Image Upload helper
  const handleImageUpload = async (id, file) => {
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch('http://localhost:5000/api/upload', {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        updateSection(id, { media: { ...activeImageSettingsBlock(id).media, url: data.url } });
      }
    } catch (err) {
      console.error(err);
      alert('Failed to upload image.');
    }
  };

  const activeImageSettingsBlock = (id) => {
    const findBlock = (list) => {
      for (const item of list) {
        if (item.id === id) return item;
        if (item.type === 'grid') {
          for (const col of item.columns) {
            const found = findBlock(col.sections);
            if (found) return found;
          }
        }
      }
      return null;
    };
    return findBlock(article.userCustomizedContent.sections);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: 'var(--bg-app)' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <p style={{ marginTop: '16px', color: 'var(--text-muted)' }}>Opening Visual Editor...</p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const { theme, layout, userCustomizedContent, analysisResults, versions, editHistory, visibility } = article;
  const { title, summary, sections } = userCustomizedContent || {};

  return (
    <div className="editor-layout">
      {/* 1. EDITOR SIDEBAR */}
      <aside className="editor-sidebar no-print">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button className="btn-secondary" style={{ padding: '4px 8px', backgroundColor: 'transparent', border: 'none' }} onClick={onBackToDashboard}>
              <ArrowLeft size={16} />
            </button>
            <div style={{ fontWeight: '800', fontSize: '15px' }}>Aether Workspace</div>
          </div>
        </div>

        {/* Sidebar Tabs */}
        <div className="editor-sidebar-tabs">
          <button className={`editor-tab-btn ${activeTab === 'layout' ? 'active' : ''}`} onClick={() => setActiveTab('layout')}>
            Layout
          </button>
          <button className={`editor-tab-btn ${activeTab === 'design' ? 'active' : ''}`} onClick={() => setActiveTab('design')}>
            Design
          </button>
          <button className={`editor-tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
            History
          </button>
          <button className={`editor-tab-btn ${activeTab === 'seo' ? 'active' : ''}`} onClick={() => setActiveTab('seo')}>
            SEO
          </button>
        </div>

        <div className="editor-sidebar-content">
          {/* TAB A: LAYOUT STYLING */}
          {activeTab === 'layout' && (
            <div>
              <div className="config-group">
                <label className="config-label">Columns Division</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '12px' }}>
                  <button className={`btn-select ${layout.columnCount === 1 ? 'active' : ''}`} style={{ fontSize: '11px', padding: '6px 4px', textAlign: 'center' }} onClick={() => updateLayout('columnCount', 1)}>
                    1 Column
                  </button>
                  <button className={`btn-select ${layout.columnCount === 2 ? 'active' : ''}`} style={{ fontSize: '11px', padding: '6px 4px', textAlign: 'center' }} onClick={() => updateLayout('columnCount', 2)}>
                    2 Columns
                  </button>
                  <button className={`btn-select ${layout.columnCount === 3 ? 'active' : ''}`} style={{ fontSize: '11px', padding: '6px 4px', textAlign: 'center' }} onClick={() => updateLayout('columnCount', 3)}>
                    3 Columns
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '8px' }}>
                  <button className="btn-select" style={{ fontSize: '11px', textAlign: 'center', backgroundColor: 'var(--accent-light)' }} onClick={() => addBlock('grid')}>
                    + Insert Columns Section block
                  </button>
                </div>
              </div>

              <div className="config-group" style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <label className="config-label">Add Content Blocks</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                  <button className="btn-select" style={{ fontSize: '11.5px' }} onClick={() => addBlock('heading')}>
                    <Heading2 size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Heading
                  </button>
                  <button className="btn-select" style={{ fontSize: '11.5px' }} onClick={() => addBlock('paragraph')}>
                    <FileText size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Paragraph
                  </button>
                  <button className="btn-select" style={{ fontSize: '11.5px' }} onClick={() => addBlock('quote')}>
                    <Quote size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Blockquote
                  </button>
                  <button className="btn-select" style={{ fontSize: '11.5px' }} onClick={() => addBlock('list')}>
                    <List size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> List items
                  </button>
                  <button className="btn-select" style={{ fontSize: '11.5px' }} onClick={() => addBlock('image')}>
                    <ImageIcon size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Image Block
                  </button>
                </div>
              </div>

              <div className="config-group" style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <label className="config-label">Publish Visibility</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer', fontWeight: '500' }}>
                    <input 
                      type="checkbox" 
                      style={{ accentColor: 'var(--accent)' }}
                      checked={visibility !== false} 
                      onChange={(e) => updateVisibility(e.target.checked)} 
                    />
                    Make Article Public
                  </label>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    If unchecked, visitors opening the URL will see a private/hidden page.
                  </span>
                </div>
              </div>

              <div className="config-group" style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <label className="config-label">Toggle Layout Sections</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={layout.showHeader} onChange={(e) => updateLayout('showHeader', e.target.checked)} />
                    Show Page Header
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={layout.showFooter} onChange={(e) => updateLayout('showFooter', e.target.checked)} />
                    Show Page Footer
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB B: DESIGN SYSTEM */}
          {activeTab === 'design' && (
            <div>
              <div className="config-group">
                <label className="config-label">Page Color Theme</label>
                <div className="theme-selector">
                  <button className={`btn-select ${theme.bgClass === 'theme-light' ? 'active' : ''}`} onClick={() => updateTheme('bgClass', 'theme-light')}>Light Sand</button>
                  <button className={`btn-select ${theme.bgClass === 'theme-dark' ? 'active' : ''}`} onClick={() => updateTheme('bgClass', 'theme-dark')}>Dark Cocoa</button>
                  <button className={`btn-select ${theme.bgClass === 'theme-sepia' ? 'active' : ''}`} onClick={() => updateTheme('bgClass', 'theme-sepia')}>Cream Sepia</button>
                  <button className={`btn-select ${theme.bgClass === 'theme-forest' ? 'active' : ''}`} onClick={() => updateTheme('bgClass', 'theme-forest')}>Sage Green</button>
                  <button className={`btn-select ${theme.bgClass === 'theme-cyberpunk' ? 'active' : ''}`} onClick={() => updateTheme('bgClass', 'theme-cyberpunk')}>Cyber Neon</button>
                </div>
              </div>

              <div className="config-group" style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <label className="config-label">Typography Style</label>
                <div className="font-selector">
                  <button className={`btn-select ${theme.fontClass === 'font-sans' ? 'active' : ''}`} onClick={() => updateTheme('fontClass', 'font-sans')}>Inter Sans</button>
                  <button className={`btn-select ${theme.fontClass === 'font-serif' ? 'active' : ''}`} onClick={() => updateTheme('fontClass', 'font-serif')}>Lora Serif</button>
                  <button className={`btn-select ${theme.fontClass === 'font-display' ? 'active' : ''}`} onClick={() => updateTheme('fontClass', 'font-display')}>Outfit Bold</button>
                  <button className={`btn-select ${theme.fontClass === 'font-classic' ? 'active' : ''}`} onClick={() => updateTheme('fontClass', 'font-classic')}>Playfair Display</button>
                  <button className={`btn-select ${theme.fontClass === 'font-mono' ? 'active' : ''}`} onClick={() => updateTheme('fontClass', 'font-mono')}>Mono Code</button>
                </div>
              </div>

              <div className="config-group" style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <label className="config-label">Container Width</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  <button className={`btn-select ${theme.margins === 'narrow' ? 'active' : ''}`} onClick={() => updateTheme('margins', 'narrow')}>Narrow</button>
                  <button className={`btn-select ${theme.margins === 'normal' ? 'active' : ''}`} onClick={() => updateTheme('margins', 'normal')}>Normal</button>
                  <button className={`btn-select ${theme.margins === 'wide' ? 'active' : ''}`} onClick={() => updateTheme('margins', 'wide')}>Wide</button>
                </div>
              </div>

              <div className="config-group" style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <label className="config-label">Content Padding</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  <button className={`btn-select ${theme.padding === 'narrow' ? 'active' : ''}`} onClick={() => updateTheme('padding', 'narrow')}>Small</button>
                  <button className={`btn-select ${theme.padding === 'normal' ? 'active' : ''}`} onClick={() => updateTheme('padding', 'normal')}>Medium</button>
                  <button className={`btn-select ${theme.padding === 'wide' ? 'active' : ''}`} onClick={() => updateTheme('padding', 'wide')}>Large</button>
                </div>
              </div>
            </div>
          )}

          {/* TAB C: HISTORY & VERSION CONTROL */}
          {activeTab === 'history' && (
            <div>
              <div className="config-group" style={{ backgroundColor: 'rgba(232,165,152,0.06)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border)', marginBottom: '20px' }}>
                <label className="config-label" style={{ fontSize: '11px', color: 'var(--text-main)', marginBottom: '8px' }}>Create Version Backup</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="E.g. Changed cover photo..." 
                    value={snapshotLabel}
                    onChange={(e) => setSnapshotLabel(e.target.value)}
                    style={{ padding: '8px 10px', fontSize: '12px' }}
                  />
                  <button 
                    className="btn-primary" 
                    style={{ padding: '6px 12px', fontSize: '11.5px', justifyContent: 'center', boxShadow: 'none' }}
                    onClick={handleCreateSnapshot}
                  >
                    Save Snapshot
                  </button>
                </div>
              </div>

              <div className="config-group">
                <label className="config-label">Saved Snapshots ({versions?.length || 0})</label>
                {(!versions || versions.length === 0) ? (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center' }}>No version history recorded. Save a snapshot above.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {versions.map((ver, idx) => (
                      <div 
                        key={ver.versionId || idx} 
                        className="timeline-item"
                        style={{ paddingBottom: '12px' }}
                      >
                        <div style={{ fontWeight: '700', fontSize: '13px', color: 'var(--text-main)' }}>{ver.label}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>{new Date(ver.timestamp).toLocaleString()}</div>
                        <button 
                          className="btn-secondary" 
                          style={{ padding: '4px 8px', fontSize: '10.5px' }}
                          onClick={() => handleRestoreSnapshot(ver)}
                        >
                          Restore State
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB D: SEO AUDITS */}
          {activeTab === 'seo' && (
            <div>
              <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: 'rgba(232, 165, 152, 0.15)', border: '1px solid var(--border)', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '0.05em', color: 'var(--accent-hover)' }}>SEO SCORE</span>
                  <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)' }}>{analysisResults.seoScore || 85}%</span>
                </div>
                <div style={{ fontSize: '12px', fontWeight: '600' }}>Topic: <span style={{ color: 'var(--text-main)' }}>{analysisResults.topic}</span></div>
              </div>

              <div className="config-group">
                <label className="config-label">AI Optimization Details</label>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px', color: 'var(--text-muted)', listStyle: 'none' }}>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Check size={14} className="text-accent" /> Tone: <strong>{analysisResults.tone}</strong>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Check size={14} className="text-accent" /> Readability: <strong>{analysisResults.readability}</strong>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Check size={14} className="text-accent" /> Style: <strong>{analysisResults.style}</strong>
                  </li>
                </ul>
              </div>

              <div className="config-group" style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <label className="config-label">Target Keywords</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {analysisResults.keywords && analysisResults.keywords.map((kw, i) => (
                    <span key={i} style={{ fontSize: '11.5px', padding: '4px 8px', borderRadius: '4px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-main)', fontWeight: '500' }}>
                      #{kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Panel */}
        <div style={{ padding: '20px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: 'rgba(232,165,152,0.02)' }}>
          <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => handleSave(false)} disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handlePublish} disabled={publishing}>
            <Send size={16} /> {publishing ? 'Publishing...' : 'Republish Article'}
          </button>
        </div>
      </aside>

      {/* 2. MAIN EDITOR CANVAS */}
      <main className="editor-canvas-container">
        {/* Top Control Bar */}
        <div className="top-header no-print" style={{ marginBottom: '30px', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow)', padding: '0 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Status: <strong style={{ color: 'var(--accent-hover)' }}>{article.status.toUpperCase()}</strong>
            </span>
            {visibility === false && (
              <span style={{ fontSize: '11px', color: '#fff', backgroundColor: '#ef4444', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>
                PRIVATE
              </span>
            )}
          </div>
          
          {/* Undo/Redo */}
          <div style={{ display: 'flex', gap: '4px', border: '1px solid var(--border)', borderRadius: '8px', padding: '2px', backgroundColor: 'var(--bg-card)' }}>
            <button 
              className="btn-secondary" 
              style={{ padding: '6px 10px', border: 'none', background: 'none' }} 
              onClick={triggerUndo} 
              disabled={historyStack.length === 0}
              title="Undo (Ctrl+Z)"
            >
              <Undo size={14} style={{ opacity: historyStack.length === 0 ? 0.3 : 1 }} />
            </button>
            <button 
              className="btn-secondary" 
              style={{ padding: '6px 10px', border: 'none', background: 'none' }} 
              onClick={triggerRedo} 
              disabled={futureStack.length === 0}
              title="Redo (Ctrl+Y)"
            >
              <Redo size={14} style={{ opacity: futureStack.length === 0 ? 0.3 : 1 }} />
            </button>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn-secondary" onClick={() => setShowPreview(true)}>
              <Eye size={16} /> Live Preview
            </button>
          </div>
        </div>

        {/* Simulated Document Page */}
        <div className="editor-active">
          <div className={`theme-${theme.bgClass.replace('theme-', '')} font-${theme.fontClass.replace('font-', '')} article-canvas w-${theme.margins} m-${theme.padding}`}>
            
            {layout.showHeader && (
              <header style={{ paddingBottom: '16px', marginBottom: '20px', borderBottom: '1px solid var(--article-border)', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--article-meta)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={14} className="text-accent" /> Creator Workspace
                </div>
                <div>{new Date(article.createdAt).toLocaleDateString()}</div>
              </header>
            )}

            {/* Editable Title */}
            <div style={{ marginBottom: '2.5rem' }}>
              <input
                type="text"
                value={title}
                onChange={(e) => updateArticleContent({ title: e.target.value })}
                placeholder="Enter Article Title"
                style={{
                  width: '100%',
                  fontSize: '2.4rem',
                  fontWeight: '800',
                  color: 'var(--article-heading)',
                  border: '1px solid transparent',
                  background: 'transparent',
                  outline: 'none',
                  marginBottom: '12px',
                  padding: '4px',
                  lineHeight: '1.2'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
                onBlur={(e) => e.target.style.borderColor = 'transparent'}
              />

              <div style={{ display: 'flex', gap: '12px', fontSize: '13px', color: 'var(--article-meta)', marginBottom: '16px' }}>
                <span>Author: {article.originalContent.author}</span>
                <span>•</span>
                <span>Original Link: <a href={article.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-hover)', textDecoration: 'none', fontWeight: '500' }}>Original URL</a></span>
              </div>

              {/* Summary field */}
              <textarea
                value={summary}
                onChange={(e) => updateArticleContent({ summary: e.target.value })}
                placeholder="Write a brief article summary/intro..."
                rows="2"
                style={{
                  width: '100%',
                  fontSize: '1.1rem',
                  fontStyle: 'italic',
                  color: 'var(--article-meta)',
                  borderLeft: '4px solid var(--accent)',
                  paddingLeft: '12px',
                  background: 'transparent',
                  borderTop: 'none',
                  borderRight: 'none',
                  borderBottom: 'none',
                  outline: 'none',
                  resize: 'none',
                  marginBottom: '20px'
                }}
              />

              {article.originalContent.coverImage && (
                <div style={{ borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
                  <img 
                    src={article.originalContent.coverImage} 
                    alt="Cover Banner" 
                    style={{ width: '100%', height: '280px', objectFit: 'cover' }} 
                  />
                  <div style={{ position: 'absolute', bottom: '10px', right: '10px', fontSize: '11px', backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff', padding: '4px 8px', borderRadius: '4px' }}>
                    Original Cover Image
                  </div>
                </div>
              )}
            </div>

            {/* Sequential Blocks */}
            <div className={`article-body columns-${layout.columnCount || 1}`}>
              {sections && sections.map((sec, index) => {
                const renderBlock = (block, idx, isNested = false, gridId = null, colId = null) => {
                  
                  // TEXT FORMATTING PRESETS
                  const styles = block.styles || { align: 'left', fontSize: 'normal', color: 'default' };
                  const alignVal = styles.align || 'left';
                  const fontSizePreset = styles.fontSize || 'normal';
                  const textColorPreset = styles.color || 'default';
                  const isTextSettingsActive = activeTextSettings === block.id;

                  // Inline styles for text custom changes
                  const getTextStyles = (isHeading = false) => {
                    const alignStyle = { textAlign: alignVal };
                    
                    let sizeStyle = {};
                    if (isHeading) {
                      sizeStyle = {
                        fontSize: fontSizePreset === 'small' ? '1.2rem' : fontSizePreset === 'large' ? '2.1rem' : fontSizePreset === 'xlarge' ? '2.6rem' : '1.8rem'
                      };
                    } else {
                      sizeStyle = {
                        fontSize: fontSizePreset === 'small' ? '0.9rem' : fontSizePreset === 'large' ? '1.25rem' : fontSizePreset === 'xlarge' ? '1.45rem' : '1.05rem'
                      };
                    }

                    let colorStyle = {};
                    if (textColorPreset === 'rose') colorStyle = { color: 'var(--accent)' };
                    else if (textColorPreset === 'caramel') colorStyle = { color: 'var(--accent-hover)' };
                    else if (textColorPreset === 'muted') colorStyle = { color: 'var(--article-meta)' };
                    else colorStyle = { color: isHeading ? 'var(--article-heading)' : 'var(--article-text)' };

                    return { ...alignStyle, ...sizeStyle, ...colorStyle };
                  };

                  switch (block.type) {
                    case 'heading':
                      return (
                        <div key={block.id} className="section-block">
                          <div className="block-actions">
                            {!isNested && (
                              <>
                                <button onClick={() => moveBlock(idx, -1)} disabled={idx === 0}><ArrowUp size={10} /></button>
                                <button onClick={() => moveBlock(idx, 1)} disabled={idx === sections.length - 1}><ArrowDown size={10} /></button>
                              </>
                            )}
                            <button onClick={() => setActiveTextSettings(isTextSettingsActive ? null : block.id)} title="Edit Text Styles" style={{ backgroundColor: 'var(--accent-hover)' }}><Palette size={10} /></button>
                            <button onClick={() => deleteBlock(block.id)} style={{ backgroundColor: '#ef4444' }}><Trash2 size={10} /></button>
                          </div>

                          {/* Text Style Box */}
                          {isTextSettingsActive && (
                            <div style={{ padding: '8px', backgroundColor: 'var(--bg-sidebar)', border: '1px solid var(--border)', borderRadius: '6px', marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-muted)', marginRight: '6px' }}>ALIGN:</span>
                                {['left', 'center', 'right', 'justify'].map(al => (
                                  <button key={al} className={`btn-select ${alignVal === al ? 'active' : ''}`} style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => updateSection(block.id, { styles: { ...styles, align: al } })}>
                                    {al}
                                  </button>
                                ))}
                              </div>
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-muted)', marginRight: '6px' }}>SIZE:</span>
                                {['small', 'normal', 'large', 'xlarge'].map(sz => (
                                  <button key={sz} className={`btn-select ${fontSizePreset === sz ? 'active' : ''}`} style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => updateSection(block.id, { styles: { ...styles, fontSize: sz } })}>
                                    {sz}
                                  </button>
                                ))}
                              </div>
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-muted)', marginRight: '6px' }}>COLOR:</span>
                                {['default', 'caramel', 'rose', 'muted'].map(col => (
                                  <button key={col} className={`btn-select ${textColorPreset === col ? 'active' : ''}`} style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => updateSection(block.id, { styles: { ...styles, color: col } })}>
                                    {col}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          <input
                            type="text"
                            value={block.content}
                            onChange={(e) => updateSection(block.id, { content: e.target.value })}
                            style={{
                              width: '100%',
                              fontWeight: '800',
                              border: '1px solid transparent',
                              background: 'transparent',
                              outline: 'none',
                              padding: '2px',
                              ...getTextStyles(true)
                            }}
                            onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
                            onBlur={(e) => e.target.style.borderColor = 'transparent'}
                          />
                        </div>
                      );

                    case 'paragraph':
                      return (
                        <div key={block.id} className="section-block">
                          <div className="block-actions">
                            {!isNested && (
                              <>
                                <button onClick={() => moveBlock(idx, -1)} disabled={idx === 0}><ArrowUp size={10} /></button>
                                <button onClick={() => moveBlock(idx, 1)} disabled={idx === sections.length - 1}><ArrowDown size={10} /></button>
                              </>
                            )}
                            <button onClick={() => setActiveTextSettings(isTextSettingsActive ? null : block.id)} title="Edit Text Styles" style={{ backgroundColor: 'var(--accent-hover)' }}><Palette size={10} /></button>
                            <button onClick={() => deleteBlock(block.id)} style={{ backgroundColor: '#ef4444' }}><Trash2 size={10} /></button>
                          </div>

                          {/* Text Style Box */}
                          {isTextSettingsActive && (
                            <div style={{ padding: '8px', backgroundColor: 'var(--bg-sidebar)', border: '1px solid var(--border)', borderRadius: '6px', marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-muted)', marginRight: '6px' }}>ALIGN:</span>
                                {['left', 'center', 'right', 'justify'].map(al => (
                                  <button key={al} className={`btn-select ${alignVal === al ? 'active' : ''}`} style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => updateSection(block.id, { styles: { ...styles, align: al } })}>
                                    {al}
                                  </button>
                                ))}
                              </div>
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-muted)', marginRight: '6px' }}>SIZE:</span>
                                {['small', 'normal', 'large', 'xlarge'].map(sz => (
                                  <button key={sz} className={`btn-select ${fontSizePreset === sz ? 'active' : ''}`} style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => updateSection(block.id, { styles: { ...styles, fontSize: sz } })}>
                                    {sz}
                                  </button>
                                ))}
                              </div>
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-muted)', marginRight: '6px' }}>COLOR:</span>
                                {['default', 'caramel', 'rose', 'muted'].map(col => (
                                  <button key={col} className={`btn-select ${textColorPreset === col ? 'active' : ''}`} style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => updateSection(block.id, { styles: { ...styles, color: col } })}>
                                    {col}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          <textarea
                            value={block.content}
                            onChange={(e) => {
                              updateSection(block.id, { content: e.target.value });
                              e.target.style.height = 'auto';
                              e.target.style.height = `${e.target.scrollHeight}px`;
                            }}
                            style={{
                              width: '100%',
                              lineHeight: '1.7',
                              border: '1px solid transparent',
                              background: 'transparent',
                              outline: 'none',
                              padding: '2px',
                              resize: 'none',
                              overflow: 'hidden',
                              ...getTextStyles(false)
                            }}
                            onFocus={(e) => {
                              e.target.style.borderColor = 'var(--accent)';
                              e.target.style.height = `${e.target.scrollHeight}px`;
                            }}
                            onBlur={(e) => e.target.style.borderColor = 'transparent'}
                            ref={(el) => {
                              if (el) {
                                el.style.height = 'auto';
                                el.style.height = `${el.scrollHeight}px`;
                              }
                            }}
                          />
                        </div>
                      );

                    case 'quote':
                      return (
                        <div key={block.id} className="section-block">
                          <div className="block-actions">
                            {!isNested && (
                              <>
                                <button onClick={() => moveBlock(idx, -1)}><ArrowUp size={10} /></button>
                                <button onClick={() => moveBlock(idx, 1)}><ArrowDown size={10} /></button>
                              </>
                            )}
                            <button onClick={() => deleteBlock(block.id)} style={{ backgroundColor: '#ef4444' }}><Trash2 size={10} /></button>
                          </div>

                          <div style={{ display: 'flex', gap: '12px' }}>
                            <div style={{ width: '4px', backgroundColor: 'var(--accent)', borderRadius: '2px' }} />
                            <textarea
                              value={block.content}
                              onChange={(e) => updateSection(block.id, { content: e.target.value })}
                              style={{
                                width: '100%',
                                fontStyle: 'italic',
                                fontSize: '1.1rem',
                                color: 'var(--article-meta)',
                                border: 'none',
                                background: 'transparent',
                                outline: 'none',
                                padding: '4px 0',
                                resize: 'none'
                              }}
                            />
                          </div>
                        </div>
                      );

                    case 'list':
                      return (
                        <div key={block.id} className="section-block">
                          <div className="block-actions">
                            {!isNested && (
                              <>
                                <button onClick={() => moveBlock(idx, -1)}><ArrowUp size={10} /></button>
                                <button onClick={() => moveBlock(idx, 1)}><ArrowDown size={10} /></button>
                              </>
                            )}
                            <button onClick={() => deleteBlock(block.id)} style={{ backgroundColor: '#ef4444' }}><Trash2 size={10} /></button>
                          </div>

                          <ul style={{ paddingLeft: '20px', lineHeight: '1.7' }}>
                            {block.items && block.items.map((item, itemIdx) => (
                              <li key={itemIdx} style={{ marginBottom: '6px' }}>
                                <input
                                  type="text"
                                  value={item}
                                  onChange={(e) => {
                                    const newItems = [...block.items];
                                    newItems[itemIdx] = e.target.value;
                                    updateSection(block.id, { items: newItems });
                                  }}
                                  style={{
                                    border: '1px solid transparent',
                                    background: 'transparent',
                                    outline: 'none',
                                    color: 'var(--article-text)',
                                    width: '90%',
                                    fontSize: '1rem'
                                  }}
                                  onFocus={(e) => e.target.style.borderColor = 'var(--border)'}
                                  onBlur={(e) => e.target.style.borderColor = 'transparent'}
                                />
                              </li>
                            ))}
                          </ul>
                        </div>
                      );

                    case 'image':
                      const defaultMedia = {
                        url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600',
                        position: 'center',
                        size: '100%',
                        rotation: 0,
                        borderWidth: '0px',
                        borderColor: '#EADBC8',
                        boxShadow: 'none',
                        borderRadius: '8px',
                        crop: { zoom: 1, x: 0, y: 0 }
                      };
                      const media = { ...defaultMedia, ...block.media };
                      const positionVal = media.position || 'center';
                      const sizeVal = media.size || '100%';
                      const rotationVal = media.rotation || 0;
                      const zoomVal = media.crop?.zoom || 1;
                      
                      const borderWidthVal = media.borderWidth || '0px';
                      const borderColorVal = media.borderColor || '#EADBC8';
                      const borderRadiusVal = media.borderRadius || '8px';
                      const boxShadowVal = media.boxShadow || 'none';

                      const isImgSettingsActive = activeImageSettings === block.id;

                      return (
                        <div key={block.id} className={`section-block block-float-${positionVal}`} style={{ clear: positionVal === 'center' || positionVal === 'banner' ? 'both' : 'none' }}>
                          <div className="block-actions">
                            {!isNested && (
                              <>
                                <button onClick={() => moveBlock(idx, -1)}><ArrowUp size={10} /></button>
                                <button onClick={() => moveBlock(idx, 1)}><ArrowDown size={10} /></button>
                              </>
                            )}
                            <button onClick={() => deleteBlock(block.id)} style={{ backgroundColor: '#ef4444' }}><Trash2 size={10} /></button>
                          </div>

                          {/* Image box frame */}
                          <div style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '12px', backgroundColor: 'rgba(232,165,152,0.02)', margin: '15px 0' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>IMAGE DESIGNER</span>
                              <button 
                                className="btn-secondary" 
                                style={{ padding: '4px 10px', fontSize: '11px' }}
                                onClick={() => setActiveImageSettings(isImgSettingsActive ? null : block.id)}
                              >
                                {isImgSettingsActive ? 'Close Settings' : 'Edit Frame & Float'}
                              </button>
                            </div>

                            {/* Image Options Drawer */}
                            {isImgSettingsActive && (
                              <div style={{ padding: '12px', backgroundColor: 'var(--bg-sidebar)', border: '1px solid var(--border)', borderRadius: '10px', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                <div>
                                  <label className="config-label" style={{ fontSize: '10px' }}>Width Size: {sizeVal}</label>
                                  <div style={{ display: 'flex', gap: '6px' }}>
                                    {['25%', '50%', '75%', '100%'].map(sz => (
                                      <button 
                                        key={sz} 
                                        className={`btn-select ${sizeVal === sz ? 'active' : ''}`}
                                        style={{ padding: '5px 10px', fontSize: '11px' }}
                                        onClick={() => updateSection(block.id, { media: { ...media, size: sz } })}
                                      >
                                        {sz}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <label className="config-label" style={{ fontSize: '10px' }}>Float Wrap Alignment</label>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                    <button 
                                      className={`btn-select ${positionVal === 'left' ? 'active' : ''}`}
                                      style={{ padding: '5px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                      onClick={() => updateSection(block.id, { media: { ...media, position: 'left' } })}
                                      title="Float Left Upper"
                                    >
                                      <AlignLeft size={12} /> Float Left
                                    </button>
                                    <button 
                                      className={`btn-select ${positionVal === 'center' ? 'active' : ''}`}
                                      style={{ padding: '5px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                      onClick={() => updateSection(block.id, { media: { ...media, position: 'center' } })}
                                    >
                                      <AlignCenter size={12} /> Center
                                    </button>
                                    <button 
                                      className={`btn-select ${positionVal === 'right' ? 'active' : ''}`}
                                      style={{ padding: '5px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                      onClick={() => updateSection(block.id, { media: { ...media, position: 'right' } })}
                                      title="Float Right Upper"
                                    >
                                      <AlignRight size={12} /> Float Right
                                    </button>
                                    <button 
                                      className={`btn-select ${positionVal === 'banner' ? 'active' : ''}`}
                                      style={{ padding: '5px 10px', fontSize: '11px' }}
                                      onClick={() => updateSection(block.id, { media: { ...media, position: 'banner' } })}
                                    >
                                      Full Banner
                                    </button>
                                  </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                  <div>
                                    <label className="config-label" style={{ fontSize: '10px' }}>Border Width</label>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      {['0px', '1px', '2px', '4px'].map(bw => (
                                        <button 
                                          key={bw} 
                                          className={`btn-select ${borderWidthVal === bw ? 'active' : ''}`}
                                          style={{ padding: '4px 8px', fontSize: '10px' }}
                                          onClick={() => updateSection(block.id, { media: { ...media, borderWidth: bw } })}
                                        >
                                          {bw}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div>
                                    <label className="config-label" style={{ fontSize: '10px' }}>Corner Radius</label>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      {['0px', '8px', '16px', '50%'].map(br => (
                                        <button 
                                          key={br} 
                                          className={`btn-select ${borderRadiusVal === br ? 'active' : ''}`}
                                          style={{ padding: '4px 8px', fontSize: '10px' }}
                                          onClick={() => updateSection(block.id, { media: { ...media, borderRadius: br } })}
                                        >
                                          {br === '50%' ? 'Circle' : br}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div>
                                    <label className="config-label" style={{ fontSize: '10px' }}>Frame Shadow</label>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      {['none', 'soft', 'heavy'].map(sh => (
                                        <button 
                                          key={sh} 
                                          className={`btn-select ${boxShadowVal === sh ? 'active' : ''}`}
                                          style={{ padding: '4px 8px', fontSize: '10px' }}
                                          onClick={() => updateSection(block.id, { media: { ...media, boxShadow: sh } })}
                                        >
                                          {sh}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div>
                                    <label className="config-label" style={{ fontSize: '10px' }}>Border Color</label>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      {['#EADBC8', '#E8A598', '#4A3E3D', '#D4A373'].map(col => (
                                        <button 
                                          key={col} 
                                          className="btn-select"
                                          style={{ 
                                            width: '24px', 
                                            height: '24px', 
                                            borderRadius: '50%', 
                                            backgroundColor: col, 
                                            padding: '0', 
                                            border: borderColorVal === col ? '2px solid var(--text-main)' : '1px solid #ccc',
                                            cursor: 'pointer' 
                                          }}
                                          onClick={() => updateSection(block.id, { media: { ...media, borderColor: col } })}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                                  <div style={{ flex: '1', minWidth: '120px' }}>
                                    <label className="config-label" style={{ fontSize: '10px' }}>Zoom Crop: {zoomVal}x</label>
                                    <input 
                                      type="range" 
                                      min="1" 
                                      max="2.5" 
                                      step="0.1" 
                                      value={zoomVal} 
                                      onChange={(e) => updateSection(block.id, { media: { ...media, crop: { ...media.crop, zoom: parseFloat(e.target.value) } } })}
                                      style={{ width: '100%', accentColor: 'var(--accent)' }}
                                    />
                                  </div>
                                  <div>
                                    <label className="config-label" style={{ fontSize: '10px' }}>Rotation</label>
                                    <button 
                                      className="btn-secondary" 
                                      style={{ padding: '4px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                      onClick={() => {
                                        const newRot = (rotationVal + 90) % 360;
                                        updateSection(block.id, { media: { ...media, rotation: newRot } });
                                      }}
                                    >
                                      <RotateCw size={12} /> Rotate 90°
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <label className="config-label" style={{ fontSize: '10px' }}>Replace Image Source</label>
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <input 
                                      type="text" 
                                      className="input-field" 
                                      style={{ padding: '4px 8px', fontSize: '11px' }}
                                      placeholder="Paste URL..." 
                                      value={media.url || ''}
                                      onChange={(e) => updateSection(block.id, { media: { ...media, url: e.target.value } })}
                                    />
                                    <label className="btn-secondary" style={{ padding: '6px 10px', cursor: 'pointer', fontSize: '11.5px', display: 'flex', gap: '4px', alignItems: 'center' }}>
                                      <Upload size={12} /> Upload
                                      <input 
                                        type="file" 
                                        accept="image/*" 
                                        style={{ display: 'none' }} 
                                        onChange={(e) => handleImageUpload(block.id, e.target.files[0])} 
                                      />
                                    </label>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Render Image in Canvas */}
                            <div 
                              className={`img-container img-size-${sizeVal.replace('%', '')}`}
                              style={{ 
                                overflow: 'hidden', 
                                border: borderWidthVal !== '0px' ? `${borderWidthVal} solid ${borderColorVal}` : '1px solid rgba(0,0,0,0.05)', 
                                borderRadius: borderRadiusVal,
                                boxShadow: boxShadowVal === 'soft' ? '0 10px 15px -3px rgba(0, 0, 0, 0.05)' : boxShadowVal === 'heavy' ? '0 20px 25px -5px rgba(0, 0, 0, 0.15)' : 'none',
                                display: 'block',
                                margin: '0 auto'
                              }}
                            >
                              <img 
                                src={media.url || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600'} 
                                alt={block.content} 
                                className={`rotate-${rotationVal}`}
                                style={{ 
                                  width: '100%', 
                                  height: 'auto',
                                  display: 'block',
                                  transform: `scale(${zoomVal}) rotate(${rotationVal}deg)`,
                                  transformOrigin: 'center center',
                                  transition: 'transform 0.2s ease'
                                }} 
                              />
                            </div>
                            
                            <input 
                              type="text" 
                              className="input-field" 
                              style={{ border: 'none', background: 'transparent', textAlign: 'center', fontSize: '12px', fontStyle: 'italic', width: '100%', color: 'var(--article-meta)', marginTop: '8px' }}
                              placeholder="Add caption..."
                              value={block.content}
                              onChange={(e) => updateSection(block.id, { content: e.target.value })}
                            />
                          </div>
                        </div>
                      );

                    default:
                      return null;
                  }
                };

                // Grid Columns Block
                if (sec.type === 'grid') {
                  return (
                    <div key={sec.id} className="section-block" style={{ border: '1px dashed var(--accent)', borderRadius: '12px', padding: '18px', margin: '24px 0', clear: 'both', backgroundColor: 'rgba(232, 165, 152, 0.02)', breakInside: 'avoid' }}>
                      <div className="block-actions">
                        <button onClick={() => moveBlock(index, -1)}><ArrowUp size={10} /></button>
                        <button onClick={() => moveBlock(index, 1)}><ArrowDown size={10} /></button>
                        <button onClick={() => deleteBlock(sec.id)} style={{ backgroundColor: '#ef4444' }}><Trash2 size={10} /></button>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', color: 'var(--accent-hover)' }}>
                          <Columns size={12} /> COLUMNS SECTION DIVISION
                        </span>
                      </div>

                      <div className="section-grid grid-col-2">
                        {sec.columns.map((col, colIdx) => (
                          <div key={col.id} className="column-box">
                            {col.sections.length === 0 ? (
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>Empty column</div>
                            ) : (
                              col.sections.map((nestedSec, nestedIdx) => (
                                renderBlock(nestedSec, nestedIdx, true, sec.id, col.id)
                              ))
                            )}
                            
                            {/* Column Add Buttons */}
                            <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'center', gap: '4px' }}>
                              <button className="btn-secondary" style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => addBlockToColumn(sec.id, col.id, 'heading')}>
                                + Head
                              </button>
                              <button className="btn-secondary" style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => addBlockToColumn(sec.id, col.id, 'paragraph')}>
                                + Para
                              </button>
                              <button className="btn-secondary" style={{ padding: '3px 6px', fontSize: '9.5px' }} onClick={() => addBlockToColumn(sec.id, col.id, 'image')}>
                                + Img
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                return renderBlock(sec, index);
              })}
            </div>

            {/* In-Canvas Addition button */}
            <div className="no-print" style={{ display: 'flex', justifyContent: 'center', marginTop: '40px', borderTop: '1px dashed var(--border)', paddingTop: '20px', clear: 'both' }}>
              <div style={{ position: 'relative' }}>
                <button className="btn-secondary" onClick={() => setShowAddMenu(!showAddMenu)} style={{ display: 'flex', gap: '6px', alignItems: 'center', fontSize: '13px' }}>
                  <Plus size={16} /> Add Page Element Block
                </button>
                
                {showAddMenu && (
                  <div style={{
                    position: 'absolute',
                    top: '40px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    boxShadow: 'var(--shadow-lg)',
                    borderRadius: '8px',
                    width: '180px',
                    padding: '8px',
                    zIndex: 200,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}>
                    <button className="btn-secondary" style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }} onClick={() => addBlock('heading')}>
                      Heading Block
                    </button>
                    <button className="btn-secondary" style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }} onClick={() => addBlock('paragraph')}>
                      Paragraph Block
                    </button>
                    <button className="btn-secondary" style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }} onClick={() => addBlock('quote')}>
                      Quote Block
                    </button>
                    <button className="btn-secondary" style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }} onClick={() => addBlock('list')}>
                      List Block
                    </button>
                    <button className="btn-secondary" style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }} onClick={() => addBlock('image')}>
                      Image Block
                    </button>
                    <button className="btn-secondary" style={{ width: '100%', justifyContent: 'flex-start', border: 'none', color: 'var(--accent-hover)' }} onClick={() => addBlock('grid')}>
                      2-Columns Row
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Canvas Page Footer */}
            {layout.showFooter && (
              <footer style={{ marginTop: '48px', paddingTop: '16px', borderTop: '1px solid var(--article-border)', textAlign: 'center', fontSize: '12px', color: 'var(--article-meta)', clear: 'both' }}>
                <p>© {new Date().getFullYear()} Published via AetherPublish. Custom design saved as draft.</p>
              </footer>
            )}
          </div>
        </div>
      </main>

      {/* 3. PREVIEW MODAL */}
      {showPreview && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000 }}>
          <div className="modal-overlay" style={{ padding: '20px' }}>
            <div className="modal-content" style={{ width: '100%', height: '95vh', display: 'flex', flexDirection: 'column' }}>
              <div className="modal-header">
                <h2 style={{ fontSize: '16px', fontWeight: '700' }}>Desktop Reader Layout Preview</h2>
                <button className="btn-secondary" onClick={() => setShowPreview(false)}>✕</button>
              </div>
              <div className="modal-body" style={{ display: 'flex', justifyContent: 'center', backgroundColor: '#e2e8f0', padding: '20px' }}>
                <div style={{ width: '100%', backgroundColor: 'var(--article-bg)' }}>
                  <div style={{ height: '100%', overflowY: 'auto', maxHeight: '72vh', padding: '24px' }}>
                    
                    <article className={`theme-${theme.bgClass.replace('theme-', '')} font-${theme.fontClass.replace('font-', '')} article-canvas w-${theme.margins} m-${theme.padding}`} style={{ border: 'none', boxShadow: 'none' }}>
                      
                      {layout.showHeader && (
                        <header style={{ paddingBottom: '16px', marginBottom: '24px', borderBottom: '1px solid var(--article-border)', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--article-meta)' }}>
                          <div>Published via AetherPublish</div>
                          <div>{new Date(article.createdAt).toLocaleDateString()}</div>
                        </header>
                      )}

                      <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--article-heading)', marginBottom: '12px' }}>{title}</h1>
                      
                      {summary && <p style={{ fontSize: '1.1rem', fontStyle: 'italic', color: 'var(--article-meta)', borderLeft: '3px solid var(--accent)', paddingLeft: '12px', marginBottom: '24px' }}>{summary}</p>}

                      {article.originalContent.coverImage && <img src={article.originalContent.coverImage} alt="Cover" style={{ width: '100%', height: '320px', objectFit: 'cover', borderRadius: '8px', marginBottom: '24px' }} />}

                      <div className={`columns-${layout.columnCount || 1}`}>
                        {sections && sections.map((nestedSec) => {
                          if (nestedSec.type === 'grid') {
                            return (
                              <div key={nestedSec.id} className="section-grid grid-col-2" style={{ clear: 'both', margin: '20px 0', breakInside: 'avoid' }}>
                                {nestedSec.columns.map((col) => (
                                  <div key={col.id}>
                                    {col.sections.map((block) => (
                                      <div key={block.id} style={{ marginBottom: '14px' }}>
                                        {block.type === 'heading' && <h3 style={{ color: 'var(--article-heading)', fontWeight: '700' }}>{block.content}</h3>}
                                        {block.type === 'paragraph' && <p style={{ fontSize: '1rem', lineHeight: '1.6' }}>{block.content}</p>}
                                        {block.type === 'image' && <img src={block.media?.url} alt="" style={{ width: '100%', borderRadius: '4px' }} />}
                                      </div>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            );
                          }
                          
                          if (nestedSec.type === 'heading') {
                            const Tag = `h${nestedSec.level || 2}`;
                            const headingStyles = nestedSec.styles || {};
                            const hAlign = headingStyles.align || 'left';
                            const hSize = headingStyles.fontSize || 'normal';
                            const hColor = headingStyles.color || 'default';
                            
                            const getHeadingColor = () => {
                              if (hColor === 'rose') return 'var(--accent)';
                              if (hColor === 'caramel') return 'var(--accent-hover)';
                              if (hColor === 'muted') return 'var(--article-meta)';
                              return 'var(--article-heading)';
                            };

                            const getHeadingSize = () => {
                              if (hSize === 'small') return '1.2rem';
                              if (hSize === 'large') return '2.1rem';
                              if (hSize === 'xlarge') return '2.6rem';
                              return '1.8rem';
                            };

                            return (
                              <Tag 
                                key={nestedSec.id} 
                                style={{ 
                                  textAlign: hAlign,
                                  fontSize: getHeadingSize(),
                                  color: getHeadingColor(),
                                  marginTop: '1.8rem', 
                                  marginBottom: '0.8rem', 
                                  fontWeight: '800' 
                                }}
                              >
                                {nestedSec.content}
                              </Tag>
                            );
                          }
                          if (nestedSec.type === 'paragraph') {
                            const paraStyles = nestedSec.styles || {};
                            const pAlign = paraStyles.align || 'left';
                            const pSize = paraStyles.fontSize || 'normal';
                            const pColor = paraStyles.color || 'default';

                            const getParaColor = () => {
                              if (pColor === 'rose') return 'var(--accent)';
                              if (pColor === 'caramel') return 'var(--accent-hover)';
                              if (pColor === 'muted') return 'var(--article-meta)';
                              return 'var(--article-text)';
                            };

                            const getParaSize = () => {
                              if (pSize === 'small') return '0.9rem';
                              if (pSize === 'large') return '1.25rem';
                              if (pSize === 'xlarge') return '1.45rem';
                              return '1.05rem';
                            };

                            return (
                              <p 
                                key={nestedSec.id} 
                                style={{ 
                                  textAlign: pAlign,
                                  fontSize: getParaSize(),
                                  color: getParaColor(),
                                  lineHeight: '1.65', 
                                  marginBottom: '1.25rem' 
                                }}
                              >
                                {nestedSec.content}
                              </p>
                            );
                          }
                          if (nestedSec.type === 'quote') {
                            return <blockquote key={nestedSec.id} style={{ padding: '12px 18px', margin: '20px 0', backgroundColor: 'var(--article-quote-bg)', borderLeft: '4px solid var(--accent)', fontStyle: 'italic', breakInside: 'avoid' }}>{nestedSec.content}</blockquote>;
                          }
                          if (nestedSec.type === 'list') {
                            return (
                              <ul key={nestedSec.id} style={{ paddingLeft: '20px', marginBottom: '1.25rem', breakInside: 'avoid' }}>
                                {nestedSec.items.map((item, idx) => <li key={idx} style={{ marginBottom: '4px' }}>{item}</li>)}
                              </ul>
                            );
                          }
                          if (nestedSec.type === 'image') {
                            const nestedMedia = { ...defaultMedia, ...nestedSec.media };
                            const nPosition = nestedMedia.position || 'center';
                            
                            return (
                              <div key={nestedSec.id} className={`img-container img-size-${nestedMedia.size ? nestedMedia.size.replace('%', '') : '100'} block-float-${nPosition}`} style={{ clear: nPosition === 'center' || nPosition === 'banner' ? 'both' : 'none', breakInside: 'avoid' }}>
                                <img 
                                  src={nestedMedia.url} 
                                  alt="" 
                                  className={`rotate-${nestedMedia.rotation || 0}`} 
                                  style={{ 
                                    width: '100%', 
                                    border: nestedMedia.borderWidth && nestedMedia.borderWidth !== '0px' ? `${nestedMedia.borderWidth} solid ${nestedMedia.borderColor || 'var(--border)'}` : 'none',
                                    boxShadow: nestedMedia.boxShadow === 'soft' ? '0 10px 15px -3px rgba(0, 0, 0, 0.05)' : nestedMedia.boxShadow === 'heavy' ? '0 20px 25px -5px rgba(0, 0, 0, 0.15)' : 'none',
                                    borderRadius: nestedMedia.borderRadius || '8px', 
                                    transform: `scale(${nestedMedia.crop?.zoom || 1})` 
                                  }} 
                                />
                                {nestedSec.content && <div style={{ fontSize: '11px', color: 'var(--article-meta)', textAlign: 'center', marginTop: '6px' }}>{nestedSec.content}</div>}
                              </div>
                            );
                          }
                          return null;
                        })}
                      </div>

                      {layout.showFooter && (
                        <footer style={{ marginTop: '40px', paddingTop: '16px', borderTop: '1px solid var(--article-border)', textAlign: 'center', fontSize: '12px', color: 'var(--article-meta)', clear: 'both' }}>
                          <p>© {new Date().getFullYear()} Published via AetherPublish</p>
                        </footer>
                      )}
                    </article>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
