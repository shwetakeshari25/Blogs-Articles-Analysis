const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const axios = require('axios');
const cheerio = require('cheerio');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { GoogleGenAI } = require('@google/generative-ai');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const DB_FILE = path.join(__dirname, 'database.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Ensure uploads folder exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR);
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Configure Multer for local uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${uuidv4().substring(0, 8)}${path.extname(file.originalname)}`);
  }
});
const upload = multer({ storage });

// Helper to read database
const readDB = () => {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify([]));
    }
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (err) {
    console.error('Error reading DB:', err);
    return [];
  }
};

// Helper to write database
const writeDB = (data) => {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error writing DB:', err);
  }
};

// --- URL Scraper Core ---
async function scrapeArticle(url) {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      timeout: 10000
    });

    const $ = cheerio.load(response.data);
    
    // Find Title
    let title = $('h1').first().text().trim() || 
                $('meta[property="og:title"]').attr('content') || 
                $('title').text().trim();
    
    // Clean up title
    title = title.replace(/\s+/g, ' ');

    // Find Author & Date Metadata
    const author = $('meta[name="author"]').attr('content') || 
                   $('a[class*="author"]').first().text().trim() || 
                   $('[class*="author"]').first().text().trim() || 
                   'Unknown Author';

    const publishDate = $('meta[property="article:published_time"]').attr('content') || 
                        $('meta[name="publish-date"]').attr('content') || 
                        $('time').first().attr('datetime') || 
                        new Date().toLocaleDateString();

    const tags = [];
    $('meta[property="article:tag"]').each((i, el) => {
      tags.push($(el).attr('content'));
    });
    if (tags.length === 0) {
      $('a[href*="/tag/"], a[href*="/topic/"]').each((i, el) => {
        const txt = $(el).text().trim();
        if (txt && tags.length < 5 && !tags.includes(txt)) tags.push(txt);
      });
    }

    // Find article body
    let container = $('article');
    if (container.length === 0) {
      container = $('.post-content, .entry-content, .article-content, main, .main-content');
    }
    if (container.length === 0) {
      container = $('body');
    }

    const sections = [];
    const images = [];

    // Cover image
    const coverImage = $('meta[property="og:image"]').attr('content') || 
                       $('meta[name="twitter:image"]').attr('content');
    if (coverImage) {
      images.push(makeAbsoluteUrl(coverImage, url));
    }

    container.find('h1, h2, h3, h4, p, img, blockquote, ul, ol').each((i, el) => {
      const tagName = el.name;
      const $el = $(el);

      if ($el.closest('footer, header, nav, aside, .sidebar, .comments').length > 0) {
        return;
      }

      if (tagName === 'img') {
        const src = $el.attr('src') || $el.attr('data-src') || $el.attr('data-lazy-src');
        if (src && !src.startsWith('data:image')) {
          const absUrl = makeAbsoluteUrl(src, url);
          if (!images.includes(absUrl)) {
            images.push(absUrl);
          }
          sections.push({
            id: uuidv4(),
            type: 'image',
            content: $el.attr('alt') || '',
            media: {
              url: absUrl,
              position: 'center',
              size: '100%',
              rotation: 0,
              borderWidth: '0px',
              borderColor: '#e5e7eb',
              boxShadow: 'none',
              borderRadius: '8px',
              crop: { zoom: 1, x: 0, y: 0 }
            }
          });
        }
      } else if (['h1', 'h2', 'h3', 'h4'].includes(tagName)) {
        const text = $el.text().trim();
        if (text && text.length > 3) {
          sections.push({
            id: uuidv4(),
            type: 'heading',
            level: parseInt(tagName.substring(1)),
            content: text
          });
        }
      } else if (tagName === 'blockquote') {
        const text = $el.text().trim();
        if (text) {
          sections.push({
            id: uuidv4(),
            type: 'quote',
            content: text
          });
        }
      } else if (tagName === 'p') {
        const text = $el.text().trim().replace(/\s+/g, ' ');
        if (text && text.length > 10) {
          if (text.toLowerCase().includes('cookie') && text.toLowerCase().includes('agree')) return;
          if (text.toLowerCase().includes('newsletter') && text.toLowerCase().includes('subscribe')) return;

          sections.push({
            id: uuidv4(),
            type: 'paragraph',
            content: text
          });
        }
      } else if (tagName === 'ul' || tagName === 'ol') {
        const items = [];
        $el.find('li').each((j, li) => {
          const itemText = $(li).text().trim();
          if (itemText) items.push(itemText);
        });
        if (items.length > 0) {
          sections.push({
            id: uuidv4(),
            type: 'list',
            listType: tagName === 'ul' ? 'unordered' : 'ordered',
            items: items
          });
        }
      }
    });

    let finalCover = coverImage ? makeAbsoluteUrl(coverImage, url) : null;
    if (!finalCover && images.length > 0) {
      finalCover = images[0];
    }

    return {
      title: title || 'Scraped Article',
      author,
      publishDate,
      tags: tags.slice(0, 5),
      coverImage: finalCover,
      sections: sections.filter(s => s.type !== 'image' || s.media.url),
      images: images.slice(0, 15)
    };
  } catch (err) {
    console.error('Error scraping:', err.message);
    throw new Error('Failed to fetch the article URL. Please verify the URL and try again.');
  }
}

function makeAbsoluteUrl(relativeUrl, baseUrl) {
  try {
    return new URL(relativeUrl, baseUrl).href;
  } catch (e) {
    return relativeUrl;
  }
}

// --- Deterministic AI Simulation Engine ---
function simulateAIGeneration(scraped) {
  const tones = ['Informative', 'Professional', 'Engaging', 'Thoughtful', 'SEO-Optimized'];
  const tone = tones[Math.floor(Math.random() * tones.length)];
  
  // Extract keywords
  const allWords = scraped.sections
    .filter(s => s.type === 'paragraph' || s.type === 'heading')
    .map(s => s.content)
    .join(' ')
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/);
  
  const stopwords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'for', 'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'can', 'will', 'just', 'don', 'should', 'now', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'it', 'its', 'they', 'them', 'their']);
  
  const freqMap = {};
  allWords.forEach(w => {
    if (w.length > 4 && !stopwords.has(w)) {
      freqMap[w] = (freqMap[w] || 0) + 1;
    }
  });

  const keywords = Object.keys(freqMap)
    .sort((a, b) => freqMap[b] - freqMap[a])
    .slice(0, 6);

  const rewrittenSections = scraped.sections.map((sec, idx) => {
    if (sec.type === 'heading') {
      let rewrittenText = sec.content;
      if (sec.level === 1 || sec.level === 2) {
        rewrittenText = `Unlocking the Future: ${sec.content}`;
      } else {
        rewrittenText = `Insights on: ${sec.content}`;
      }
      return {
        ...sec,
        id: uuidv4(),
        content: rewrittenText
      };
    } else if (sec.type === 'paragraph') {
      const sentences = sec.content.split('. ');
      const rewrittenSentences = sentences.map(s => {
        if (!s) return '';
        if (s.startsWith('However')) {
          return `Looking at it from another perspective, ${s.substring(8).toLowerCase()}`;
        }
        if (s.startsWith('This')) {
          return `Essentially, this development ${s.substring(4).toLowerCase()}`;
        }
        return `It is worth noting that ${s.toLowerCase().replace(/^[a-z]/, c => c.toUpperCase())}`;
      });

      return {
        ...sec,
        id: uuidv4(),
        content: rewrittenSentences.filter(Boolean).join('. ') + '.'
      };
    } else if (sec.type === 'quote') {
      return {
        ...sec,
        id: uuidv4(),
        content: `"${sec.content.replace(/^["']|["']$/g, '')}" - Key Perspective`
      };
    } else if (sec.type === 'list') {
      return {
        ...sec,
        id: uuidv4(),
        items: sec.items.map(item => `Optimized: ${item}`)
      };
    } else if (sec.type === 'image') {
      return {
        ...sec,
        id: uuidv4(),
        media: {
          ...sec.media,
          borderWidth: '0px',
          borderColor: '#e5e7eb',
          boxShadow: 'none',
          borderRadius: '8px'
        }
      };
    }
    return {
      ...sec,
      id: uuidv4()
    };
  });

  return {
    analysis: {
      topic: scraped.tags[0] || 'Digital Innovation',
      keywords: keywords.length > 0 ? keywords : ['Innovation', 'Technology', 'SEO', 'Marketing'],
      style: 'Modern Academic & Editorial',
      tone: tone,
      readability: 'Grade 9 (Clear and Concise)',
      seoScore: Math.floor(Math.random() * 15) + 80
    },
    rewrittenArticle: {
      title: `The Ultimate Guide: Reimagining "${scraped.title}"`,
      summary: `A freshly generated and highly engaging rewrite exploring the core principles of ${scraped.title}, restructured for readability and SEO performance.`,
      sections: rewrittenSections
    }
  };
}

