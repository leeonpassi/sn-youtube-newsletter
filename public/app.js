// Application State
let allVideos = [];
let filteredVideos = [];
let selectedCategories = [];
let availableCategories = [];

// API Base URL
const API_BASE = window.location.origin;

// DOM Elements
const elements = {
  apiStatus: document.getElementById('apiStatus'),
  fetchBtn: document.getElementById('fetchBtn'),
  maxVideos: document.getElementById('maxVideos'),
  fetchStatus: document.getElementById('fetchStatus'),
  filterSection: document.getElementById('filterSection'),
  categoriesContainer: document.getElementById('categoriesContainer'),
  keywords: document.getElementById('keywords'),
  daysBack: document.getElementById('daysBack'),
  minViews: document.getElementById('minViews'),
  filterBtn: document.getElementById('filterBtn'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  filterStatus: document.getElementById('filterStatus'),
  resultsSection: document.getElementById('resultsSection'),
  videosList: document.getElementById('videosList'),
  totalVideosCount: document.getElementById('totalVideosCount'),
  filteredVideosCount: document.getElementById('filteredVideosCount'),
  generateSection: document.getElementById('generateSection'),
  categoryName: document.getElementById('categoryName'),
  newsletterTitle: document.getElementById('newsletterTitle'),
  introduction: document.getElementById('introduction'),
  enhancedMode: document.getElementById('enhancedMode'),
  generateKBBtn: document.getElementById('generateKBBtn'),
  generateNewsletterBtn: document.getElementById('generateNewsletterBtn'),
  generateBothBtn: document.getElementById('generateBothBtn'),
  generateStatus: document.getElementById('generateStatus'),
  outputSection: document.getElementById('outputSection'),
  outputFiles: document.getElementById('outputFiles'),
  loadingOverlay: document.getElementById('loadingOverlay'),
  loadingText: document.getElementById('loadingText')
};

// Initialize
async function init() {
  await checkAPIStatus();
  await loadCategories();
  attachEventListeners();
}

// Check API Status
async function checkAPIStatus() {
  try {
    const response = await fetch(`${API_BASE}/api/health`);
    const data = await response.json();

    if (data.hasApiKey) {
      elements.apiStatus.textContent = '✅ API Connected';
      elements.apiStatus.className = 'api-status connected';
    } else {
      elements.apiStatus.textContent = '❌ API Key Missing';
      elements.apiStatus.className = 'api-status disconnected';
      showStatus(elements.fetchStatus, 'Please add YOUTUBE_API_KEY to your .env file', 'error');
      elements.fetchBtn.disabled = true;
    }
  } catch (error) {
    elements.apiStatus.textContent = '❌ Server Error';
    elements.apiStatus.className = 'api-status disconnected';
    showStatus(elements.fetchStatus, 'Cannot connect to server', 'error');
  }
}

// Load Categories
async function loadCategories() {
  try {
    const response = await fetch(`${API_BASE}/api/categories`);
    const data = await response.json();
    availableCategories = data.categories;
    renderCategories();
  } catch (error) {
    console.error('Error loading categories:', error.message);
  }
}

// Render Categories
function renderCategories() {
  elements.categoriesContainer.innerHTML = '';
  availableCategories.forEach(category => {
    const div = document.createElement('div');
    div.className = 'category-item';
    div.textContent = category;
    div.onclick = () => toggleCategory(category, div);
    elements.categoriesContainer.appendChild(div);
  });
}

// Toggle Category Selection
function toggleCategory(category, element) {
  if (selectedCategories.includes(category)) {
    selectedCategories = selectedCategories.filter(c => c !== category);
    element.classList.remove('selected');
  } else {
    selectedCategories.push(category);
    element.classList.add('selected');
  }
}

// Attach Event Listeners
function attachEventListeners() {
  elements.fetchBtn.addEventListener('click', fetchVideos);
  elements.filterBtn.addEventListener('click', applyFilters);
  elements.clearFiltersBtn.addEventListener('click', clearFilters);
  elements.generateKBBtn.addEventListener('click', () => generateOutput('kb'));
  elements.generateNewsletterBtn.addEventListener('click', () => generateOutput('newsletter'));
  elements.generateBothBtn.addEventListener('click', () => generateOutput('both'));
}

// Fetch Videos
async function fetchVideos() {
  const maxResults = parseInt(elements.maxVideos.value) || 50;

  showLoading('Fetching videos from YouTube...');
  elements.fetchBtn.disabled = true;

  try {
    const response = await fetch(`${API_BASE}/api/fetch-videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxResults })
    });

    const data = await response.json();

    if (data.success) {
      allVideos = data.videos;
      filteredVideos = [...allVideos];

      showStatus(elements.fetchStatus, `✅ Fetched ${data.count} videos successfully!`, 'success');
      elements.totalVideosCount.textContent = `${data.count} videos fetched`;

      // Show filter section
      elements.filterSection.style.display = 'block';

      // Apply initial "no filter" to show all videos
      displayVideos(filteredVideos);
      elements.resultsSection.style.display = 'block';
      elements.generateSection.style.display = 'block';
    } else {
      showStatus(elements.fetchStatus, `❌ ${data.error}`, 'error');
    }
  } catch (error) {
    showStatus(elements.fetchStatus, `❌ Error: ${error.message}`, 'error');
  } finally {
    hideLoading();
    elements.fetchBtn.disabled = false;
  }
}

// Apply Filters
async function applyFilters() {
  showLoading('Applying filters...');

  // Build filter criteria
  const filterCriteria = {
    categories: selectedCategories,
    keywords: elements.keywords.value ? elements.keywords.value.split(',').map(k => k.trim()) : [],
    limit: allVideos.length
  };

  // Add date filter
  if (elements.daysBack.value) {
    const days = parseInt(elements.daysBack.value);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    filterCriteria.startDate = startDate.toISOString();
  }

  // Add min views filter
  if (elements.minViews.value) {
    filterCriteria.minViews = parseInt(elements.minViews.value);
  }

  try {
    const response = await fetch(`${API_BASE}/api/filter-videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videos: allVideos,
        filterCriteria
      })
    });

    const data = await response.json();

    if (data.success) {
      filteredVideos = data.videos;
      displayVideos(filteredVideos);

      showStatus(elements.filterStatus, `✅ Found ${data.count} matching videos`, 'success');
      elements.filteredVideosCount.textContent = `${data.count} videos`;

      // Update category name if categories selected
      if (selectedCategories.length > 0) {
        elements.categoryName.value = selectedCategories.join('_');
      }
    } else {
      showStatus(elements.filterStatus, `❌ ${data.error}`, 'error');
    }
  } catch (error) {
    showStatus(elements.filterStatus, `❌ Error: ${error.message}`, 'error');
  } finally {
    hideLoading();
  }
}

