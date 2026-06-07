// GitHub Language Color Map
const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  Python: '#3572a5',
  HTML: '#e34c26',
  CSS: '#563d7c',
  TypeScript: '#3178c6',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  Ruby: '#701516',
  PHP: '#4f5d95',
  Swift: '#f05138',
  Kotlin: '#A97BFF',
  Shell: '#89e051',
  Vue: '#41b883',
  React: '#61dafb',
  Angular: '#dd0031',
  Dart: '#00b4ab',
  Rust: '#dea584',
  Markdown: '#083fa1'
};

// Global App State
let allRepos = [];
let currentPage = 1;
let currentUsername = '';
let hasMorePages = false;
let isLoading = false;

// DOM Elements
const usernameInput = document.getElementById('username-input');
const btnFetch = document.getElementById('btn-fetch');
const dashboardSection = document.getElementById('dashboard-section');
const welcomeSection = document.getElementById('welcome-section');
const userAvatar = document.getElementById('user-avatar');
const userName = document.getElementById('user-name');
const userLink = document.getElementById('user-link');
const statTotalStars = document.getElementById('stat-total-stars');
const repoSearch = document.getElementById('repo-search');
const filterLanguage = document.getElementById('filter-language');
const sortRepos = document.getElementById('sort-repos');
const reposGrid = document.getElementById('repos-grid');
const btnLoadMore = document.getElementById('btn-load-more');
const loadingSpinner = document.getElementById('loading-spinner');

// Token Modal Elements
const btnTokenToggle = document.getElementById('btn-token-toggle');
const tokenModal = document.getElementById('token-modal');
const btnModalClose = document.getElementById('btn-modal-close');
const inputPat = document.getElementById('input-pat');
const btnSaveToken = document.getElementById('btn-save-token');
const btnClearToken = document.getElementById('btn-clear-token');

// Toast Notification
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const toastIcon = document.getElementById('toast-icon');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  // Load saved token from localStorage
  const savedToken = localStorage.getItem('gh_pat');
  if (savedToken) {
    inputPat.value = savedToken;
    btnTokenToggle.classList.add('active');
  }

  // Load last username from localStorage if available
  const savedUsername = localStorage.getItem('last_username');
  if (savedUsername) {
    usernameInput.value = savedUsername;
  }
});

// --- Event Listeners ---
btnFetch.addEventListener('click', startNewExplore);
usernameInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') startNewExplore();
});

btnLoadMore.addEventListener('click', fetchNextPage);

// Search & Filter listeners
repoSearch.addEventListener('input', filterAndRenderRepos);
filterLanguage.addEventListener('change', filterAndRenderRepos);
sortRepos.addEventListener('change', filterAndRenderRepos);

// Token Modal toggle
btnTokenToggle.addEventListener('click', () => tokenModal.classList.remove('hidden'));
btnModalClose.addEventListener('click', () => tokenModal.classList.add('hidden'));
tokenModal.addEventListener('click', (e) => {
  if (e.target === tokenModal) tokenModal.classList.add('hidden');
});

btnSaveToken.addEventListener('click', () => {
  const token = inputPat.value.trim();
  if (token) {
    localStorage.setItem('gh_pat', token);
    showToast('Token saved successfully!', 'success');
  } else {
    localStorage.removeItem('gh_pat');
    showToast('Token removed.', 'success');
  }
  tokenModal.classList.add('hidden');
});

btnClearToken.addEventListener('click', () => {
  inputPat.value = '';
  localStorage.removeItem('gh_pat');
  showToast('Token cleared.', 'success');
  tokenModal.classList.add('hidden');
});

// --- API Functions ---
async function startNewExplore() {
  const username = usernameInput.value.trim();
  if (!username) {
    showToast('Please enter a GitHub username', 'error');
    return;
  }

  // Save last username
  localStorage.setItem('last_username', username);

  currentUsername = username;
  currentPage = 1;
  allRepos = [];
  hasMorePages = false;
  
  // Reset UI components
  filterLanguage.innerHTML = '<option value="all">All Languages</option>';
  reposGrid.innerHTML = '';
  
  // Show spinner
  welcomeSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  loadingSpinner.classList.remove('hidden');
  btnLoadMore.classList.add('hidden');

  await fetchUserData(username);
  await fetchNextPage();
}