// --- Gemini AI Core ---
async function generateGeminiAI(scraped, userApiKey = null) {
  const apiKey = userApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log('No Gemini API Key. Fallback to simulator.');
    return simulateAIGeneration(scraped);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `You are a professional SEO content strategist, copywriter, and article designer.
Your task is to analyze and completely rewrite an article structure.
Here is the input article in JSON format:
${JSON.stringify({ title: scraped.title, sections: scraped.sections }, null, 2)}

You must do two things:
1. Conduct an SEO, readability, style, and tone analysis.
2. Generate a completely fresh, engaging, and unique rewritten version of the article. Preserve the heading structures, paragraph order, list structures, blockquotes, and image placements, but rewrite ALL text to be high-quality, readable, and plagiarism-free. Ensure titles are rewritten to be SEO-friendly and highly engaging. Maintain the original image media properties exactly, but return them in the correct sequential sections.

You MUST respond ONLY with a valid JSON object matching this schema (do not wrap in markdown \`\`\`json blocks):
{
  "analysis": {
    "topic": "Main topic classification",
    "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
    "style": "Description of writing style",
    "tone": "Description of tone",
    "readability": "Readability level",
    "seoScore": 85
  },
  "rewrittenArticle": {
    "title": "New engaging title",
    "summary": "Short 2-3 sentence overview summary",
    "sections": [
      {
        "id": "generate new unique id string",
        "type": "heading",
        "level": 2,
        "content": "Rewritten heading content"
      },
      {
        "id": "generate new unique id string",
        "type": "paragraph",
        "content": "Rewritten paragraph text"
      },
      {
        "id": "generate new unique id string",
        "type": "quote",
        "content": "Rewritten quote text"
      },
      {
        "id": "generate new unique id string",
        "type": "list",
        "listType": "unordered",
        "items": ["Rewritten list item 1", "Rewritten list item 2"]
      },
      {
        "id": "generate new unique id string",
        "type": "image",
        "content": "Alt description for the image",
        "media": {
          "url": "Must copy the original URL from the matching input section image. Do not change the URL.",
          "position": "center",
          "size": "100%",
          "rotation": 0,
          "borderWidth": "0px",
          "borderColor": "#e5e7eb",
          "boxShadow": "none",
          "borderRadius": "8px",
          "crop": { "zoom": 1, "x": 0, "y": 0 }
        }
      }
    ]
  }
}

Make sure every section in the original article is matched and rewritten. Maintain the same relative sequence of elements. Ensure the output is strictly valid parseable JSON.`;

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json'
      }
    });

    const responseText = result.response.text();
    return JSON.parse(responseText);
  } catch (err) {
    console.error('Gemini API call failed, falling back to simulator:', err.message);
    return simulateAIGeneration(scraped);
  }
}

