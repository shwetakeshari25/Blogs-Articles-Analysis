import React, { useState, useEffect } from 'react';
import { 
  Globe, Plus, Search, Filter, Trash2, Edit, ExternalLink, 
  Settings as SettingsIcon, AlertCircle, FileText, CheckCircle, BarChart3,
  Eye, EyeOff, Archive, BookOpen, Clock, Heart
} from 'lucide-react';
import { API_URL } from '../config';

export default function Dashboard({ onEditArticle, onViewPublished, onOpenSettings }) {
  const [articles, setArticles] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState('');
  const [progressMsg, setProgressMsg] = useState('');

  // Fetch articles from database
  const loadArticles = async () => {
    try {
      const res = await fetch(`${API_URL}/api/articles`);
      if (res.ok) {
        const data = await res.json();
        setArticles(data);
      }
    } catch (err) {
      console.error('Failed to load articles:', err);
    }
  };

  useEffect(() => {
    loadArticles();
  }, []);

  // Handle URL fetch and AI generation
  const handleFetchAndGenerate = async () => {
    if (!urlInput.trim()) {
      setError('Please provide at least one valid URL.');
      return;
    }

    setError('');
    setLoading(true);
    setProgressMsg('Scraping article layout and text content...');

    const urls = urlInput.split(/[\n,]+/).map(u => u.trim()).filter(Boolean);
    const key = localStorage.getItem('gemini_api_key') || '';

    try {
      for (let i = 0; i < urls.length; i++) {
        const url = urls[i];
        setProgressMsg(`[${i + 1}/${urls.length}] Scraping: ${url}...`);
        
        const fetchRes = await fetch(`${API_URL}/api/articles/fetch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url })
        });

        if (!fetchRes.ok) {
          const errData = await fetchRes.json();
          throw new Error(errData.error || `Failed to fetch URL: ${url}`);
        }

        const scrapedData = await fetchRes.json();
        setProgressMsg(`[${i + 1}/${urls.length}] AI rewriting and layout analysis...`);

        const aiRes = await fetch(`${API_URL}/api/articles/analyze-generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            originalContent: scrapedData,
            url,
            apiKey: key
          })
        });

        if (!aiRes.ok) {
          const errData = await aiRes.json();
          throw new Error(errData.error || 'Failed AI rewrite execution.');
        }
      }

      setUrlInput('');
      setProgressMsg('');
      loadArticles();
    } catch (err) {
      setError(err.message || 'An unexpected error occurred during processing.');
    } finally {
      setLoading(false);
    }
  };

  // Toggle Visibility
  const toggleVisibility = async (id, currentVal, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`${API_URL}/api/articles/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visibility: !currentVal })
      });
      if (res.ok) {
        loadArticles();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete article
  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this article?')) return;

    try {
      const res = await fetch(`${API_URL}/api/articles/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        loadArticles();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Metrics calculations
  const totalScraped = articles.length;
  const publishedCount = articles.filter(a => a.status === 'published' && a.visibility).length;
  const draftCount = articles.filter(a => a.status === 'draft').length;
  const hiddenCount = articles.filter(a => !a.visibility).length;
  
  const avgSeo = articles.length > 0 
    ? Math.round(articles.reduce((acc, curr) => acc + (curr.analysisResults?.seoScore || 0), 0) / articles.length)
    : 0;

  // Filter & search
  const filteredArticles = articles.filter(art => {
    const matchesSearch = art.originalContent.title.toLowerCase().includes(search.toLowerCase()) || 
                          art.analysisResults.topic.toLowerCase().includes(search.toLowerCase());
    
    let matchesFilter = true;
    if (statusFilter === 'draft') {
      matchesFilter = art.status === 'draft';
    } else if (statusFilter === 'published') {
      matchesFilter = art.status === 'published' && art.visibility;
    } else if (statusFilter === 'hidden') {
      matchesFilter = !art.visibility;
    }
    
    return matchesSearch && matchesFilter;
  });

  const publishedArticles = filteredArticles.filter(art => art.status === 'published' && art.visibility);
  const draftArticles = filteredArticles.filter(art => art.status === 'draft' || !art.visibility);

  const renderCard = (art) => (
    <div 
      key={art.id} 
      className="dashboard-card" 
      style={{ 
        cursor: 'pointer',
        display: 'flex', 
        flexDirection: 'column', 
        height: '400px', 
        padding: '0', 
        overflow: 'hidden',
        transition: 'transform 0.25s, box-shadow 0.25s',
        opacity: art.visibility ? 1 : 0.85
      }}
      onClick={() => {
        if (art.status === 'published' && art.visibility) {
          onViewPublished(art.id);
        } else {
          onEditArticle(art.id);
        }
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-6px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow)';
      }}
    >
      {/* Cover Thumbnail */}
      <div style={{ height: '150px', backgroundColor: 'var(--accent-light)', backgroundImage: `url(${art.originalContent.coverImage || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600'})`, backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' }}>
        {/* Badges */}
        <div style={{ position: 'absolute', top: '12px', left: '12px', display: 'flex', gap: '6px' }}>
          <span style={{ 
            fontSize: '10px', 
            fontWeight: '700', 
            padding: '4px 8px', 
            borderRadius: '12px', 
            backgroundColor: art.status === 'published' ? '#10b981' : 'var(--accent-hover)',
            color: '#fff',
            textTransform: 'uppercase'
          }}>
            {art.status}
          </span>
          
          {!art.visibility && (
            <span style={{ 
              fontSize: '10px', 
              fontWeight: '700', 
              padding: '4px 8px', 
              borderRadius: '12px', 
              backgroundColor: '#ef4444',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <EyeOff size={10} /> HIDDEN
            </span>
          )}
        </div>

        <div style={{ position: 'absolute', bottom: '10px', right: '10px', backgroundColor: 'rgba(255,255,255,0.9)', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-main)', border: '1px solid var(--border)' }}>
          <Clock size={10} /> {art.versions?.length || 0} Saved versions
        </div>
      </div>

      {/* Card Body */}
      <div style={{ padding: '20px', flex: '1', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '0.08em', color: 'var(--accent-hover)', textTransform: 'uppercase' }}>
            {art.analysisResults.topic || 'Digital Strategy'}
          </span>
          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '600' }}>
            SEO: <span style={{ color: 'var(--text-main)', fontWeight: '700' }}>{art.analysisResults.seoScore || 85}%</span>
          </span>
        </div>
        
        <h3 style={{ 
          fontSize: '16.5px', 
          fontWeight: '800', 
          lineHeight: '1.35', 
          color: 'var(--text-main)', 
          marginBottom: '10px',
          display: '-webkit-box',
          WebkitLineClamp: '2',
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          height: '44px'
        }}>
          {art.userCustomizedContent?.title || art.originalContent.title}
        </h3>

        <p style={{ 
          fontSize: '12.5px', 
          color: 'var(--text-muted)', 
          lineHeight: '1.55',
          display: '-webkit-box',
          WebkitLineClamp: '3',
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          marginBottom: '15px',
          height: '58px'
        }}>
          {art.userCustomizedContent?.summary || 'Review and optimize this AI rewritten blog article.'}
        </p>

        <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '14px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '500' }}>
            Updated {new Date(art.updatedAt).toLocaleDateString()}
          </span>
          
          <div style={{ display: 'flex', gap: '6px' }} onClick={(e) => e.stopPropagation()}>
            <button 
              className="btn-secondary" 
              style={{ padding: '6px', borderRadius: '8px' }} 
              title={art.visibility ? "Make Private (Hide)" : "Make Public (Show)"}
              onClick={(e) => toggleVisibility(art.id, art.visibility, e)}
            >
              {art.visibility ? <Eye size={13} /> : <EyeOff size={13} style={{ color: '#ef4444' }} />}
            </button>
            
            <button className="btn-secondary" style={{ padding: '6px', borderRadius: '8px' }} title="Open Layout Builder" onClick={() => onEditArticle(art.id)}>
              <Edit size={13} />
            </button>
            
            {art.status === 'published' && (
              <button className="btn-secondary" style={{ padding: '6px', borderRadius: '8px', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.2)' }} title="View Live Page" onClick={() => onViewPublished(art.id)}>
                <ExternalLink size={13} />
              </button>
            )}
            
            <button className="btn-secondary" style={{ padding: '6px', borderRadius: '8px', color: '#ef4444' }} title="Delete Article" onClick={(e) => handleDelete(art.id, e)}>
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ padding: '30px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', letterSpacing: '-0.02em', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            AetherPublish <span style={{ backgroundColor: 'var(--accent)', color: '#fff', fontSize: '11px', fontWeight: '700', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>AI PRO</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            Fetch, analyze, rewrite, design, and publish blog articles with version control and visibility panels.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-secondary" onClick={onOpenSettings}>
            <SettingsIcon size={18} /> API Configuration
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="dashboard-grid">
        <div className="dashboard-card" style={{ display: 'flex', alignItems: 'center', gap: '16px', borderTop: '4px solid var(--accent)' }}>
          <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--accent-light)', color: 'var(--accent-hover)' }}>
            <Globe size={24} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>TOTAL SCRAPED</div>
            <div className="dashboard-val">{totalScraped}</div>
          </div>
        </div>

        <div className="dashboard-card" style={{ display: 'flex', alignItems: 'center', gap: '16px', borderTop: '4px solid #10b981' }}>
          <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}>
            <BookOpen size={24} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>LIVE PUBLISHED</div>
            <div className="dashboard-val">{publishedCount}</div>
          </div>
        </div>

        <div className="dashboard-card" style={{ display: 'flex', alignItems: 'center', gap: '16px', borderTop: '4px solid var(--accent-hover)' }}>
          <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'rgba(212, 163, 115, 0.15)', color: 'var(--accent-hover)' }}>
            <FileText size={24} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>DRAFTS</div>
            <div className="dashboard-val">{draftCount}</div>
          </div>
        </div>

        <div className="dashboard-card" style={{ display: 'flex', alignItems: 'center', gap: '16px', borderTop: '4px solid #f59e0b' }}>
          <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b' }}>
            <EyeOff size={24} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>ARCHIVED / PRIVATE</div>
            <div className="dashboard-val">{hiddenCount}</div>
          </div>
        </div>
      </div>

      {/* URL Scraping Panel */}
      <div className="dashboard-card" style={{ marginBottom: '32px', borderLeft: '4px solid var(--accent)' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={18} className="text-accent" /> Scrape & Generate AI Drafts
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
          Paste one or more blog links to fetch and automatically rewrite into premium, unique articles.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <textarea
            className="input-field"
            rows="3"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://medium.com/example-post&#10;https://dev.to/another-post"
            style={{ resize: 'vertical' }}
            disabled={loading}
          />
          
          {error && (
            <div style={{ display: 'flex', gap: '8px', padding: '12px', backgroundColor: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', color: '#ef4444', fontSize: '13px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {loading && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="spinner" style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid var(--border)',
                    borderTopColor: 'var(--accent)',
                    borderRadius: '50%',
                    display: 'inline-block',
                    animation: 'spin 1s linear infinite'
                  }} />
                  {progressMsg}
                </span>
              )}
            </div>
            <button className="btn-primary" onClick={handleFetchAndGenerate} disabled={loading}>
              <Plus size={18} /> {loading ? 'Running AI Engine...' : 'Scrape & Rewrite'}
            </button>
          </div>
        </div>
      </div>

      {/* Articles Search & Filter Controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)' }}>Editorial Library</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="input-field"
              style={{ paddingLeft: '36px' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by keyword or topic..."
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid var(--border)', padding: '6px 12px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-card)' }}>
            <Filter size={14} style={{ color: 'var(--text-muted)' }} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ border: 'none', background: 'none', color: 'var(--text-main)', fontSize: '13px', outline: 'none', cursor: 'pointer', fontWeight: '500' }}
            >
              <option value="all">All Articles</option>
              <option value="draft">Drafts</option>
              <option value="published">Live Published</option>
              <option value="hidden">Hidden / Private</option>
            </select>
          </div>
        </div>
      </div>

      {/* Articles List */}
      {filteredArticles.length === 0 ? (
        <div className="dashboard-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '260px', color: 'var(--text-muted)', borderStyle: 'dashed' }}>
          <Globe size={48} style={{ strokeWidth: '1.2', color: 'var(--accent)', marginBottom: '16px' }} />
          <p style={{ fontSize: '15px', fontWeight: '500' }}>No articles match the current filter criteria.</p>
        </div>
      ) : statusFilter === 'all' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}>
          {/* Published Articles Section */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }}></span>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.01em' }}>Live Published Blogs</h3>
              <span style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', fontSize: '12px', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                {publishedArticles.length}
              </span>
            </div>
            {publishedArticles.length === 0 ? (
              <div className="dashboard-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '140px', color: 'var(--text-muted)', borderStyle: 'dashed', backgroundColor: 'transparent' }}>
                <p style={{ fontSize: '13.5px', fontWeight: '500', fontStyle: 'italic' }}>No published articles yet. Finish editing a draft and click "Publish"!</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
                {publishedArticles.map(art => renderCard(art))}
              </div>
            )}
          </div>

          {/* Drafts Section */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--accent-hover)', display: 'inline-block', boxShadow: '0 0 8px var(--accent-hover)' }}></span>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.01em' }}>Drafts & Workspace Ideas</h3>
              <span style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent-hover)', fontSize: '12px', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                {draftArticles.length}
              </span>
            </div>
            {draftArticles.length === 0 ? (
              <div className="dashboard-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '140px', color: 'var(--text-muted)', borderStyle: 'dashed', backgroundColor: 'transparent' }}>
                <p style={{ fontSize: '13.5px', fontWeight: '500', fontStyle: 'italic' }}>No drafts in workspace. Paste a URL above to scrape and rewrite a new article!</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
                {draftArticles.map(art => renderCard(art))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
          {filteredArticles.map(art => renderCard(art))}
        </div>
      )}

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
