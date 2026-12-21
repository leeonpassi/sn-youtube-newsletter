import { format } from 'date-fns';
import fs from 'fs/promises';
import path from 'path';
import TranscriptService from '../services/transcriptService.js';

/**
 * Newsletter Generator
 * Generates formatted newsletters from curated YouTube videos
 */
class NewsletterGenerator {
  constructor(outputDir = './output/newsletters') {
    this.outputDir = outputDir;
    this.transcriptService = new TranscriptService();
  }

  /**
   * Ensure output directory exists
   */
  async ensureOutputDir() {
    try {
      await fs.mkdir(this.outputDir, { recursive: true });
    } catch (error) {
      console.error('Error creating output directory:', error.message);
    }
  }

  /**
   * Generate newsletter title
   * @param {string} category - Category name
   * @param {Date} date - Newsletter date
   * @returns {string} Newsletter title
   */
  generateTitle(category, date = new Date()) {
    return `ServiceNow Community ${category} Video Newsletter - ${format(date, 'MMMM yyyy')}`;
  }

  /**
   * Generate HTML newsletter
   * @param {Object} params - Newsletter parameters
   * @returns {string} HTML newsletter
   */
  generateHTML(params) {
    const {
      title,
      videos,
      category,
      introduction,
      footer
    } = params;

    const sortedVideos = videos.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHtml(title)}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f4f4f4;
    }
    .newsletter-container {
      background-color: white;
      padding: 40px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      border-bottom: 3px solid #00A1E0;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .header h1 {
      color: #00A1E0;
      margin: 0;
      font-size: 28px;
    }
    .header .date {
      color: #666;
      font-size: 14px;
      margin-top: 10px;
    }
    .introduction {
      background-color: #f8f9fa;
      padding: 20px;
      border-left: 4px solid #00A1E0;
      margin-bottom: 30px;
    }
    .video-section {
      margin-bottom: 40px;
    }
    .video-card {
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 20px;
      background-color: #fafafa;
      transition: box-shadow 0.3s;
    }
    .video-card:hover {
      box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }
    .video-title {
      font-size: 20px;
      color: #333;
      margin: 0 0 10px 0;
    }
    .video-title a {
      color: #00A1E0;
      text-decoration: none;
    }
    .video-title a:hover {
      text-decoration: underline;
    }
    .video-meta {
      display: flex;
      gap: 20px;
      margin: 10px 0;
      font-size: 14px;
      color: #666;
    }
    .video-meta-item {
      display: flex;
      align-items: center;
    }
    .video-description {
      margin: 15px 0;
      color: #555;
      line-height: 1.5;
    }
    .video-thumbnail {
      width: 100%;
      max-width: 480px;
      height: auto;
      border-radius: 4px;
      margin: 15px 0;
    }
    .watch-button {
      display: inline-block;
      background-color: #00A1E0;
      color: white;
      padding: 10px 20px;
      border-radius: 4px;
      text-decoration: none;
      font-weight: bold;
      transition: background-color 0.3s;
    }
    .watch-button:hover {
      background-color: #0082b3;
    }
    .stats {
      display: flex;
      gap: 15px;
      margin: 15px 0;
      padding: 10px;
      background-color: white;
      border-radius: 4px;
    }
    .stat-item {
      font-size: 13px;
    }
    .stat-value {
      font-weight: bold;
      color: #00A1E0;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 2px solid #ddd;
      text-align: center;
      color: #666;
      font-size: 14px;
    }
    .category-badge {
      display: inline-block;
      background-color: #00A1E0;
      color: white;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: bold;
      margin-bottom: 10px;
    }
  </style>
