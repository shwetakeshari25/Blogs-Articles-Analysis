import React, { useState } from 'react';
import { Monitor, Tablet, Smartphone, X } from 'lucide-react';

export default function Preview({ article, onClose }) {
  const [device, setDevice] = useState('desktop'); // desktop | tablet | mobile

  if (!article) return null;

  const { theme, layout, userCustomizedContent } = article;
  const { title, summary, sections } = userCustomizedContent || {};

  // Device width settings
  const getDeviceWidth = () => {
    switch (device) {
      case 'mobile': return '375px';
      case 'tablet': return '768px';
      default: return '100%';
    }
  };

  return (
    <div className="modal-overlay" style={{ padding: '20px' }}>
      <div className="modal-content" style={{ width: '100%', height: '95vh', display: 'flex', flexDirection: 'column' }}>
        {/* Preview Control Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '700' }}>Article Preview</h2>
            <div style={{ display: 'flex', backgroundColor: 'var(--bg-app)', padding: '2px', borderRadius: 'var(--radius-sm)' }}>
              <button 
                className={`btn-secondary ${device === 'desktop' ? 'active' : ''}`}
                style={{ padding: '6px 12px', border: 'none', background: device === 'desktop' ? 'var(--accent)' : 'none', color: device === 'desktop' ? '#fff' : 'var(--text-main)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                onClick={() => setDevice('desktop')}
              >
                <Monitor size={14} /> Desktop
              </button>
              <button 
                className={`btn-secondary ${device === 'tablet' ? 'active' : ''}`}
                style={{ padding: '6px 12px', border: 'none', background: device === 'tablet' ? 'var(--accent)' : 'none', color: device === 'tablet' ? '#fff' : 'var(--text-main)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                onClick={() => setDevice('tablet')}
              >
                <Tablet size={14} /> Tablet
              </button>
              <button 
                className={`btn-secondary ${device === 'mobile' ? 'active' : ''}`}
                style={{ padding: '6px 12px', border: 'none', background: device === 'mobile' ? 'var(--accent)' : 'none', color: device === 'mobile' ? '#fff' : 'var(--text-main)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                onClick={() => setDevice('mobile')}
              >
                <Smartphone size={14} /> Mobile
              </button>
            </div>
          </div>
          <button className="btn-secondary" style={{ padding: '6px 10px' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Scaled Device Container */}
        <div className="modal-body" style={{ display: 'flex', justifyContent: 'center', backgroundColor: '#e2e8f0', padding: '20px', overflowY: 'auto' }}>
          <div style={{
            width: getDeviceWidth(),
            maxWidth: '100%',
            backgroundColor: 'var(--article-bg)',
            transition: 'width 0.3s ease',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            borderRadius: device === 'desktop' ? '0' : '16px',
            border: device === 'desktop' ? 'none' : '8px solid #1e293b',
            overflow: 'hidden'
          }}>
            {/* Inner scroll container inside device */}
            <div style={{ height: '100%', overflowY: 'auto', maxHeight: '75vh', padding: '20px' }}>
              <article className={`theme-${theme.bgClass.replace('theme-', '')} font-${theme.fontClass.replace('font-', '')} article-canvas w-${theme.margins} m-${theme.padding}`} style={{ width: '100%', border: 'none', boxShadow: 'none' }}>
                
                {/* Custom Page Header */}
                {layout.showHeader && (
                  <header style={{ paddingBottom: '20px', marginBottom: '24px', borderBottom: '1px solid var(--article-border)', display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--article-meta)' }}>
                    <div>AetherPublish Reader</div>
                    <div>{new Date(article.createdAt).toLocaleDateString()}</div>
                  </header>
                )}

                {/* Article Header */}
                <div style={{ marginBottom: '2rem' }}>
                  <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--article-heading)', marginBottom: '16px', lineHeight: '1.2' }}>
                    {title}
                  </h1>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '14px', color: 'var(--article-meta)', marginBottom: '16px' }}>
                    <span>By {article.originalContent.author}</span>
                    <span>•</span>
                    <span>{article.originalContent.publishDate}</span>
                  </div>
                  {summary && (
                    <p style={{ fontSize: '1.1rem', fontStyle: 'italic', color: 'var(--article-meta)', borderLeft: '3px solid var(--accent)', paddingLeft: '12px', marginBottom: '24px' }}>
                      {summary}
                    </p>
                  )}
                  {article.originalContent.coverImage && (
                    <img 
                      src={article.originalContent.coverImage} 
                      alt="Cover" 
                      style={{ width: '100%', height: '320px', objectFit: 'cover', borderRadius: '8px' }} 
                    />
                  )}
                </div>

                {/* Article Content Blocks */}
                <div className="article-body">
                  {sections && sections.map((sec) => {
                    switch (sec.type) {
                      case 'heading':
                        const Tag = `h${sec.level || 2}`;
                        return (
                          <Tag 
                            key={sec.id} 
                            style={{ 
                              color: 'var(--article-heading)', 
                              marginTop: '2rem', 
                              marginBottom: '1rem', 
                              fontWeight: '700',
                              lineHeight: '1.3'
                            }}
                          >
                            {sec.content}
                          </Tag>
                        );

                      case 'paragraph':
                        return (
                          <p 
                            key={sec.id} 
                            style={{ 
                              fontSize: '1.05rem', 
                              lineHeight: '1.7', 
                              marginBottom: '1.25rem',
                              textAlign: 'justify' 
                            }}
                          >
                            {sec.content}
                          </p>
                        );

                      case 'quote':
                        return (
                          <blockquote 
                            key={sec.id} 
                            style={{ 
                              padding: '16px 20px', 
                              margin: '24px 0', 
                              backgroundColor: 'var(--article-quote-bg)', 
                              borderLeft: '4px solid var(--accent)', 
                              borderRadius: '4px',
                              fontStyle: 'italic',
                              fontSize: '1.1rem' 
                            }}
                          >
                            {sec.content}
                          </blockquote>
                        );

                      case 'list':
                        const ListTag = sec.listType === 'ordered' ? 'ol' : 'ul';
                        return (
                          <ListTag key={sec.id} style={{ paddingLeft: '24px', marginBottom: '1.25rem', lineHeight: '1.7' }}>
                            {sec.items && sec.items.map((item, idx) => (
                              <li key={idx} style={{ marginBottom: '6px' }}>{item}</li>
                            ))}
                          </ListTag>
                        );

                      case 'image':
                        const media = sec.media || {};
                        const alignClass = `img-align-${media.position || 'center'}`;
                        const sizeClass = `img-size-${media.size ? media.size.replace('%', '') : '100'}`;
                        const rotateClass = `rotate-${media.rotation || 0}`;
                        
                        return (
                          <div 
                            key={sec.id} 
                            className={`img-container ${alignClass} ${sizeClass}`}
                            style={{ margin: '1.5rem auto' }}
                          >
                            <img 
                              src={media.url || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600'} 
                              alt={sec.content} 
                              className={rotateClass}
                              style={{ 
                                width: '100%', 
                                height: 'auto', 
                                display: 'block', 
                                borderRadius: '6px',
                                transform: `rotate(${media.rotation || 0}deg) scale(${media.crop?.zoom || 1})`,
                                transformOrigin: 'center center',
                                transition: 'all 0.3s ease'
                              }} 
                            />
                            {sec.content && (
                              <div style={{ fontSize: '12px', color: 'var(--article-meta)', textAlign: 'center', marginTop: '6px' }}>
                                {sec.content}
                              </div>
                            )}
                          </div>
                        );

                      default:
                        return null;
                    }
                  })}
                </div>

                {/* Custom Page Footer */}
                {layout.showFooter && (
                  <footer style={{ marginTop: '48px', paddingTop: '20px', borderTop: '1px solid var(--article-border)', textAlign: 'center', fontSize: '13px', color: 'var(--article-meta)' }}>
                    <p>© {new Date().getFullYear()} Published via AetherPublish AI. All rights reserved.</p>
                  </footer>
                )}
              </article>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
