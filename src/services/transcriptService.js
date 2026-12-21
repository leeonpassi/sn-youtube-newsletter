import axios from 'axios';

/**
 * Transcript Service
 * Fetches and processes YouTube video transcripts/captions
 */
class TranscriptService {
  constructor() {
    this.baseURL = 'https://www.youtube.com';
  }

  /**
   * Extract video ID from YouTube URL
   * @param {string} url - YouTube video URL
   * @returns {string} Video ID
   */
  extractVideoId(url) {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }

    throw new Error('Invalid YouTube URL or video ID');
  }

  /**
   * Fetch video transcript using YouTube's caption API
   * Note: This is a simplified version. For production, consider using:
   * - youtube-transcript package
   * - youtube-captions-scraper
   * - Or YouTube Data API v3 with captions endpoint
   *
   * @param {string} videoId - YouTube video ID
   * @returns {Promise<string>} Video transcript
   */
  async fetchTranscript(videoId) {
    try {
      // This is a placeholder for transcript fetching
      // In production, you would use a package like 'youtube-transcript' or similar
      console.warn('Transcript fetching requires additional package installation');
      console.log('Consider installing: npm install youtube-transcript');

      // Return description as fallback
      return null;
    } catch (error) {
      console.error(`Error fetching transcript for video ${videoId}:`, error.message);
      return null;
    }
  }

  /**
   * Summarize video content
   * This creates a summary from the video description and title
   * For actual transcript summarization, integrate with an AI service
   *
   * @param {Object} video - Video object
   * @returns {Object} Summary object
   */
  summarizeVideo(video) {
    const summary = {
      videoId: video.id,
      title: video.title,
      mainTopics: this.extractMainTopics(video),
      keyPoints: this.extractKeyPoints(video.description),
      relevantContent: this.extractRelevantContent(video),
      duration: video.duration,
      publishedAt: video.publishedAt
    };

    return summary;
  }

  /**
   * Extract main topics from video metadata
   * @param {Object} video - Video object
   * @returns {Array<string>} Main topics
   */
  extractMainTopics(video) {
    const topics = [];

    // Extract from tags
    if (video.tags && video.tags.length > 0) {
      topics.push(...video.tags.slice(0, 5)); // Top 5 tags
    }

    // Extract from title (common ServiceNow terms)
    const titleLower = video.title.toLowerCase();
    const knownTopics = [
      'AI', 'Machine Learning', 'Now Assist', 'ITSM', 'ITOM', 'CMDB',
      'Automation', 'Workflow', 'Integration', 'Security', 'GRC',
      'CSM', 'FSM', 'HRSD', 'Performance Analytics', 'Reporting'
    ];

    knownTopics.forEach(topic => {
      if (titleLower.includes(topic.toLowerCase()) && !topics.includes(topic)) {
        topics.push(topic);
      }
    });

    return topics;
  }

  /**
   * Extract key points from description
   * @param {string} description - Video description
   * @returns {Array<string>} Key points
   */
  extractKeyPoints(description) {
    if (!description) return [];

    const keyPoints = [];
    const lines = description.split('\n');

    // Look for bullet points, numbered lists, or important sentences
    lines.forEach(line => {
      const trimmed = line.trim();

      // Bullet points or numbered items
      if (/^[•\-\*\d+\.)]\s/.test(trimmed)) {
        const point = trimmed.replace(/^[•\-\*\d+\.)]\s+/, '').trim();
        if (point.length > 10 && point.length < 200) {
          keyPoints.push(point);
        }
      }

      // Lines starting with key indicators
      const indicators = ['learn', 'discover', 'explore', 'understand', 'how to', 'what is', 'why'];
      const lowerLine = trimmed.toLowerCase();

      indicators.forEach(indicator => {
        if (lowerLine.startsWith(indicator) && trimmed.length > 20 && trimmed.length < 200) {
          if (!keyPoints.includes(trimmed)) {
            keyPoints.push(trimmed);
          }
        }
      });
    });

    return keyPoints.slice(0, 10); // Limit to 10 key points
  }

  /**
   * Extract relevant content sections from description
   * @param {Object} video - Video object
   * @returns {Object} Relevant content sections
   */
  extractRelevantContent(video) {
    const content = {
      overview: '',
      chapters: [],
      links: [],
      resources: []
    };

    if (!video.description) return content;

    const lines = video.description.split('\n');
    let currentSection = 'overview';
    let overviewLines = [];

    lines.forEach(line => {
      const trimmed = line.trim();

      // Extract timestamps (chapters)
      const timestampMatch = trimmed.match(/^(\d{1,2}:?\d{2}:?\d{0,2})\s+(.+)/);
      if (timestampMatch) {
        content.chapters.push({
          timestamp: timestampMatch[1],
          title: timestampMatch[2]
        });
        return;
      }

      // Extract URLs
      const urlMatch = trimmed.match(/(https?:\/\/[^\s]+)/g);
      if (urlMatch) {
        urlMatch.forEach(url => {
          if (!content.links.includes(url)) {
            content.links.push(url);
          }
        });
      }

      // Build overview from first few lines
      if (currentSection === 'overview' && trimmed.length > 0 && overviewLines.length < 3) {
        if (!timestampMatch && !urlMatch) {
          overviewLines.push(trimmed);
        }
      }
    });

    content.overview = overviewLines.join(' ').substring(0, 300);
    if (content.overview.length === 300) {
      content.overview += '...';
    }

    return content;
  }

  /**
   * Generate enhanced video summary for newsletter
   * @param {Object} video - Video object
   * @returns {Object} Enhanced summary
   */
  generateEnhancedSummary(video) {
    const summary = this.summarizeVideo(video);
    const relevantContent = this.extractRelevantContent(video);

    return {
      title: video.title,
      url: video.url,
      publishedAt: video.publishedAt,
      duration: video.duration,
      views: video.viewCount,
      likes: video.likeCount,
      mainTopics: summary.mainTopics,
      overview: relevantContent.overview || video.description.substring(0, 300) + '...',
      keyPoints: summary.keyPoints,
      chapters: relevantContent.chapters,
      links: relevantContent.links,
      thumbnailUrl: video.thumbnailUrl
    };
  }

  /**
   * Batch process videos to generate summaries
   * @param {Array} videos - Array of video objects
   * @returns {Array} Array of enhanced summaries
   */
  batchGenerateSummaries(videos) {
    return videos.map(video => this.generateEnhancedSummary(video));
  }

  /**
   * Format summary for newsletter inclusion
   * @param {Object} summary - Enhanced summary object
   * @returns {string} Formatted HTML content
   */
  formatForNewsletter(summary) {
    let html = `
<div class="video-summary">
  <h3>${this.escapeHtml(summary.title)}</h3>

  <div class="video-meta">
    <span>📅 ${new Date(summary.publishedAt).toLocaleDateString()}</span>
    <span>👁️ ${summary.views.toLocaleString()} views</span>
    ${summary.duration ? `<span>⏱️ ${this.escapeHtml(String(summary.duration))}</span>` : ''}
  </div>

  ${summary.overview ? `
  <div class="overview">
    <p>${this.escapeHtml(summary.overview)}</p>
  </div>
  ` : ''}

  ${summary.mainTopics.length > 0 ? `
  <div class="topics">
    <strong>Topics:</strong> ${summary.mainTopics.map(t => `<span class="topic-tag">${this.escapeHtml(t)}</span>`).join(' ')}
  </div>
  ` : ''}

  ${summary.keyPoints.length > 0 ? `
  <div class="key-points">
    <strong>Key Points:</strong>
    <ul>
      ${summary.keyPoints.slice(0, 5).map(point => `<li>${this.escapeHtml(point)}</li>`).join('')}
    </ul>
  </div>
  ` : ''}

  ${summary.chapters.length > 0 ? `
  <div class="chapters">
    <strong>Chapters:</strong>
    <ul>
      ${summary.chapters.slice(0, 5).map(ch => `<li>${ch.timestamp} - ${this.escapeHtml(ch.title)}</li>`).join('')}
    </ul>
  </div>
  ` : ''}

  <a href="${summary.url}" class="watch-link" target="_blank">Watch Video →</a>
</div>
`;
    return html;
  }

  /**
   * Escape HTML characters
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    if (!text) return '';
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.toString().replace(/[&<>"']/g, m => map[m]);
  }
}

export default TranscriptService;