// Clear Filters
function clearFilters() {
  // Reset form
  elements.keywords.value = '';
  elements.daysBack.value = '';
  elements.minViews.value = '';

  // Clear selected categories
  selectedCategories = [];
  document.querySelectorAll('.category-item').forEach(el => {
    el.classList.remove('selected');
  });

  // Show all videos
  filteredVideos = [...allVideos];
  displayVideos(filteredVideos);

  elements.filteredVideosCount.textContent = `${filteredVideos.length} videos`;
  showStatus(elements.filterStatus, 'Filters cleared', 'info');
}

// Display Videos
function displayVideos(videos) {
  elements.videosList.innerHTML = '';

  if (videos.length === 0) {
    elements.videosList.innerHTML = '<p style="text-align: center; color: #666;">No videos found matching your criteria.</p>';
    return;
  }

  videos.slice(0, 20).forEach(video => {
    const card = document.createElement('div');
    card.className = 'video-card';

    const publishDate = new Date(video.publishedAt).toLocaleDateString();

    card.innerHTML = `
      <img src="${escapeHtml(video.thumbnailUrl)}" alt="${escapeHtml(video.title)}" class="video-thumbnail" />
      <div class="video-info">
        <h3 class="video-title">${escapeHtml(video.title)}</h3>
        <div class="video-meta">
          <span>📅 ${publishDate}</span>
          <span>👁️ ${formatNumber(video.viewCount)}</span>
        </div>
        <p class="video-description">${escapeHtml(video.description.substring(0, 150))}...</p>
        <a href="${escapeHtml(video.url)}" target="_blank" class="video-link">Watch on YouTube →</a>
      </div>
    `;

    elements.videosList.appendChild(card);
  });

  if (videos.length > 20) {
    const moreText = document.createElement('p');
    moreText.style.textAlign = 'center';
    moreText.style.color = '#666';
    moreText.style.marginTop = '20px';
    moreText.textContent = `... and ${videos.length - 20} more videos`;
    elements.videosList.appendChild(moreText);
  }
}