</head>
<body>
  <div class="newsletter-container">
    <div class="header">
      <h1>${this.escapeHtml(title)}</h1>
      <div class="date">${format(new Date(), 'MMMM d, yyyy')}</div>
    </div>

    ${introduction ? `
    <div class="introduction">
      ${this.escapeHtml(introduction)}
    </div>
    ` : ''}

    <div class="video-section">
      <h2>Featured Videos (${sortedVideos.length})</h2>

      ${sortedVideos.map((video, index) => `
      <div class="video-card">
        <span class="category-badge">${this.escapeHtml(category)}</span>
        <h3 class="video-title">
          <a href="${video.url}" target="_blank">${this.escapeHtml(video.title)}</a>
        </h3>

        <div class="video-meta">
          <span class="video-meta-item">📅 ${format(new Date(video.publishedAt), 'MMM d, yyyy')}</span>
        </div>

        <img src="${video.thumbnailUrl}" alt="${this.escapeHtml(video.title)}" class="video-thumbnail" />

        <div class="video-description">
          ${this.truncateDescription(this.escapeHtml(video.description), 300)}
        </div>

        <div class="stats">
          <span class="stat-item">👁️ <span class="stat-value">${video.viewCount.toLocaleString()}</span> views</span>
          <span class="stat-item">👍 <span class="stat-value">${video.likeCount.toLocaleString()}</span> likes</span>
          <span class="stat-item">💬 <span class="stat-value">${video.commentCount.toLocaleString()}</span> comments</span>
        </div>

        <a href="${video.url}" target="_blank" class="watch-button">Watch Video →</a>
      </div>
      `).join('')}
    </div>

    <div class="footer">
      ${footer || `
        <p>This newsletter was automatically generated from the ServiceNow Community YouTube channel.</p>
        <p><a href="https://www.youtube.com/@ServiceNowCommunity" target="_blank">Subscribe to ServiceNow Community on YouTube</a></p>
      `}
    </div>
  </div>
