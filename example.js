#!/usr/bin/env node

/**
 * Example usage of the SN YouTube Newsletter application
 * This demonstrates how to use the library programmatically
 */

import dotenv from 'dotenv';
import YouTubeService from './src/services/youtubeService.js';
import ContentFilter from './src/services/contentFilter.js';
import KBGenerator from './src/generators/kbGenerator.js';
import NewsletterGenerator from './src/generators/newsletterGenerator.js';

dotenv.config();

async function example() {
  console.log('🚀 ServiceNow YouTube Newsletter - Example Usage\n');

  try {
    // Initialize services
    const youtubeService = new YouTubeService(
      process.env.YOUTUBE_API_KEY,
      process.env.CHANNEL_ID || 'UCc7xYVV_JMfM0c6PdUGIxag'
    );

    const contentFilter = new ContentFilter();
    const kbGenerator = new KBGenerator();
    const newsletterGenerator = new NewsletterGenerator();

    // Example 1: Fetch and filter videos by category
    console.log('📡 Example 1: Fetching AI-related videos...\n');

    const videos = await youtubeService.fetchVideos(50);
    console.log(`✓ Fetched ${videos.length} total videos\n`);

    const filterCriteria = {
      categories: ['AI', 'Now Assist'],
      keywords: ['artificial intelligence', 'machine learning'],
      limit: 10
    };

    const filteredVideos = contentFilter.applyFilters(videos, filterCriteria);
    console.log(`✓ Filtered to ${filteredVideos.length} AI-related videos\n`);

    // Example 2: Generate KB Articles
    console.log('📝 Example 2: Generating KB articles...\n');

    const kbArticles = kbGenerator.generateMultipleKBArticles(filteredVideos, 'AI');
    await kbGenerator.saveToJSON(kbArticles, 'example_kb_articles.json');
    console.log('✓ KB articles saved to output/kb/example_kb_articles.json\n');

    // Example 3: Generate Newsletter
    console.log('📰 Example 3: Generating newsletter...\n');

    const newsletterParams = {
      title: 'ServiceNow AI & Now Assist Newsletter - Example',
      videos: filteredVideos.slice(0, 5), // Top 5 videos
      category: 'AI',
      introduction: 'This is an example newsletter showcasing AI and Now Assist content from the ServiceNow Community.'
    };

    const htmlNewsletter = newsletterGenerator.generateEnhancedHTML(newsletterParams);
    await newsletterGenerator.save(htmlNewsletter, 'example_newsletter', 'html');
    console.log('✓ Newsletter saved to output/newsletters/example_newsletter.html\n');

    // Example 4: Filter by date range
    console.log('📅 Example 4: Filtering by date range (last 30 days)...\n');

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentVideos = contentFilter.applyFilters(videos, {
      startDate: thirtyDaysAgo,
      limit: 15
    });

    console.log(`✓ Found ${recentVideos.length} videos from the last 30 days\n`);

    // Example 5: Categorize videos automatically
    console.log('🏷️  Example 5: Auto-categorizing videos...\n');

    const sampleVideo = videos[0];
    const categories = contentFilter.categorizeVideo(sampleVideo);

    console.log(`Video: "${sampleVideo.title}"`);
    console.log(`Auto-detected categories: ${categories.join(', ') || 'None'}\n`);

    // Example 6: Custom keyword search
    console.log('🔍 Example 6: Custom keyword search...\n');

    const customFiltered = contentFilter.filterByCustomKeywords(videos, [
      'integration',
      'workflow',
      'automation'
    ], 'any');

    console.log(`✓ Found ${customFiltered.length} videos matching custom keywords\n`);

    // Example 7: Generate categorized newsletter
    console.log('📊 Example 7: Generating multi-category newsletter...\n');

    const multiCategoryVideos = contentFilter.filterByCategories(videos, [
      'AI',
      'ITSM',
      'Automation'
    ]);

    const categorizedNewsletter = newsletterGenerator.generateCategorizedHTML(
      multiCategoryVideos,
      {
        title: 'ServiceNow Multi-Category Newsletter - Example',
        introduction: 'Featured videos across multiple ServiceNow topics.'
      }
    );

    await newsletterGenerator.save(categorizedNewsletter, 'example_multi_category_newsletter', 'html');
    console.log('✓ Multi-category newsletter saved\n');

    // Example 8: Get available categories
    console.log('📋 Example 8: Available categories...\n');
    const availableCategories = contentFilter.getCategories();
    console.log(`Available categories (${availableCategories.length}):`);
    console.log(availableCategories.join(', '));
    console.log('');

    // Summary
    console.log('✨ Examples completed successfully!\n');
    console.log('Check the output directory for generated files:');
    console.log('- output/kb/example_kb_articles.json');
    console.log('- output/newsletters/example_newsletter.html');
    console.log('- output/newsletters/example_multi_category_newsletter.html\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

// Run examples
example();