// Generate Output
async function generateOutput(type) {
  if (filteredVideos.length === 0) {
    alert('No videos to generate output from. Please fetch and filter videos first.');
    return;
  }

  const category = elements.categoryName.value || 'General';
  const enhanced = elements.enhancedMode.checked;

  showLoading('Generating output files...');

  try {
    const results = [];

    // Generate KB Articles
    if (type === 'kb' || type === 'both') {
      const kbResponse = await fetch(`${API_BASE}/api/generate-kb`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videos: filteredVideos,
          category
        })
      });

      const kbData = await kbResponse.json();
      if (!kbData.success) throw Error('KB generation failed');
      if (kbData.success) {
        results.push({
          type: 'KB Articles',
          count: kbData.count,
          files: kbData.files
        });
      }
    }

    // Generate Newsletter
    if (type === 'newsletter' || type === 'both') {
      const newsletterResponse = await fetch(`${API_BASE}/api/generate-newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videos: filteredVideos,
          category,
          title: elements.newsletterTitle.value,
          introduction: elements.introduction.value,
          ai: document.getElementById("aiMode").checked,
          enhanced
        })
      });

      const newsletterData = await newsletterResponse.json();
      if (!newsletterData.success) throw Error('Newsletter generation failed');
      if (newsletterData.success) {
        results.push({
          type: newsletterData.editorial ? 'Newsletter · '+escapeHtml(newsletterData.editorial.mode) : 'Newsletter',
          count: newsletterData.videoCount,
          files: newsletterData.files
        });
      }
    }

    // Display results
    displayOutput(results);
    showStatus(elements.generateStatus, `✅ Generated successfully! Check output section below.`, 'success');
    elements.outputSection.style.display = 'block';

    // Scroll to output
    elements.outputSection.scrollIntoView({ behavior: 'smooth' });

  } catch (error) {
    showStatus(elements.generateStatus, `❌ Error: ${error.message}`, 'error');
  } finally {
    hideLoading();
  }
}

// Display Output
function displayOutput(results) {
  elements.outputFiles.innerHTML = '';

  results.forEach(result => {
    const outputDiv = document.createElement('div');
    outputDiv.className = 'output-file';

    let filesHTML = '';
    for (const [format, path] of Object.entries(result.files)) {
      filesHTML += `<p><strong>${format.toUpperCase()}:</strong></p>`;
      filesHTML += `<div class="file-path">${escapeHtml(path)}</div>`;
    }

    outputDiv.innerHTML = `
      <h3>${result.type}</h3>
      <p>Generated ${result.count} items</p>
      ${filesHTML}
    `;

    elements.outputFiles.appendChild(outputDiv);
  });
}

// Utility Functions
function showLoading(text) {
  elements.loadingText.textContent = text;
  elements.loadingOverlay.style.display = 'flex';
}

function hideLoading() {
  elements.loadingOverlay.style.display = 'none';
}

function showStatus(element, message, type) {
  element.textContent = message;
  element.className = `status-message ${type}`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
