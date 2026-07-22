import React, { useState, useEffect } from 'react';
import { ArrowLeft, Printer, Share2, Award, Heart, Edit3, EyeOff } from 'lucide-react';
import { API_URL } from '../config';

export default function Reader({ articleId, onBackToDashboard }) {
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = (window.scrollY / totalHeight) * 100;
        setScrollProgress(progress);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const res = await fetch(`${API_URL}/api/articles/${articleId}`);
        if (res.ok) {
          const data = await res.json();
          setArticle(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (articleId) {
      fetchArticle();
    }
  }, [articleId]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: 'var(--bg-app)' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <p style={{ marginTop: '16px', color: 'var(--text-muted)', fontWeight: '500' }}>Loading article content...</p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (article && !article.visibility) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', padding: '24px', textAlign: 'center', backgroundColor: 'var(--bg-app)' }}>
        <div style={{ padding: '16px', borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', marginBottom: '20px' }}>
          <EyeOff size={40} />
        </div>
        <h2 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '8px' }}>Private Article</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '440px', marginBottom: '24px', fontSize: '14px', lineHeight: '1.5' }}>
          This article's visibility has been set to **Private** by the administrator. Visitors cannot access this page.
        </p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-secondary" onClick={onBackToDashboard}>Back to Dashboard</button>
          <button className="btn-primary" onClick={() => window.location.hash = `#/editor/${articleId}`}>
            <Edit3 size={15} /> Edit in Workspace
          </button>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', padding: '20px', textAlign: 'center', backgroundColor: 'var(--bg-app)' }}>
        <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '10px' }}>Article Not Found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>The page you are looking for does not exist or has been removed.</p>
        <button className="btn-primary" onClick={onBackToDashboard}>Back to Dashboard</button>
      </div>
    );
  }

  const { theme, layout, userCustomizedContent, analysisResults } = article;
  const { title, summary, sections } = userCustomizedContent || {};

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: 'var(--article-bg)', 
      color: 'var(--article-text)',
      transition: 'all 0.3s ease'
    }} className={`theme-${theme.bgClass.replace('theme-', '')} font-${theme.fontClass.replace('font-', '')}`}>
      
      {/* Reading Progress Bar */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: `${scrollProgress}%`,
        height: '4px',
        backgroundColor: 'var(--accent)',
        zIndex: 10001,
        transition: 'width 0.1s ease-out'
      }} />

      {/* Premium Public Blog Header */}
      <header className="no-print" style={{ 
        position: 'sticky', 
        top: 0, 
        zIndex: 1000, 
        borderBottom: '1px solid var(--article-border)',
        padding: '16px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: theme.bgClass === 'theme-dark' || theme.bgClass === 'theme-cyberpunk' ? 'rgba(27,11,17,0.9)' : 'rgba(255,255,255,0.9)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
      }}>
        {/* Brand/Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ 
            background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))', 
            color: '#fff', 
            width: '32px', 
            height: '32px', 
            borderRadius: '8px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            fontWeight: '800',
            fontSize: '16px',
            boxShadow: '0 4px 10px var(--accent-light)'
          }}>
            A
          </div>
          <span style={{ 
            fontFamily: 'var(--font-display)', 
            fontWeight: '800', 
            fontSize: '20px', 
            letterSpacing: '-0.02em', 
            color: 'var(--article-heading)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            AetherBlog
            <span style={{ 
              fontSize: '9px', 
              fontWeight: '700', 
              letterSpacing: '0.05em', 
              backgroundColor: 'var(--accent-light)', 
              color: 'var(--accent-hover)', 
              padding: '1px 5px', 
              borderRadius: '4px',
              textTransform: 'uppercase'
            }}>
              Published
            </span>
          </span>
        </div>

        {/* Minimal Public Navigation (mimics real Google blog) */}
        <nav style={{ display: 'flex', gap: '24px', fontSize: '14px', fontWeight: '500' }} className="nav-links">
          <span style={{ color: 'var(--accent-hover)', cursor: 'pointer', fontWeight: '600' }}>Stories</span>
          <span style={{ color: 'var(--article-meta)', cursor: 'pointer' }}>Technology</span>
          <span style={{ color: 'var(--article-meta)', cursor: 'pointer' }}>Design</span>
          <span style={{ color: 'var(--article-meta)', cursor: 'pointer' }}>Company</span>
        </nav>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button 
            className="btn-secondary" 
            style={{ 
              padding: '6px 12px', 
              fontSize: '13px', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              border: '1px solid var(--article-border)',
              backgroundColor: 'transparent',
              color: 'var(--article-text)',
              cursor: 'pointer'
            }} 
            onClick={() => window.print()}
          >
            <Printer size={14} /> Print
          </button>
          <button 
            className="btn-secondary" 
            style={{ 
              padding: '6px 12px', 
              fontSize: '13px', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              border: '1px solid var(--article-border)',
              backgroundColor: 'transparent',
              color: 'var(--article-text)',
              cursor: 'pointer'
            }} 
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              alert('Link copied to clipboard!');
            }}
          >
            <Share2 size={14} /> Share
          </button>
        </div>
      </header>

      {/* Main Public Read Canvas */}
      <div style={{ padding: '40px 20px', maxWidth: '100%' }}>
        <article className={`article-canvas w-${theme.margins} m-${theme.padding}`} style={{ border: 'none', boxShadow: 'none', backgroundColor: 'transparent' }}>
          
          {layout.showHeader && (
            <header style={{ 
              paddingBottom: '20px', 
              marginBottom: '32px', 
              borderBottom: '1px solid var(--article-border)', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              fontSize: '13px', 
              color: 'var(--article-meta)' 
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: 'var(--accent-hover)' }}>
                <Award size={16} />
                <span>Verified AI Writer</span>
              </div>
              <div>Published: {new Date(article.createdAt).toLocaleDateString()}</div>
            </header>
          )}

          {/* Article Info */}
          <div style={{ marginBottom: '2.5rem' }}>
            <span style={{ 
              fontSize: '12px', 
              fontWeight: '700', 
              letterSpacing: '0.08em', 
              color: 'var(--accent-hover)', 
              textTransform: 'uppercase',
              display: 'inline-block',
              marginBottom: '12px'
            }}>
              {analysisResults?.topic || 'Digital Strategy'}
            </span>

            <h1 style={{ 
              fontSize: '2.8rem', 
              fontWeight: '800', 
              color: 'var(--article-heading)', 
              marginBottom: '18px', 
              lineHeight: '1.25',
              letterSpacing: '-0.02em'
            }}>
              {title}
            </h1>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', fontSize: '14px', color: 'var(--article-meta)', marginBottom: '24px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--accent-hover)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: '700' }}>
                {article.originalContent.author ? article.originalContent.author.charAt(0).toUpperCase() : 'A'}
              </div>
              <div>
                <span style={{ fontWeight: '700', color: 'var(--article-heading)', display: 'block' }}>{article.originalContent.author}</span>
                <span style={{ fontSize: '12px' }}>{article.originalContent.publishDate}</span>
              </div>
            </div>

            {summary && (
              <p style={{ 
                fontSize: '1.15rem', 
                lineHeight: '1.6', 
                fontStyle: 'italic', 
                color: 'var(--article-meta)', 
                borderLeft: '4px solid var(--accent)', 
                paddingLeft: '16px', 
                marginBottom: '32px' 
              }}>
                {summary}
              </p>
            )}

            {article.originalContent.coverImage && (
              <div style={{ borderRadius: '12px', overflow: 'hidden', marginBottom: '2.5rem', boxShadow: 'var(--shadow-lg)' }}>
                <img 
                  src={article.originalContent.coverImage} 
                  alt="Cover" 
                  style={{ width: '100%', maxHeight: '420px', objectFit: 'cover', display: 'block' }} 
                />
              </div>
            )}
          </div>

          {/* Article Body inside dynamic Column layout */}
          <div className={`article-body columns-${layout.columnCount || 1}`}>
            {sections && sections.map((sec) => {
              // Custom text formatting
              const styles = sec.styles || {};
              const alignVal = styles.align || 'left';
              const fontSizePreset = styles.fontSize || 'normal';
              const textColorPreset = styles.color || 'default';

              const getTextStyles = (isHeading = false) => {
                const alignStyle = { textAlign: alignVal };
                
                let sizeStyle = {};
                if (isHeading) {
                  sizeStyle = {
                    fontSize: fontSizePreset === 'small' ? '1.2rem' : fontSizePreset === 'large' ? '2.1rem' : fontSizePreset === 'xlarge' ? '2.6rem' : '1.8rem'
                  };
                } else {
                  sizeStyle = {
                    fontSize: fontSizePreset === 'small' ? '0.9rem' : fontSizePreset === 'large' ? '1.25rem' : fontSizePreset === 'xlarge' ? '1.45rem' : '1.1rem'
                  };
                }

                let colorStyle = {};
                if (textColorPreset === 'rose') colorStyle = { color: 'var(--accent)' };
                else if (textColorPreset === 'caramel') colorStyle = { color: 'var(--accent-hover)' };
                else if (textColorPreset === 'muted') colorStyle = { color: 'var(--article-meta)' };
                else colorStyle = { color: isHeading ? 'var(--article-heading)' : 'var(--article-text)' };

                return { ...alignStyle, ...sizeStyle, ...colorStyle };
              };

              switch (sec.type) {
                case 'heading':
                  const HeadingTag = `h${sec.level || 2}`;
                  return (
                    <HeadingTag 
                      key={sec.id} 
                      style={{ 
                        marginTop: '2.5rem', 
                        marginBottom: '1.25rem', 
                        fontWeight: '800',
                        lineHeight: '1.3',
                        ...getTextStyles(true)
                      }}
                    >
                      {sec.content}
                    </HeadingTag>
                  );

                case 'paragraph':
                  return (
                    <p 
                      key={sec.id} 
                      style={{ 
                        lineHeight: '1.75', 
                        marginBottom: '1.5rem',
                        ...getTextStyles(false)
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
                        padding: '20px 24px', 
                        margin: '32px 0', 
                        backgroundColor: 'var(--article-quote-bg)', 
                        borderLeft: '5px solid var(--accent)', 
                        borderRadius: '8px',
                        fontStyle: 'italic',
                        fontSize: '1.15rem',
                        lineHeight: '1.6',
                        breakInside: 'avoid'
                      }}
                    >
                      {sec.content}
                    </blockquote>
                  );

                case 'list':
                  const ListTag = sec.listType === 'ordered' ? 'ol' : 'ul';
                  return (
                    <ListTag key={sec.id} style={{ paddingLeft: '28px', marginBottom: '1.5rem', lineHeight: '1.75', fontSize: '1.1rem', breakInside: 'avoid' }}>
                      {sec.items && sec.items.map((item, idx) => (
                        <li key={idx} style={{ marginBottom: '8px' }}>{item}</li>
                      ))}
                    </ListTag>
                  );

                case 'image':
                  const media = sec.media || {};
                  const alignValImage = media.position || 'center';
                  const sizeClass = `img-size-${media.size ? media.size.replace('%', '') : '100'}`;
                  const rotateClass = `rotate-${media.rotation || 0}`;
                  
                  const borderStyleVal = media.borderWidth && media.borderWidth !== '0px'
                    ? `${media.borderWidth} solid ${media.borderColor || 'var(--border)'}`
                    : 'none';

                  const shadowStyleVal = media.boxShadow === 'soft'
                    ? '0 10px 15px -3px rgba(0, 0, 0, 0.05)'
                    : media.boxShadow === 'heavy'
                      ? '0 20px 25px -5px rgba(0, 0, 0, 0.15)'
                      : 'none';

                  return (
                    <div 
                      key={sec.id} 
                      className={`section-block block-float-${alignValImage}`}
                      style={{ clear: alignValImage === 'center' || alignValImage === 'banner' ? 'both' : 'none' }}
                    >
                      <div 
                        className={`img-container ${sizeClass}`}
                        style={{ margin: '0 auto' }}
                      >
                        <img 
                          src={media.url || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600'} 
                          alt={sec.content} 
                          className={rotateClass}
                          style={{ 
                            width: '100%', 
                            height: 'auto', 
                            display: 'block', 
                            border: borderStyleVal,
                            boxShadow: shadowStyleVal,
                            borderRadius: media.borderRadius || '8px',
                            transform: `rotate(${media.rotation || 0}deg) scale(${media.crop?.zoom || 1})`,
                            transformOrigin: 'center center',
                            transition: 'all 0.3s ease'
                          }} 
                        />
                        {sec.content && (
                          <div style={{ fontSize: '12.5px', color: 'var(--article-meta)', textAlign: 'center', marginTop: '8px', fontStyle: 'italic' }}>
                            {sec.content}
                          </div>
                        )}
                      </div>
                    </div>
                  );

                default:
                  return null;
              }
            })}
          </div>

          {/* Reader engagement */}
          <div className="no-print" style={{ 
            marginTop: '60px', 
            padding: '30px 0', 
            borderTop: '1px solid var(--article-border)', 
            display: 'flex', 
            justifyContent: 'space-between',
            alignItems: 'center',
            clear: 'both'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button 
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  cursor: 'pointer', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  color: liked ? '#ef4444' : 'var(--article-meta)',
                  fontSize: '14px',
                  fontWeight: '700',
                  transition: 'color 0.2s'
                }}
                onClick={() => setLiked(!liked)}
              >
                <Heart size={20} fill={liked ? '#ef4444' : 'none'} /> {liked ? 'Liked!' : 'Like Article'}
              </button>
            </div>
            
            <div style={{ fontSize: '13px', color: 'var(--article-meta)' }}>
              Source: <a href={article.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-hover)', textDecoration: 'none', fontWeight: '500' }}>Original Post</a>
            </div>
          </div>

          {layout.showFooter && (
            <footer style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--article-border)', textAlign: 'center', fontSize: '13px', color: 'var(--article-meta)', clear: 'both' }}>
              <p>© {new Date().getFullYear()} Published via AetherPublish.</p>
            </footer>
          )}
        </article>
      </div>

      {/* Floating Action Button for admin to edit article */}
      <div className="no-print">
        <button 
          onClick={() => window.location.hash = `#/editor/${articleId}`}
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '80px',
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent)',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(232, 165, 152, 0.4)',
            zIndex: 9999,
            transition: 'all 0.2s'
          }}
          title="Edit Article Layout"
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.1)';
            e.currentTarget.style.backgroundColor = 'var(--accent-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.backgroundColor = 'var(--accent)';
          }}
        >
          <Edit3 size={18} />
        </button>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; color: black !important; }
          .article-canvas { max-width: 100% !important; border: none !important; padding: 0 !important; box-shadow: none !important; }
        }
        @media (max-width: 768px) {
          .nav-links { display: none !important; }
        }
      `}</style>
    </div>
  );
}
