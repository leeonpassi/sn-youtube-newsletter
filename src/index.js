#!/usr/bin/env node

import dotenv from 'dotenv';
import readline from 'readline';
import YouTubeService from './services/youtubeService.js';
import ContentFilter from './services/contentFilter.js';
import KBGenerator from './generators/kbGenerator.js';
import NewsletterGenerator from './generators/newsletterGenerator.js';

dotenv.config();

/**
 * Main Application Class
 */
class SNYouTubeNewsletterApp {
  constructor() {
    this.youtubeService = new YouTubeService(
      process.env.YOUTUBE_API_KEY,
      process.env.CHANNEL_ID || 'UCc7xYVV_JMfM0c6PdUGIxag'
    );
    this.contentFilter = new ContentFilter();
    this.kbGenerator = new KBGenerator(process.env.OUTPUT_DIR ? `${process.env.OUTPUT_DIR}/kb` : './output/kb');
    this.newsletterGenerator = new NewsletterGenerator(process.env.OUTPUT_DIR ? `${process.env.OUTPUT_DIR}/newsletters` : './output/newsletters');

    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  /**
   * Ask a question and return the answer
   */
  question(query) {
    return new Promise(resolve => this.rl.question(query, resolve));
  }

  /**
   * Display welcome message
   */
  displayWelcome() {
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║   ServiceNow YouTube Newsletter & KB Generator           ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    console.log('This tool curates content from the ServiceNow Community YouTube channel');
    console.log('and generates Knowledge Base articles and newsletters.\n');
  }

  /**
   * Display available categories
   */
  displayCategories() {
    const categories = this.contentFilter.getCategories();
    console.log('\nAvailable Categories:');
    categories.forEach((cat, index) => {
      console.log(`  ${index + 1}. ${cat}`);
    });
    console.log('');
  }

  /**
   * Get filter criteria from user
   */
  async getFilterCriteria() {
    console.log('\n--- Filter Criteria ---\n');

    // Get categories
    this.displayCategories();
    const categoriesInput = await this.question('Enter category numbers (comma-separated) or press Enter to skip: ');

    const selectedCategories = [];
    if (categoriesInput.trim()) {
      const categories = this.contentFilter.getCategories();
      const indices = categoriesInput.split(',').map(s => parseInt(s.trim()) - 1);
      indices.forEach(index => {
        if (index >= 0 && index < categories.length) {
          selectedCategories.push(categories[index]);
        }
      });
    }

    // Get custom keywords
    const keywordsInput = await this.question('Enter custom keywords (comma-separated) or press Enter to skip: ');
    const keywords = keywordsInput.trim() ? keywordsInput.split(',').map(k => k.trim()) : [];

    // Get date range
    const daysBack = await this.question('Filter videos from last N days (press Enter for all): ');
    let startDate = null;
    if (daysBack.trim()) {
      const days = parseInt(daysBack);
      if (!isNaN(days)) {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
      }
    }

    // Get limit
    const limitInput = await this.question('Maximum number of videos (default 50): ');
    const limit = limitInput.trim() ? parseInt(limitInput) : 50;

    return {
      categories: selectedCategories,
      keywords: keywords,
      startDate: startDate,
      limit: limit
    };
  }

  /**
   * Display video summary
   */
  displayVideoSummary(videos) {
    console.log(`\n✓ Found ${videos.length} videos matching your criteria\n`);

    if (videos.length > 0) {
      console.log('Sample videos:');
      videos.slice(0, 3).forEach((video, index) => {
        console.log(`\n  ${index + 1}. ${video.title}`);
        console.log(`     Published: ${new Date(video.publishedAt).toLocaleDateString()}`);
        console.log(`     Views: ${video.viewCount.toLocaleString()}`);
      });
      if (videos.length > 3) {
        console.log(`\n  ... and ${videos.length - 3} more videos`);
      }
    }
  }

  /**
   * Main workflow
   */
  async run() {
    try {
      this.displayWelcome();

      // Check API key
      if (!process.env.YOUTUBE_API_KEY) {
        console.error('❌ Error: YOUTUBE_API_KEY not found in .env file');
        console.log('\nPlease:');
        console.log('1. Copy .env.example to .env');
        console.log('2. Add your YouTube API key');
        console.log('3. Run the application again\n');
        this.rl.close();
        return;
      }

      // Fetch videos
      console.log('📡 Fetching videos from ServiceNow Community channel...\n');
      const maxVideos = parseInt(process.env.MAX_VIDEOS_PER_FETCH) || 50;
      const allVideos = await this.youtubeService.fetchVideos(maxVideos);
      console.log(`✓ Fetched ${allVideos.length} videos\n`);

      // Get filter criteria
      const filterCriteria = await this.getFilterCriteria();

      // Apply filters
      console.log('\n🔍 Applying filters...');
      let filteredVideos = this.contentFilter.applyFilters(allVideos, filterCriteria);

      // Display summary
      this.displayVideoSummary(filteredVideos);

      if (filteredVideos.length === 0) {
        console.log('\n⚠️  No videos found matching your criteria.');
        this.rl.close();
        return;
      }

      // Ask what to generate
      console.log('\n--- Generation Options ---\n');
      console.log('1. Generate KB Articles');
      console.log('2. Generate Newsletter');
      console.log('3. Generate Both');

      const option = await this.question('\nSelect option (1-3): ');

      // Category name for output
      const categoryName = filterCriteria.categories.length > 0
        ? filterCriteria.categories.join('_')
        : 'General';

      // Generate KB Articles
      if (option === '1' || option === '3') {
        console.log('\n📝 Generating KB articles...');
        const articles = this.kbGenerator.generateMultipleKBArticles(filteredVideos, categoryName);

        await this.kbGenerator.saveToJSON(articles, `kb_articles_${categoryName}_${Date.now()}.json`);
        await this.kbGenerator.saveToCSV(articles, `kb_articles_${categoryName}_${Date.now()}.csv`);

        console.log('✓ KB articles generated successfully!');
      }

      // Generate Newsletter
      if (option === '2' || option === '3') {
        console.log('\n📰 Generating newsletter...');

        const newsletterParams = {
          title: this.newsletterGenerator.generateTitle(categoryName),
          videos: filteredVideos,
          category: categoryName,
          introduction: `Welcome to the ${categoryName} edition of the ServiceNow Community Video Newsletter! We've curated ${filteredVideos.length} videos to help you stay up-to-date with the latest content.`
        };

        const htmlNewsletter = this.newsletterGenerator.generateHTML(newsletterParams);
        const mdNewsletter = this.newsletterGenerator.generateMarkdown(newsletterParams);

        await this.newsletterGenerator.save(htmlNewsletter, `newsletter_${categoryName}_${Date.now()}`, 'html');
        await this.newsletterGenerator.save(mdNewsletter, `newsletter_${categoryName}_${Date.now()}`, 'md');

        console.log('✓ Newsletter generated successfully!');
      }

      console.log('\n✨ All done! Check the output directory for your files.\n');

    } catch (error) {
      console.error('\n❌ Error:', error.message);
      console.error(error.stack);
    } finally {
      this.rl.close();
    }
  }
}

// Run the application
const app = new SNYouTubeNewsletterApp();
app.run();
