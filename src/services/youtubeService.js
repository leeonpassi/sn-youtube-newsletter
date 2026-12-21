import axios from 'axios';

class YouTubeService {
  constructor(apiKey, channelId) {
    this.apiKey = apiKey;
    this.channelId = channelId;
    this.baseURL = 'https://www.googleapis.com/youtube/v3';
  }

  /**
   * Fetch videos from the ServiceNow Community channel
   * @param {number} maxResults - Maximum number of videos to fetch
   * @param {string} order - Order by (date, viewCount, rating, relevance)
   * @returns {Promise<Array>} Array of video objects
   */
  async fetchVideos(maxResults = 50, order = 'date') {
    try {
      const response = await axios.get(`${this.baseURL}/search`, {
        timeout: 10000, maxRedirects: 0,
        params: {
          key: this.apiKey,
          channelId: this.channelId,
          part: 'snippet',
          order: order,
          maxResults: Math.min(50, Math.max(1, Number(maxResults) || 50)),
          type: 'video'
        }
      });

      // Fetch additional video details (statistics, duration)
      const videoIds = response.data.items.map(item => item.id.videoId).join(',');
      if (!videoIds) return [];
      const detailsResponse = await axios.get(`${this.baseURL}/videos`, {
        timeout: 10000, maxRedirects: 0,
        params: {
          key: this.apiKey,
          id: videoIds,
          part: 'snippet,statistics,contentDetails'
        }
      });

      return detailsResponse.data.items.map(video => ({
        id: video.id,
        title: video.snippet.title,
        description: video.snippet.description,
        publishedAt: video.snippet.publishedAt,
        thumbnailUrl: video.snippet.thumbnails.high?.url || video.snippet.thumbnails.default.url,
        url: `https://www.youtube.com/watch?v=${video.id}`,
        viewCount: parseInt(video.statistics.viewCount || 0),
        likeCount: parseInt(video.statistics.likeCount || 0),
        commentCount: parseInt(video.statistics.commentCount || 0),
        duration: video.contentDetails.duration,
        tags: video.snippet.tags || []
      }));
    } catch (error) {
      console.error('Error fetching YouTube videos:', error.message);
      throw error;
    }
  }

  /**
   * Filter videos by keywords in title and description
   * @param {Array} videos - Array of video objects
   * @param {Array<string>} keywords - Keywords to filter by
   * @returns {Array} Filtered videos
   */
  filterByKeywords(videos, keywords) {
    if (!keywords || keywords.length === 0) {
      return videos;
    }

    return videos.filter(video => {
      const searchText = `${video.title} ${video.description} ${video.tags.join(' ')}`.toLowerCase();
      return keywords.some(keyword => searchText.includes(keyword.toLowerCase()));
    });
  }

  /**
   * Get videos published within a date range
   * @param {Array} videos - Array of video objects
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Array} Filtered videos
   */
  filterByDateRange(videos, startDate, endDate) {
    return videos.filter(video => {
      const publishDate = new Date(video.publishedAt);
      return publishDate >= startDate && publishDate <= endDate;
    });
  }

  /**
   * Sort videos by various criteria
   * @param {Array} videos - Array of video objects
   * @param {string} sortBy - Sort criteria (views, likes, date, comments)
   * @param {string} order - Sort order (asc, desc)
   * @returns {Array} Sorted videos
   */
  sortVideos(videos, sortBy = 'date', order = 'desc') {
    const sortedVideos = [...videos];

    sortedVideos.sort((a, b) => {
      let compareValue = 0;

      switch (sortBy) {
        case 'views':
          compareValue = a.viewCount - b.viewCount;
          break;
        case 'likes':
          compareValue = a.likeCount - b.likeCount;
          break;
        case 'comments':
          compareValue = a.commentCount - b.commentCount;
          break;
        case 'date':
        default:
          compareValue = new Date(a.publishedAt) - new Date(b.publishedAt);
          break;
      }

      return order === 'desc' ? -compareValue : compareValue;
    });

    return sortedVideos;
  }
}

export default YouTubeService;