// --- API Endpoints ---

// Scrape article URL
app.post('/api/articles/fetch', async (req, res) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }
  try {
    const scraped = await scrapeArticle(url);
    res.json(scraped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Analyze & Generate Article
app.post('/api/articles/analyze-generate', async (req, res) => {
  const { originalContent, url, apiKey } = req.body;
  if (!originalContent || !url) {
    return res.status(400).json({ error: 'Original content and URL are required' });
  }

  try {
    const aiResult = await generateGeminiAI(originalContent, apiKey);
    
    // Save to local database
    const db = readDB();
    const newArticle = {
      id: uuidv4(),
      url,
      originalContent: {
        title: originalContent.title,
        author: originalContent.author,
        publishDate: originalContent.publishDate,
        tags: originalContent.tags,
        coverImage: originalContent.coverImage,
        sections: originalContent.sections
      },
      aiGeneratedContent: aiResult.rewrittenArticle,
      analysisResults: aiResult.analysis,
      userCustomizedContent: aiResult.rewrittenArticle,
      status: 'draft',
      visibility: true, // visible to public by default
      theme: {
        bgClass: 'theme-light',
        textColor: '#4A3E3D',
        fontClass: 'font-sans',
        margins: 'normal',
        padding: 'normal'
      },
      layout: {
        template: 'modern',
        columnCount: 1,
        showHeader: true,
        showFooter: true
      },
      versions: [], // version snapshot history
      editHistory: [{ timestamp: new Date().toISOString(), action: 'AI Generated Draft' }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.push(newArticle);
    writeDB(db);

    res.json(newArticle);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate AI article. ' + err.message });
  }
});

// List all articles
app.get('/api/articles', (req, res) => {
  const db = readDB();
  res.json(db);
});

// Get specific article
app.get('/api/articles/:id', (req, res) => {
  const db = readDB();
  const article = db.find(a => a.id === req.params.id);
  if (!article) {
    return res.status(404).json({ error: 'Article not found' });
  }
  res.json(article);
});

// Update article (save draft / edit published / handle version snapshotting)
app.put('/api/articles/:id', (req, res) => {
  const db = readDB();
  const index = db.findIndex(a => a.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Article not found' });
  }

  const currentArticle = db[index];
  const { userCustomizedContent, theme, layout, visibility, createSnapshot, snapshotLabel } = req.body;

  // Build version list
  let updatedVersions = [...(currentArticle.versions || [])];
  
  if (createSnapshot) {
    // Save current content to snapshot list before applying modifications
    const newSnapshot = {
      versionId: uuidv4().substring(0, 8),
      timestamp: new Date().toISOString(),
      label: snapshotLabel || `Backup version - ${new Date().toLocaleTimeString()}`,
      userCustomizedContent: currentArticle.userCustomizedContent,
      theme: currentArticle.theme,
      layout: currentArticle.layout
    };
    updatedVersions.unshift(newSnapshot);
    
    // Keep max 15 snapshots to prevent file overflow
    if (updatedVersions.length > 15) {
      updatedVersions = updatedVersions.slice(0, 15);
    }
  }

  // Build log
  const newLog = {
    timestamp: new Date().toISOString(),
    action: createSnapshot ? `Snapshot Created: ${snapshotLabel || 'Backup'}` : 'Article Edited'
  };
  const updatedLogs = [...(currentArticle.editHistory || []), newLog];

  const updatedArticle = {
    ...currentArticle,
    userCustomizedContent: userCustomizedContent || currentArticle.userCustomizedContent,
    theme: theme || currentArticle.theme,
    layout: layout || currentArticle.layout,
    visibility: visibility !== undefined ? visibility : currentArticle.visibility,
    versions: updatedVersions,
    editHistory: updatedLogs,
    updatedAt: new Date().toISOString()
  };

  db[index] = updatedArticle;
  writeDB(db);

  res.json(updatedArticle);
});

// Publish / Republish article (maintains same URL, logs operation)
app.post('/api/articles/:id/publish', (req, res) => {
  const db = readDB();
  const index = db.findIndex(a => a.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Article not found' });
  }

  const article = db[index];
  const isRepublished = article.status === 'published';
  
  article.status = 'published';
  article.updatedAt = new Date().toISOString();
  
  const logMsg = isRepublished ? 'Article Re-Published' : 'Article Published';
  article.editHistory = [...(article.editHistory || []), { timestamp: new Date().toISOString(), action: logMsg }];

  db[index] = article;
  writeDB(db);

  res.json({ success: true, article });
});

// Delete article
app.delete('/api/articles/:id', (req, res) => {
  let db = readDB();
  const initialLen = db.length;
  db = db.filter(a => a.id !== req.params.id);
  if (db.length === initialLen) {
    return res.status(404).json({ error: 'Article not found' });
  }
  writeDB(db);
  res.json({ success: true });
});

// Custom Image Uploads
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file uploaded' });
  }
  const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