async function fetchUserData(username) {
  try {
    const headers = {};
    const pat = localStorage.getItem('gh_pat');
    if (pat) {
      headers['Authorization'] = `token ${pat}`;
    }

    const response = await fetch(`https://api.github.com/users/${username}`, { headers });
    if (!response.ok) {
      if (response.status === 404) throw new Error('User not found');
      throw new Error('Could not fetch user profile');
    }

    const data = await response.json();
    userAvatar.src = data.avatar_url;
    userName.textContent = data.name || data.login;
    userLink.href = data.html_url;
    userLink.innerHTML = `@${data.login} <i data-lucide="external-link" class="small-icon"></i>`;
    lucide.createIcons();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function fetchNextPage() {
  if (isLoading) return;
  isLoading = true;
  loadingSpinner.classList.remove('hidden');
  btnLoadMore.classList.add('hidden');

  try {
    const headers = {
      'Accept': 'application/vnd.github.v3+json'
    };
    const pat = localStorage.getItem('gh_pat');
    if (pat) {
      headers['Authorization'] = `token ${pat}`;
    }

    const response = await fetch(`https://api.github.com/users/${currentUsername}/starred?per_page=100&page=${currentPage}`, { headers });
    
    if (response.status === 403) {
      const rateLimitReset = response.headers.get('X-RateLimit-Reset');
      let resetMsg = '';
      if (rateLimitReset) {
        const resetTime = new Date(rateLimitReset * 1000).toLocaleTimeString();
        resetMsg = ` Resets at ${resetTime}.`;
      }
      throw new Error(`API rate limit exceeded.${resetMsg} Try adding a Personal Access Token.`);
    }

    if (!response.ok) {
      throw new Error('Failed to fetch starred repositories');
    }

    const repos = await response.json();
    
    // Check if there's a next page from the Link header
    const linkHeader = response.headers.get('Link');
    hasMorePages = linkHeader && linkHeader.includes('rel="next"');

    allRepos = [...allRepos, ...repos];
    currentPage++;

    updateStats();
    populateLanguages();
    filterAndRenderRepos();

    if (hasMorePages) {
      btnLoadMore.classList.remove('hidden');
    } else {
      btnLoadMore.classList.add('hidden');
    }
  } catch (error) {
    showToast(error.message, 'error');
    console.error(error);
  } finally {
    isLoading = false;
    loadingSpinner.classList.add('hidden');
  }
}

// --- Helper UI Functions ---
function updateStats() {
  statTotalStars.textContent = allRepos.length;
}

function populateLanguages() {
  const selectedLang = filterLanguage.value;
  const languages = new Set();
  
  allRepos.forEach(repo => {
    if (repo.language) {
      languages.add(repo.language);
    }
  });

  // Re-build dropdown with unique languages
  let options = '<option value="all">All Languages</option>';
  Array.from(languages).sort().forEach(lang => {
    options += `<option value="${lang}">${lang}</option>`;
  });
  
  filterLanguage.innerHTML = options;
  
  // Restore user selection if it still exists
  if (languages.has(selectedLang)) {
    filterLanguage.value = selectedLang;
  } else {
    filterLanguage.value = 'all';
  }
}

function filterAndRenderRepos() {
  const searchTerm = repoSearch.value.toLowerCase().trim();
  const selectedLang = filterLanguage.value;
  const sortBy = sortRepos.value;

  // Filter
  let filtered = allRepos.filter(repo => {
    const matchesSearch = repo.name.toLowerCase().includes(searchTerm) || 
                          (repo.description && repo.description.toLowerCase().includes(searchTerm));
    const matchesLanguage = selectedLang === 'all' || repo.language === selectedLang;
    return matchesSearch && matchesLanguage;
  });

  // Sort
  filtered.sort((a, b) => {
    switch (sortBy) {
      case 'stars-desc':
        return b.stargazers_count - a.stargazers_count;
      case 'stars-asc':
        return a.stargazers_count - b.stargazers_count;
      case 'forks-desc':
        return b.forks_count - a.forks_count;
      case 'name-asc':
        return a.name.localeCompare(b.name);
      case 'name-desc':
        return b.name.localeCompare(a.name);
      case 'updated-desc':
        return new Date(b.updated_at) - new Date(a.updated_at);
      default:
        return 0;
    }
  });

  renderGrid(filtered);
}

function renderGrid(repos) {
  reposGrid.innerHTML = '';

  if (repos.length === 0) {
    reposGrid.innerHTML = `
      <div class="welcome-card" style="grid-column: 1 / -1; margin: 2rem auto;">
        <i data-lucide="search-code" class="welcome-icon"></i>
        <h3>No Repositories Found</h3>
        <p>Try clearing your search filters or loading more repositories.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  repos.forEach(repo => {
    const card = document.createElement('div');
    card.className = 'repo-card';
    // Clickable card
    card.addEventListener('click', () => {
      window.open(repo.html_url, '_blank', 'noopener,noreferrer');
    });

    const langColor = LANGUAGE_COLORS[repo.language] || '#8b949e';
    const description = repo.description || 'No description provided.';

    card.innerHTML = `
      <div class="repo-header">
        <h3 class="repo-title">${repo.name}</h3>
        <i data-lucide="external-link" class="small-icon" style="color: var(--text-muted);"></i>
      </div>
      <p class="repo-description">${escapeHTML(description)}</p>
      <div class="repo-footer">
        <div class="repo-meta-left">
          <div class="repo-meta-item" title="Stars">
            <i data-lucide="star" style="fill: var(--accent-primary); stroke: var(--accent-primary);"></i>
            <span>${formatNumber(repo.stargazers_count)}</span>
          </div>
          <div class="repo-meta-item" title="Forks">
            <i data-lucide="git-fork"></i>
            <span>${formatNumber(repo.forks_count)}</span>
          </div>
        </div>
        ${repo.language ? `
          <div class="repo-language">
            <span class="lang-color" style="background-color: ${langColor}"></span>
            <span>${repo.language}</span>
          </div>
        ` : ''}
      </div>
    `;

    reposGrid.appendChild(card);
  });

  lucide.createIcons();
}

// --- Utilities ---
function formatNumber(num) {
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num;
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

function showToast(message, type = 'info') {
  toastMessage.textContent = message;
  toast.className = `toast ${type}`;
  
  // Set icon based on type
  if (type === 'error') {
    toastIcon.setAttribute('data-lucide', 'alert-circle');
  } else if (type === 'success') {
    toastIcon.setAttribute('data-lucide', 'check-circle');
  } else {
    toastIcon.setAttribute('data-lucide', 'info');
  }
  lucide.createIcons();

  toast.classList.remove('hidden');
  
  // Hide after 5 seconds
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 5000);
}
