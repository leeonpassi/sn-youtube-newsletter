/**
 * Content Filter Service
 * Manages filtering criteria and categories for ServiceNow YouTube content
 */

class ContentFilter {
  constructor() {
    // Predefined categories with associated keywords
    this.categories = {
      'AI': ['artificial intelligence', 'ai', 'machine learning', 'ml', 'generative ai', 'gen ai', 'chatgpt'],
      'Now Assist': ['now assist', 'nowassist', 'virtual agent', 'chatbot'],
      'ITSM': ['itsm', 'it service management', 'incident', 'problem', 'change management', 'service desk'],
      'ITOM': ['itom', 'it operations', 'discovery', 'service mapping', 'event management', 'cloud management'],
      'ITAM': ['itam', 'asset management', 'sam', 'software asset management', 'hardware asset'],
      'CSM': ['csm', 'customer service', 'case management', 'customer support'],
      'HR': ['hrsd', 'hr service delivery', 'employee', 'onboarding', 'lifecycle events'],
      'SecOps': ['secops', 'security operations', 'vulnerability', 'threat intelligence', 'grc'],
      'CMDB': ['cmdb', 'configuration management', 'ci', 'configuration item'],
      'Integration': ['integration hub', 'spoke', 'rest api', 'web service', 'middleware'],
      'Development': ['app engine', 'studio', 'flow designer', 'scripting', 'development', 'low code'],
      'Automation': ['automation', 'workflow', 'orchestration', 'flow', 'playbook'],
      'Reporting': ['reporting', 'dashboard', 'analytics', 'performance analytics', 'pa'],
      'Mobile': ['mobile', 'mobile app', 'agent mobile'],
      'Platform': ['platform', 'servicenow platform', 'tokyo', 'utah', 'vancouver', 'washington'],
      'Risk': ['risk', 'risk management', 'compliance', 'audit', 'policy'],
      'PPM': ['ppm', 'project', 'portfolio management', 'agile', 'demand'],
      'SPM': ['spm', 'strategic portfolio management'],
      'Field Service': ['field service', 'fsm', 'work order', 'dispatch']
    };
  }

  /**
   * Get all available categories
   * @returns {Array<string>} Array of category names
   */
  getCategories() {
    return Object.keys(this.categories);
  }

  /**
   * Get keywords for a specific category
   * @param {string} category - Category name
   * @returns {Array<string>} Array of keywords
   */
  getCategoryKeywords(category) {
    return this.categories[category] || [];
  }

  /**
   * Add a custom category with keywords
   * @param {string} categoryName - Name of the category
   * @param {Array<string>} keywords - Keywords for the category
   */
  addCustomCategory(categoryName, keywords) {
    this.categories[categoryName] = keywords;
  }

  /**
   * Filter videos by multiple categories
   * @param {Array} videos - Array of video objects
   * @param {Array<string>} selectedCategories - Categories to filter by
   * @returns {Object} Object with categorized videos
   */
  filterByCategories(videos, selectedCategories) {
    const result = {};

    selectedCategories.forEach(category => {
      const keywords = this.getCategoryKeywords(category);
      result[category] = videos.filter(video => {
        const searchText = `${video.title} ${video.description} ${(video.tags || []).join(' ')}`.toLowerCase();
        return keywords.some(keyword => searchText.includes(keyword.toLowerCase()));
      });
    });

    return result;
  }

  /**
   * Filter videos by custom keywords
   * @param {Array} videos - Array of video objects
   * @param {Array<string>} keywords - Custom keywords to filter by
   * @param {string} matchType - Match type ('any' or 'all')
   * @returns {Array} Filtered videos
   */
  filterByCustomKeywords(videos, keywords, matchType = 'any') {
    if (!keywords || keywords.length === 0) {
      return videos;
    }

    return videos.filter(video => {
      const searchText = `${video.title} ${video.description} ${(video.tags || []).join(' ')}`.toLowerCase();
      const normalizedKeywords = keywords.map(k => k.toLowerCase());

      if (matchType === 'all') {
        return normalizedKeywords.every(keyword => searchText.includes(keyword));
      } else {
        return normalizedKeywords.some(keyword => searchText.includes(keyword));
      }
    });
  }

  /**
   * Apply multiple filters to videos
   * @param {Array} videos - Array of video objects
   * @param {Object} filterCriteria - Filter criteria object
   * @returns {Array} Filtered videos
   */
  applyFilters(videos, filterCriteria) {
    let filteredVideos = [...videos];

    // Filter by categories
    if (filterCriteria.categories && filterCriteria.categories.length > 0) {
      const categorizedVideos = this.filterByCategories(filteredVideos, filterCriteria.categories);
      const allCategoryVideos = new Set();

      Object.values(categorizedVideos).forEach(categoryVideos => {
        categoryVideos.forEach(video => allCategoryVideos.add(video));
      });

      filteredVideos = Array.from(allCategoryVideos);
    }

    // Filter by custom keywords
    if (filterCriteria.keywords && filterCriteria.keywords.length > 0) {
      filteredVideos = this.filterByCustomKeywords(
        filteredVideos,
        filterCriteria.keywords,
        filterCriteria.matchType || 'any'
      );
    }

    // Filter by date range
    if (filterCriteria.startDate || filterCriteria.endDate) {
      filteredVideos = filteredVideos.filter(video => {
        const publishDate = new Date(video.publishedAt);
        const afterStart = !filterCriteria.startDate || publishDate >= new Date(filterCriteria.startDate);
        const beforeEnd = !filterCriteria.endDate || publishDate <= new Date(filterCriteria.endDate);
        return afterStart && beforeEnd;
      });
    }

    // Filter by minimum view count
    if (filterCriteria.minViews) {
      filteredVideos = filteredVideos.filter(video => video.viewCount >= filterCriteria.minViews);
    }

    // Limit results
    if (filterCriteria.limit) {
      filteredVideos = filteredVideos.slice(0, filterCriteria.limit);
    }

    return filteredVideos;
  }

  /**
   * Categorize a single video
   * @param {Object} video - Video object
   * @returns {Array<string>} Array of matching categories
   */
  categorizeVideo(video) {
    const matchingCategories = [];
    const searchText = `${video.title} ${video.description} ${(video.tags || []).join(' ')}`.toLowerCase();

    for (const [category, keywords] of Object.entries(this.categories)) {
      if (keywords.some(keyword => searchText.includes(keyword.toLowerCase()))) {
        matchingCategories.push(category);
      }
    }

    return matchingCategories;
  }
}

export default ContentFilter;
