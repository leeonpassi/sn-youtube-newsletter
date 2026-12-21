#!/usr/bin/env node

/**
 * Standalone script for curating content with command-line arguments
 */

import dotenv from 'dotenv';
import YouTubeService from './services/youtubeService.js';
import ContentFilter from './services/contentFilter.js';
import fs from 'fs/promises';

dotenv.config();

async function main() {
  const args = process.argv.slice(2);

  // Parse arguments
  const config = {
    categories: [],
    keywords: [],
    days: null,
    limit: 50
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--categories':
      case '-c':
        config.categories = args[++i].split(',').map(s => s.trim());
        break;
      case '--keywords':
      case '-k':
        config.keywords = args[++i].split(',').map(s => s.trim());
        break;
      case '--days':
      case '-d':
        config.days = parseInt(args[++i]);
        break;
      case '--limit':
      case '-l':
        config.limit = parseInt(args[++i]);
        break;
      case '--help':
      case '-h':
        console.log(`
Usage: npm run curate -- [options]

Options:
  -c, --categories <list>   Comma-separated list of categories (AI, ITSM, etc.)
  -k, --keywords <list>     Comma-separated list of custom keywords
  -d, --days <number>       Filter videos from last N days
  -l, --limit <number>      Maximum number of videos (default: 50)
  -h, --help                Show this help message

Examples:
  npm run curate -- --categories "AI,ITSM" --days 30
  npm run curate -- --keywords "now assist,automation" --limit 20
        `);
        process.exit(0);
    }
  }

  try {
    // Initialize services
    const youtubeService = new YouTubeService(
      process.env.YOUTUBE_API_KEY,
      process.env.CHANNEL_ID || 'UCc7xYVV_JMfM0c6PdUGIxag'
    );
    const contentFilter = new ContentFilter();

    console.log('📡 Fetching videos from ServiceNow Community channel...\n');

    // Fetch videos
    const videos = await youtubeService.fetchVideos(config.limit);
    console.log(`✓ Fetched ${videos.length} videos\n`);

    // Build filter criteria
    const filterCriteria = {
      categories: config.categories,
      keywords: config.keywords,
      limit: config.limit
    };

    if (config.days) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - config.days);
      filterCriteria.startDate = startDate;
    }

    // Apply filters
    console.log('🔍 Applying filters...');
    const filteredVideos = contentFilter.applyFilters(videos, filterCriteria);

    console.log(`\n✓ Found ${filteredVideos.length} videos matching criteria\n`);

    // Save results
    const outputDir = process.env.OUTPUT_DIR || './output';
    await fs.mkdir(outputDir, { recursive: true });

    const outputFile = `${outputDir}/curated_videos_${Date.now()}.json`;
    await fs.writeFile(outputFile, JSON.stringify(filteredVideos, null, 2));

    console.log(`✓ Results saved to: ${outputFile}\n`);

    // Display summary
    console.log('Video Summary:');
    filteredVideos.slice(0, 5).forEach((video, index) => {
      console.log(`\n${index + 1}. ${video.title}`);
      console.log(`   Published: ${new Date(video.publishedAt).toLocaleDateString()}`);
      console.log(`   Views: ${video.viewCount.toLocaleString()}`);
      console.log(`   URL: ${video.url}`);
    });

    if (filteredVideos.length > 5) {
      console.log(`\n... and ${filteredVideos.length - 5} more videos`);
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

main();
