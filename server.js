import {edit,normalize} from './src/services/editor.js';
import express from 'express';

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import YouTubeService from './src/services/youtubeService.js';
import ContentFilter from './src/services/contentFilter.js';
import KBGenerator from './src/generators/kbGenerator.js';
import NewsletterGenerator from './src/generators/newsletterGenerator.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware

app.use(express.json({limit:'1mb'}));
app.post(['/api/generate-newsletter','/api/generate-kb'],(req,res,next)=>{
  if (!req.body || !normalize(req.body)) return res.status(400).json({error:'Invalid category or video metadata'});
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

// Initialize services
const youtubeService = new YouTubeService(
  process.env.YOUTUBE_API_KEY,
  process.env.CHANNEL_ID || 'UCc7xYVV_JMfM0c6PdUGIxag'
);
const contentFilter = new ContentFilter();
const kbGenerator = new KBGenerator();
const newsletterGenerator = new NewsletterGenerator();

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!process.env.YOUTUBE_API_KEY,
    channelId: process.env.CHANNEL_ID || 'UCc7xYVV_JMfM0c6PdUGIxag'
  });
});

// Get available categories
app.get('/api/categories', (req, res) => {
  try {
    const categories = contentFilter.getCategories();
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Fetch videos from YouTube
app.post('/api/fetch-videos', async (req, res) => {
  try {
    const { maxResults = 50 } = req.body;

    if (!process.env.YOUTUBE_API_KEY) {
      return res.status(400).json({
        error: 'YouTube API key not configured. Please add YOUTUBE_API_KEY to your .env file.'
      });
    }

    const videos = await youtubeService.fetchVideos(maxResults);
    res.json({
      success: true,
      count: videos.length,
      videos
    });
  } catch (error) {
    console.error('Error fetching videos:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Apply filters to videos
app.post('/api/filter-videos', async (req, res) => {
  try {
    const { videos, filterCriteria } = req.body;

    if (!videos || !Array.isArray(videos)) {
      return res.status(400).json({ error: 'Videos array is required' });
    }

    const filteredVideos = contentFilter.applyFilters(videos, filterCriteria);

    res.json({
      success: true,
      count: filteredVideos.length,
      videos: filteredVideos
    });
  } catch (error) {
    console.error('Error filtering videos:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Generate KB articles
app.post('/api/generate-kb', async (req, res) => {
  try {
    const { videos, category = 'General' } = req.body;

    if (!videos || !Array.isArray(videos)) {
      return res.status(400).json({ error: 'Videos array is required' });
    }

    const articles = kbGenerator.generateMultipleKBArticles(videos, category);

    // Save files
    const timestamp = Date.now();
    const jsonFile = await kbGenerator.saveToJSON(articles, `kb_articles_${category}_${timestamp}.json`);
    const csvFile = await kbGenerator.saveToCSV(articles, `kb_articles_${category}_${timestamp}.csv`);

    res.json({
      success: true,
      count: articles.length,
      files: {
        json: jsonFile,
        csv: csvFile
      },
      preview: articles.slice(0, 3).map(a => ({
        title: a.metadata.short_description,
        url: a.metadata.source_url,
        rating: a.metadata.rating
      }))
    });
  } catch (error) {
    console.error('Error generating KB articles:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Generate newsletter
app.post('/api/generate-newsletter', async (req, res) => {
  try {
    const {
      videos,
      category = 'General',
      title,
      introduction,
      enhanced = true
    } = req.body;

    if (!videos || !Array.isArray(videos)) {
      return res.status(400).json({ error: 'Videos array is required' });
    }

    const editorial = req.body.ai === true ? await edit(videos) : null;
    const newsletterTitle = title || newsletterGenerator.generateTitle(category);
    const params = {
      title: newsletterTitle,
      videos,
      category,
      introduction: [introduction, editorial?.lead].filter(Boolean).join('\n\n')
    };

    const timestamp = Date.now();
    let htmlContent, mdContent;

    if (enhanced) {
      htmlContent = newsletterGenerator.generateEnhancedHTML(params);
      mdContent = newsletterGenerator.generateEnhancedMarkdown(params);
    } else {
      htmlContent = newsletterGenerator.generateHTML(params);
      mdContent = newsletterGenerator.generateMarkdown(params);
    }

    const htmlFile = await newsletterGenerator.save(htmlContent, `newsletter_${category}_${timestamp}`, 'html');
    const mdFile = await newsletterGenerator.save(mdContent, `newsletter_${category}_${timestamp}`, 'md');

    res.json({
      success: true,
      editorial: editorial?.audit,
      videoCount: videos.length,
      files: {
        html: htmlFile,
        markdown: mdFile
      },
      preview: htmlContent.substring(0, 500) + '...'
    });
  } catch (error) {
    console.error('Error generating newsletter:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get video summary with enhanced content
app.post('/api/video-summary', async (req, res) => {
  try {
    const { video } = req.body;

    if (!video) {
      return res.status(400).json({ error: 'Video object is required' });
    }

    const summary = newsletterGenerator.transcriptService.generateEnhancedSummary(video);

    res.json({
      success: true,
      summary
    });
  } catch (error) {
    console.error('Error generating video summary:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
export const server = app.listen(PORT, '127.0.0.1', () => {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║   ServiceNow YouTube Newsletter - Web Interface           ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📡 API Key configured: ${process.env.YOUTUBE_API_KEY ? 'Yes' : 'No'}`);
  console.log('\nPress Ctrl+C to stop the server\n');
});
