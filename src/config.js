/**
 * Configuration Management
 * Handles application settings and user preferences
 */

import fs from 'fs/promises';
import path from 'path';

class ConfigManager {
  constructor(configPath = './config.json') {
    this.configPath = configPath;
    this.defaultConfig = {
      youtube: {
        apiKey: process.env.YOUTUBE_API_KEY || '',
        channelId: process.env.CHANNEL_ID || 'UCc7xYVV_JMfM0c6PdUGIxag',
        maxVideosPerFetch: parseInt(process.env.MAX_VIDEOS_PER_FETCH) || 50
      },
      servicenow: {
        instance: process.env.SERVICENOW_INSTANCE || '',
        username: process.env.SERVICENOW_USERNAME || '',
        password: process.env.SERVICENOW_PASSWORD || ''
      },
      output: {
        directory: process.env.OUTPUT_DIR || './output',
        kbDirectory: './output/kb',
        newsletterDirectory: './output/newsletters'
      },
      filters: {
        defaultCategories: ['AI', 'ITSM', 'Now Assist'],
        defaultDaysBack: 30,
        defaultLimit: 50
      },
      newsletter: {
        defaultTitle: 'ServiceNow Community Video Newsletter',
        includeStats: true,
        includeThumbnails: true
      },
      kb: {
        knowledgeBase: 'ServiceNow Community Videos',
        defaultWorkflowState: 'draft',
        articleType: 'external'
      }
    };
  }

  /**
   * Load configuration from file
   * @returns {Object} Configuration object
   */
  async load() {
    try {
      const data = await fs.readFile(this.configPath, 'utf-8');
      const config = JSON.parse(data);
      return { ...this.defaultConfig, ...config,
        youtube: {...this.defaultConfig.youtube, ...config.youtube, apiKey: process.env.YOUTUBE_API_KEY || ''},
        servicenow: this.defaultConfig.servicenow };
    } catch (error) {
      // If config file doesn't exist, return default config
      if (error.code === 'ENOENT') {
        return this.defaultConfig;
      }
      throw error;
    }
  }

  /**
   * Save configuration to file
   * @param {Object} config - Configuration object
   */
  async save(config) {
    try {
      const mergedConfig = JSON.parse(JSON.stringify({ ...this.defaultConfig, ...config }));
      for (const key of ['apiKey','password','username','instance']) {
        for (const group of ['youtube','servicenow']) {
          if (mergedConfig[group]) delete mergedConfig[group][key];
        }
      }
      await fs.writeFile(this.configPath, JSON.stringify(mergedConfig, null, 2));
      console.log(`Configuration saved to: ${this.configPath}`);
    } catch (error) {
      console.error('Error saving configuration:', error.message);
      throw error;
    }
  }

  /**
   * Update specific configuration values
   * @param {string} section - Configuration section (youtube, servicenow, etc.)
   * @param {Object} values - Values to update
   */
  async update(section, values) {
    try {
      const config = await this.load();
      if (!config[section]) {
        config[section] = {};
      }
      config[section] = { ...config[section], ...values };
      await this.save(config);
    } catch (error) {
      console.error('Error updating configuration:', error.message);
      throw error;
    }
  }

  /**
   * Get configuration value
   * @param {string} key - Configuration key (e.g., 'youtube.apiKey')
   * @returns {*} Configuration value
   */
  async get(key) {
    const config = await this.load();
    const keys = key.split('.');
    let value = config;
    for (const k of keys) {
      value = value[k];
      if (value === undefined) break;
    }
    return value;
  }

  /**
   * Validate configuration
   * @returns {Object} Validation result with errors
   */
  async validate() {
    const config = await this.load();
    const errors = [];

    // Validate YouTube API key
    if (!config.youtube.apiKey) {
      errors.push('YouTube API key is required');
    }

    // Validate channel ID
    if (!config.youtube.channelId) {
      errors.push('YouTube channel ID is required');
    }

    // Validate output directory
    if (!config.output.directory) {
      errors.push('Output directory is required');
    }

    return {
      valid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * Create default config file
   */
  async createDefault() {
    await this.save(this.defaultConfig);
    console.log('Default configuration file created');
  }

  /**
   * Reset configuration to defaults
   */
  async reset() {
    await this.save(this.defaultConfig);
    console.log('Configuration reset to defaults');
  }
}

export default ConfigManager;