</body>
</html>
`;
  }

  /**
   * Generate Markdown newsletter
   * @param {Object} params - Newsletter parameters
   * @returns {string} Markdown newsletter
   */
  generateMarkdown(params) {
    const {
      title,
      videos,
      category,
      introduction,
      footer
    } = params;

    const sortedVideos = videos.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    let markdown = `# ${title}\n\n`;
    markdown += `*Generated on ${format(new Date(), 'MMMM d, yyyy')}*\n\n`;

    if (introduction) {
      markdown += `${introduction}\n\n`;
    }

    markdown += `---\n\n`;
    markdown += `## Featured Videos (${sortedVideos.length})\n\n`;

    sortedVideos.forEach((video, index) => {
      markdown += `### ${index + 1}. [${video.title}](${video.url})\n\n`;
      markdown += `**Category:** ${category} | **Published:** ${format(new Date(video.publishedAt), 'MMM d, yyyy')}\n\n`;
      markdown += `![Thumbnail](${video.thumbnailUrl})\n\n`;
      markdown += `**Description:**\n${video.description}\n\n`;
      markdown += `**Stats:** 👁️ ${video.viewCount.toLocaleString()} views | `;
      markdown += `👍 ${video.likeCount.toLocaleString()} likes | `;
      markdown += `💬 ${video.commentCount.toLocaleString()} comments\n\n`;
      markdown += `[▶️ Watch Video](${video.url})\n\n`;
      markdown += `---\n\n`;
    });

    if (footer) {
      markdown += `\n${footer}\n`;
    } else {
      markdown += `\n*This newsletter was automatically generated from the ServiceNow Community YouTube channel.*\n\n`;
      markdown += `[Subscribe to ServiceNow Community on YouTube](https://www.youtube.com/@ServiceNowCommunity)\n`;
    }

    return markdown;
  }

  /**
   * Generate newsletter grouped by categories
   * @param {Object} categorizedVideos - Videos grouped by category
   * @param {Object} params - Newsletter parameters
   * @returns {string} HTML newsletter
   */
  generateCategorizedHTML(categorizedVideos, params = {}) {
    const { title, introduction, footer } = params;
    const newsletterTitle = title || `ServiceNow Community Video Newsletter - ${format(new Date(), 'MMMM yyyy')}`;

    let content = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHtml(newsletterTitle)}</title>
  <style>
    /* Same styles as generateHTML */
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 900px; margin: 0 auto; padding: 20px; background-color: #f4f4f4; }
    .newsletter-container { background-color: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { border-bottom: 3px solid #00A1E0; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { color: #00A1E0; margin: 0; font-size: 28px; }
    .category-section { margin: 40px 0; }
    .category-title { color: #00A1E0; border-bottom: 2px solid #00A1E0; padding-bottom: 10px; }
    .video-item { margin: 20px 0; padding: 15px; border-left: 3px solid #00A1E0; background: #f8f9fa; }
    .video-item h4 { margin: 0 0 10px 0; }
    .video-item a { color: #00A1E0; text-decoration: none; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #ddd; text-align: center; color: #666; font-size: 14px; }
  </style>
</head>
<body>
  <div class="newsletter-container">
    <div class="header">
      <h1>${this.escapeHtml(newsletterTitle)}</h1>
      <div class="date">${format(new Date(), 'MMMM d, yyyy')}</div>
    </div>
`;

    if (introduction) {
      content += `    <div class="introduction">${this.escapeHtml(introduction)}</div>\n`;
    }

    Object.entries(categorizedVideos).forEach(([category, videos]) => {
      if (videos.length > 0) {
        content += `
    <div class="category-section">
      <h2 class="category-title">${this.escapeHtml(category)} (${videos.length} videos)</h2>
`;
        videos.forEach(video => {
          content += `
      <div class="video-item">
        <h4><a href="${video.url}" target="_blank">${this.escapeHtml(video.title)}</a></h4>
        <p>${this.truncateDescription(this.escapeHtml(video.description), 200)}</p>
        <small>📅 ${format(new Date(video.publishedAt), 'MMM d, yyyy')} | 👁️ ${video.viewCount.toLocaleString()} views</small>
      </div>
`;
        });
        content += `    </div>\n`;
      }
    });

    content += `
    <div class="footer">
      ${footer || '<p>Subscribe to <a href="https://www.youtube.com/@ServiceNowCommunity">ServiceNow Community on YouTube</a></p>'}
    </div>
  </div>
</body>
</html>
`;

    return content;
  }

  /**
   * Save newsletter to file
   * @param {string} content - Newsletter content
   * @param {string} filename - Output filename
   * @param {string} format - Output format (html or md)
   */
  async save(content, filename, format = 'html') {
    await this.ensureOutputDir();
    const filepath = path.join(this.outputDir, `${filename}.${format}`);

    try {
      await fs.writeFile(filepath, content);
      console.log(`Newsletter saved to: ${filepath}`);
      return filepath;
    } catch (error) {
      console.error('Error saving newsletter:', error.message);
      throw error;
    }
  }

  /**
   * Truncate description text
   * @param {string} text - Text to truncate
   * @param {number} maxLength - Maximum length
   * @returns {string} Truncated text
   */
  truncateDescription(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }

  /**
   * Escape HTML special characters
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * Generate enhanced newsletter with video summaries
   * @param {Object} params - Newsletter parameters
   * @returns {string} HTML newsletter with summaries
   */
  generateEnhancedHTML(params) {
    const {
      title,
      videos,
      category,
      introduction,
      footer
    } = params;

    const sortedVideos = videos.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    const enhancedSummaries = this.transcriptService.batchGenerateSummaries(sortedVideos);

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHtml(title)}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 900px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f7fa;
    }
    .newsletter-container {
      background-color: white;
      padding: 40px;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .header {
      border-bottom: 4px solid #00A1E0;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .header h1 {
      color: #00A1E0;
      margin: 0 0 10px 0;
      font-size: 32px;
    }
    .header .date {
      color: #666;
      font-size: 14px;
    }
    .introduction {
      background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
      padding: 25px;
      border-left: 5px solid #00A1E0;
      margin-bottom: 40px;
      border-radius: 8px;
    }
    .video-summary {
      margin-bottom: 40px;
      padding: 25px;
      background: #fafbfc;
      border-radius: 10px;
      border: 1px solid #e1e4e8;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .video-summary:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 12px rgba(0,0,0,0.1);
    }
    .video-summary h3 {
      color: #00A1E0;
      margin-top: 0;
      font-size: 22px;
    }
    .video-meta {
      display: flex;
      gap: 15px;
      margin: 15px 0;
      font-size: 14px;
      color: #666;
      flex-wrap: wrap;
    }
    .overview {
      margin: 20px 0;
      padding: 15px;
      background: white;
      border-radius: 6px;
      border-left: 3px solid #00A1E0;
    }
    .topics {
      margin: 15px 0;
    }
    .topic-tag {
      display: inline-block;
      background: #00A1E0;
      color: white;
      padding: 4px 12px;
      border-radius: 16px;
      font-size: 12px;
      margin: 4px 4px 4px 0;
      font-weight: 500;
    }
    .key-points {
      margin: 20px 0;
      background: white;
      padding: 15px;
      border-radius: 6px;
    }
    .key-points ul {
      margin: 10px 0;
      padding-left: 25px;
    }
    .key-points li {
      margin: 8px 0;
      color: #444;
    }
    .chapters {
      margin: 20px 0;
      background: white;
      padding: 15px;
      border-radius: 6px;
    }
    .chapters ul {
      margin: 10px 0;
      padding-left: 25px;
      list-style: none;
    }
    .chapters li {
      margin: 6px 0;
      color: #444;
      font-family: 'Courier New', monospace;
      font-size: 13px;
    }
    .watch-link {
      display: inline-block;
      background: linear-gradient(135deg, #00A1E0 0%, #0082b3 100%);
      color: white;
      padding: 12px 24px;
      border-radius: 6px;
      text-decoration: none;
      font-weight: bold;
      transition: transform 0.2s, box-shadow 0.2s;
      margin-top: 15px;
    }
    .watch-link:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 8px rgba(0,161,224,0.3);
    }
    .footer {
      margin-top: 50px;
      padding-top: 25px;
      border-top: 3px solid #e1e4e8;
      text-align: center;
      color: #666;
      font-size: 14px;
    }
    .footer a {
      color: #00A1E0;
      text-decoration: none;
      font-weight: 500;
    }
  </style>
</head>
<body>
  <div class="newsletter-container">
    <div class="header">
      <h1>${this.escapeHtml(title)}</h1>
      <div class="date">Generated on ${format(new Date(), 'MMMM d, yyyy')}</div>
    </div>

    ${introduction ? `
    <div class="introduction">
      ${this.escapeHtml(introduction)}
    </div>
    ` : ''}

    <div class="video-section">
      <h2>Featured Videos (${sortedVideos.length})</h2>
      ${enhancedSummaries.map(summary => this.transcriptService.formatForNewsletter(summary)).join('\n')}
    </div>

    <div class="footer">
      ${footer || `
        <p>This newsletter was automatically generated from the ServiceNow Community YouTube channel.</p>
        <p><a href="https://www.youtube.com/@ServiceNowCommunity" target="_blank">Subscribe to ServiceNow Community on YouTube</a></p>
      `}
    </div>
  </div>
</body>
</html>
`;
  }

  /**
   * Generate enhanced Markdown newsletter with summaries
   * @param {Object} params - Newsletter parameters
   * @returns {string} Markdown newsletter with summaries
   */
  generateEnhancedMarkdown(params) {
    const {
      title,
      videos,
      category,
      introduction,
      footer
    } = params;

    const sortedVideos = videos.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    const enhancedSummaries = this.transcriptService.batchGenerateSummaries(sortedVideos);

    let markdown = `# ${title}\n\n`;
    markdown += `*Generated on ${format(new Date(), 'MMMM d, yyyy')}*\n\n`;

    if (introduction) {
      markdown += `${introduction}\n\n`;
    }

    markdown += `---\n\n`;
    markdown += `## Featured Videos (${sortedVideos.length})\n\n`;

    enhancedSummaries.forEach((summary, index) => {
      markdown += `### ${index + 1}. [${summary.title}](${summary.url})\n\n`;
      markdown += `**Published:** ${format(new Date(summary.publishedAt), 'MMM d, yyyy')} | `;
      markdown += `**Views:** ${summary.views.toLocaleString()} | `;
      markdown += `**Duration:** ${summary.duration || 'N/A'}\n\n`;

      if (summary.mainTopics.length > 0) {
        markdown += `**Topics:** ${summary.mainTopics.map(t => `\`${t}\``).join(', ')}\n\n`;
      }

      if (summary.overview) {
        markdown += `**Overview:**\n${summary.overview}\n\n`;
      }

      if (summary.keyPoints.length > 0) {
        markdown += `**Key Points:**\n`;
        summary.keyPoints.slice(0, 5).forEach(point => {
          markdown += `- ${point}\n`;
        });
        markdown += `\n`;
      }

      if (summary.chapters.length > 0) {
        markdown += `**Chapters:**\n`;
        summary.chapters.slice(0, 5).forEach(ch => {
          markdown += `- ${ch.timestamp} - ${ch.title}\n`;
        });
        markdown += `\n`;
      }

      markdown += `[▶️ Watch Video](${summary.url})\n\n`;
      markdown += `---\n\n`;
    });

    if (footer) {
      markdown += `\n${footer}\n`;
    } else {
      markdown += `\n*This newsletter was automatically generated from the ServiceNow Community YouTube channel.*\n\n`;
      markdown += `[Subscribe to ServiceNow Community on YouTube](https://www.youtube.com/@ServiceNowCommunity)\n`;
    }

    return markdown;
  }
}

export default NewsletterGenerator;
