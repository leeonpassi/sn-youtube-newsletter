import { format } from 'date-fns';
import fs from 'fs/promises';
import path from 'path';

/**
 * KB Article Generator
 * Generates ServiceNow Knowledge Base articles from YouTube videos
 */
class KBGenerator {
  constructor(outputDir = './output/kb') {
    this.outputDir = outputDir;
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
   * Generate KB article metadata for ServiceNow import
   * @param {Object} video - Video object
   * @param {string} category - Category name
   * @returns {Object} KB article metadata
   */
  generateKBMetadata(video, category = 'General') {
    return {
      short_description: video.title,
      kb_category: category,
      kb_knowledge_base: 'ServiceNow Community Videos',
      article_type: 'external',
      workflow_state: 'draft',
      source_url: video.url,
      published_date: video.publishedAt,
      author: 'ServiceNow Community',
      rating: this.calculateRating(video),
      view_count: video.viewCount,
      tags: video.tags.join(', ')
    };
  }

  /**
   * Calculate a rating based on video engagement
   * @param {Object} video - Video object
   * @returns {number} Rating from 1-5
   */
  calculateRating(video) {
    const engagementRatio = video.viewCount > 0
      ? (video.likeCount + video.commentCount) / video.viewCount
      : 0;

    if (engagementRatio > 0.1) return 5;
    if (engagementRatio > 0.05) return 4;
    if (engagementRatio > 0.02) return 3;
    if (engagementRatio > 0.01) return 2;
    return 1;
  }

  /**
   * Generate HTML content for KB article
   * @param {Object} video - Video object
   * @returns {string} HTML content
   */
  generateHTMLContent(video) {
    return `
<div class="kb-video-article">
  <div class="video-header">
    <h2>${this.escapeHtml(video.title)}</h2>
    <p class="published-date">Published: ${format(new Date(video.publishedAt), 'MMMM d, yyyy')}</p>
  </div>

  <div class="video-embed">
    <iframe width="100%" height="480"
      src="https://www.youtube.com/embed/${video.id}"
      frameborder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowfullscreen>
    </iframe>
  </div>

  <div class="video-stats">
    <span class="stat"><strong>Views:</strong> ${video.viewCount.toLocaleString()}</span>
    <span class="stat"><strong>Likes:</strong> ${video.likeCount.toLocaleString()}</span>
    <span class="stat"><strong>Comments:</strong> ${video.commentCount.toLocaleString()}</span>
  </div>

  <div class="video-description">
    <h3>Description</h3>
    <p>${this.escapeHtml(video.description).replace(/\n/g, '<br>')}</p>
  </div>

  <div class="video-link">
    <p><a href="${video.url}" target="_blank">Watch on YouTube →</a></p>
  </div>

  ${video.tags.length > 0 ? `
  <div class="video-tags">
    <strong>Tags:</strong> ${video.tags.map(tag => `<span class="tag">${this.escapeHtml(tag)}</span>`).join(' ')}
  </div>
  ` : ''}
</div>

<style>
.kb-video-article { font-family: Arial, sans-serif; max-width: 900px; margin: 0 auto; }
.video-header { margin-bottom: 20px; }
.video-header h2 { margin: 0 0 10px 0; color: #333; }
.published-date { color: #666; font-size: 14px; }
.video-embed { margin: 20px 0; position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; }
.video-embed iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
.video-stats { display: flex; gap: 20px; margin: 20px 0; padding: 15px; background: #f5f5f5; border-radius: 5px; }
.video-stats .stat { font-size: 14px; }
.video-description { margin: 20px 0; line-height: 1.6; }
.video-description h3 { color: #333; }
.video-link { margin: 20px 0; }
.video-link a { color: #0066cc; text-decoration: none; font-weight: bold; }
.video-tags { margin: 20px 0; }
.video-tags .tag { display: inline-block; background: #e0e0e0; padding: 5px 10px; margin: 0 5px 5px 0; border-radius: 3px; font-size: 12px; }
</style>
`;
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
   * Generate a single KB article
   * @param {Object} video - Video object
   * @param {string} category - Category name
   * @returns {Object} KB article
   */
  generateKBArticle(video, category = 'General') {
    return {
      metadata: this.generateKBMetadata(video, category),
      content: this.generateHTMLContent(video),
      text_content: video.description // Plain text version
    };
  }

  /**
   * Generate KB articles for multiple videos
   * @param {Array} videos - Array of video objects
   * @param {string} category - Category name
   * @returns {Array} Array of KB articles
   */
  generateMultipleKBArticles(videos, category = 'General') {
    return videos.map(video => this.generateKBArticle(video, category));
  }

  /**
   * Save KB articles to JSON file
   * @param {Array} articles - Array of KB articles
   * @param {string} filename - Output filename
   */
  async saveToJSON(articles, filename = 'kb_articles.json') {
    await this.ensureOutputDir();
    const filepath = path.join(this.outputDir, filename);

    try {
      await fs.writeFile(filepath, JSON.stringify(articles, null, 2));
      console.log(`KB articles saved to: ${filepath}`);
      return filepath;
    } catch (error) {
      console.error('Error saving KB articles:', error.message);
      throw error;
    }
  }

  /**
   * Save KB articles as CSV for bulk import
   * @param {Array} articles - Array of KB articles
   * @param {string} filename - Output filename
   */
  async saveToCSV(articles, filename = 'kb_articles.csv') {
    await this.ensureOutputDir();
    const filepath = path.join(this.outputDir, filename);

    try {
      const headers = [
        'short_description',
        'kb_category',
        'kb_knowledge_base',
        'article_type',
        'workflow_state',
        'source_url',
        'published_date',
        'author',
        'rating',
        'view_count',
        'tags',
        'text'
      ];

      const csvRows = [headers.join(',')];

      articles.forEach(article => {
        const row = [
          this.escapeCsv(article.metadata.short_description),
          this.escapeCsv(article.metadata.kb_category),
          this.escapeCsv(article.metadata.kb_knowledge_base),
          this.escapeCsv(article.metadata.article_type),
          this.escapeCsv(article.metadata.workflow_state),
          this.escapeCsv(article.metadata.source_url),
          this.escapeCsv(article.metadata.published_date),
          this.escapeCsv(article.metadata.author),
          article.metadata.rating,
          article.metadata.view_count,
          this.escapeCsv(article.metadata.tags),
          this.escapeCsv(article.content)
        ];
        csvRows.push(row.join(','));
      });

      await fs.writeFile(filepath, csvRows.join('\n'));
      console.log(`KB articles CSV saved to: ${filepath}`);
      return filepath;
    } catch (error) {
      console.error('Error saving KB articles CSV:', error.message);
      throw error;
    }
  }

  /**
   * Escape CSV special characters
   * @param {string|number} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeCsv(text) {
    if (text === null || text === undefined) return '';
    const str = String(text);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  /**
   * Generate individual HTML files for each KB article
   * @param {Array} articles - Array of KB articles
   * @param {string} prefix - Filename prefix
   */
  async saveAsHTMLFiles(articles, prefix = 'kb_article') {
    await this.ensureOutputDir();

    const savedFiles = [];
    for (let i = 0; i < articles.length; i++) {
      const article = articles[i];
      const filename = `${prefix}_${i + 1}.html`;
      const filepath = path.join(this.outputDir, filename);

      try {
        await fs.writeFile(filepath, article.content);
        savedFiles.push(filepath);
      } catch (error) {
        console.error(`Error saving HTML file ${filename}:`, error.message);
      }
    }

    console.log(`Saved ${savedFiles.length} KB article HTML files to: ${this.outputDir}`);
    return savedFiles;
  }
}

export default KBGenerator;
