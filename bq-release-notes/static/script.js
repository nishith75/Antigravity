document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let allUpdates = []; // Array of processed update items
    let activeFilters = {
        Feature: true,
        Change: true,
        Issue: true,
        Deprecation: true
    };
    let searchQuery = '';
    let currentSelectedUpdate = null;

    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const searchInput = document.getElementById('search-input');
    const notesTimeline = document.getElementById('notes-timeline');
    const statusContainer = document.getElementById('status-container');
    const statusText = document.getElementById('status-text');
    const emptyState = document.getElementById('empty-state');
    const lastSyncTimeSpan = document.getElementById('last-sync-time');
    const totalUpdatesSpan = document.getElementById('total-updates-count');

    // Filter Badges
    const countFeature = document.getElementById('count-feature');
    const countChange = document.getElementById('count-change');
    const countIssue = document.getElementById('count-issue');
    const countDeprecation = document.getElementById('count-deprecation');

    // Checkboxes
    const filterFeature = document.getElementById('filter-feature');
    const filterChange = document.getElementById('filter-change');
    const filterIssue = document.getElementById('filter-issue');
    const filterDeprecation = document.getElementById('filter-deprecation');

    // Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
    const postTweetBtn = document.getElementById('post-tweet-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounter = document.getElementById('char-counter');
    const charWarning = document.getElementById('char-warning');
    const modalUpdateType = document.getElementById('modal-update-type');
    const modalUpdateDate = document.getElementById('modal-update-date');
    const modalUpdateText = document.getElementById('modal-update-text');

    // Toast
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    // Helper: Show Toast
    function showToast(message, duration = 3000) {
        toastMessage.textContent = message;
        toast.classList.remove('hidden');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, duration);
    }

    // Helper: Parse XML Content to individual Updates
    function parseReleaseNoteEntries(entries) {
        const parsedUpdates = [];
        const parser = new DOMParser();

        entries.forEach(entry => {
            const date = entry.date;
            const link = entry.link;
            const rawContent = entry.content;

            if (!rawContent) return;

            // Parse HTML string
            const doc = parser.parseFromString(rawContent, 'text/html');
            const children = Array.from(doc.body.children);

            let currentType = 'Feature'; // Default fallback type
            let currentContentElements = [];

            children.forEach(child => {
                if (child.tagName === 'H3') {
                    // Save previous update if exists
                    if (currentContentElements.length > 0) {
                        parsedUpdates.push(createUpdateObject(date, link, currentType, currentContentElements));
                    }
                    // Determine new type
                    const h3Text = child.textContent.trim().toLowerCase();
                    if (h3Text.includes('feature')) {
                        currentType = 'Feature';
                    } else if (h3Text.includes('change')) {
                        currentType = 'Change';
                    } else if (h3Text.includes('issue') || h3Text.includes('fix')) {
                        currentType = 'Issue';
                    } else if (h3Text.includes('deprecat')) {
                        currentType = 'Deprecation';
                    } else {
                        currentType = 'Feature'; // Fallback
                    }
                    currentContentElements = [];
                } else {
                    currentContentElements.push(child.outerHTML);
                }
            });

            // Save last update of this entry
            if (currentContentElements.length > 0) {
                parsedUpdates.push(createUpdateObject(date, link, currentType, currentContentElements));
            }
        });

        return parsedUpdates;
    }

    function createUpdateObject(date, link, type, elements) {
        const htmlContent = elements.join('\n');
        
        // Strip tags for raw text summary
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        const textContent = tempDiv.textContent || tempDiv.innerText || '';

        // Generate a unique ID for the card
        const uniqueId = `update-${type.toLowerCase()}-${date.replace(/[^a-zA-Z0-9]/g, '')}-${Math.random().toString(36).substr(2, 5)}`;

        return {
            id: uniqueId,
            date: date,
            link: link,
            type: type,
            html: htmlContent,
            text: textContent.trim()
        };
    }

    // Fetch Release Notes
    async function fetchReleaseNotes() {
        // UI Loading State
        refreshIcon.classList.add('spinning');
        refreshBtn.disabled = true;
        statusContainer.classList.remove('hidden');
        notesTimeline.classList.add('hidden');
        emptyState.classList.add('hidden');

        try {
            const response = await fetch('/api/release-notes');
            const result = await response.json();

            if (result.success && result.data) {
                allUpdates = parseReleaseNoteEntries(result.data);
                
                // Update Last Sync
                const now = new Date();
                lastSyncTimeSpan.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                
                // Render
                updateStats();
                renderFeed();
                showToast('Release notes successfully refreshed!');
            } else {
                throw new Error(result.error || 'Failed to load updates');
            }
        } catch (error) {
            console.error('Error fetching release notes:', error);
            showToast(`Error: ${error.message}`);
            emptyState.classList.remove('hidden');
        } finally {
            refreshIcon.classList.remove('spinning');
            refreshBtn.disabled = false;
            statusContainer.classList.add('hidden');
        }
    }

    // Update Sidebar Filter Statistics
    function updateStats() {
        const counts = { Feature: 0, Change: 0, Issue: 0, Deprecation: 0 };
        allUpdates.forEach(item => {
            if (counts[item.type] !== undefined) {
                counts[item.type]++;
            }
        });

        countFeature.textContent = counts.Feature;
        countChange.textContent = counts.Change;
        countIssue.textContent = counts.Issue;
        countDeprecation.textContent = counts.Deprecation;
        totalUpdatesSpan.textContent = allUpdates.length;
    }

    // Render Timeline Feed based on filters and search
    function renderFeed() {
        notesTimeline.innerHTML = '';
        
        // Filter updates
        const filtered = allUpdates.filter(item => {
            // Check Type filter
            if (!activeFilters[item.type]) return false;
            
            // Check Search query
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const matchesText = item.text.toLowerCase().includes(query);
                const matchesDate = item.date.toLowerCase().includes(query);
                const matchesType = item.type.toLowerCase().includes(query);
                return matchesText || matchesDate || matchesType;
            }
            
            return true;
        });

        if (filtered.length === 0) {
            emptyState.classList.remove('hidden');
            notesTimeline.classList.add('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        notesTimeline.classList.remove('hidden');

        // Group by Date for timeline structure
        const groupedByDate = {};
        filtered.forEach(item => {
            if (!groupedByDate[item.date]) {
                groupedByDate[item.date] = [];
            }
            groupedByDate[item.date].push(item);
        });

        // Generate HTML structure
        for (const date in groupedByDate) {
            const dateGroup = document.createElement('div');
            dateGroup.className = 'timeline-group';

            const dateHeader = document.createElement('h2');
            dateHeader.className = 'group-date';
            dateHeader.textContent = date;
            dateGroup.appendChild(dateHeader);

            groupedByDate[date].forEach(item => {
                const card = document.createElement('div');
                card.className = `update-card card-${item.type.toLowerCase()}`;
                card.id = item.id;

                const badgeClass = `badge-${item.type.toLowerCase()}`;

                card.innerHTML = `
                    <div class="card-header">
                        <div class="card-header-left">
                            <span class="badge ${badgeClass}">${item.type}</span>
                        </div>
                        <div class="card-actions">
                            <button class="action-btn tweet-btn-icon" title="Tweet about this update" data-id="${item.id}">
                                <i class="fa-brands fa-x-twitter"></i>
                            </button>
                            <button class="action-btn copy-btn-icon" title="Copy text content" data-id="${item.id}">
                                <i class="fa-regular fa-copy"></i>
                            </button>
                        </div>
                    </div>
                    <div class="card-body">
                        ${item.html}
                    </div>
                `;
                dateGroup.appendChild(card);
            });

            notesTimeline.appendChild(dateGroup);
        }

        // Add event listeners to Tweet and Copy buttons
        document.querySelectorAll('.tweet-btn-icon').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.getAttribute('data-id');
                const update = allUpdates.find(u => u.id === id);
                if (update) openTweetComposer(update);
            });
        });

        document.querySelectorAll('.copy-btn-icon').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.getAttribute('data-id');
                const update = allUpdates.find(u => u.id === id);
                if (update) {
                    navigator.clipboard.writeText(update.text)
                        .then(() => showToast('Update text copied to clipboard!'))
                        .catch(err => console.error('Failed to copy: ', err));
                }
            });
        });
    }

    // Tweet Composer Modal Logic
    function openTweetComposer(update) {
        currentSelectedUpdate = update;
        
        // Setup details in modal
        modalUpdateType.className = `badge badge-${update.type.toLowerCase()}`;
        modalUpdateType.textContent = update.type;
        modalUpdateDate.textContent = update.date;
        
        // Truncate text preview for clean showing
        modalUpdateText.textContent = update.text.length > 180 ? update.text.substring(0, 180) + '...' : update.text;

        // Auto-generate tweet content
        const prefix = `BigQuery ${update.type} (${update.date}): "`;
        const suffix = `..."\n\nRead more: ${update.link} #BigQuery #GoogleCloud`;
        
        // Max space for the actual quote content
        const maxQuoteLength = 280 - prefix.length - suffix.length;
        
        let quote = update.text.replace(/\s+/g, ' ');
        if (quote.length > maxQuoteLength) {
            quote = quote.substring(0, maxQuoteLength - 3) + '...';
        }

        const tweetContent = `${prefix}${quote}"\n\nRead more: ${update.link} #BigQuery #GoogleCloud`;
        tweetTextarea.value = tweetContent;
        
        // Update counters
        updateCharCount();
        
        // Show Modal
        tweetModal.classList.remove('hidden');
        tweetTextarea.focus();
    }

    function closeTweetComposer() {
        tweetModal.classList.add('hidden');
        currentSelectedUpdate = null;
    }

    function updateCharCount() {
        const len = tweetTextarea.value.length;
        charCounter.textContent = len;
        
        if (len > 280) {
            charCounter.style.color = '#ef4444';
            charWarning.classList.remove('hidden');
            postTweetBtn.disabled = true;
            postTweetBtn.style.opacity = '0.5';
        } else {
            charCounter.style.color = 'var(--text-muted)';
            charWarning.classList.add('hidden');
            postTweetBtn.disabled = false;
            postTweetBtn.style.opacity = '1';
        }
    }

    // Share Tweet on Twitter/X Intent
    function postTweet() {
        const text = tweetTextarea.value;
        if (text.length > 280) {
            showToast('Tweet is too long!');
            return;
        }

        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        closeTweetComposer();
        showToast('Redirected to Twitter/X compose window!');
    }

    // Event Listeners
    refreshBtn.addEventListener('click', fetchReleaseNotes);

    // Filters event listeners
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderFeed();
    });

    filterFeature.addEventListener('change', (e) => {
        activeFilters.Feature = e.target.checked;
        renderFeed();
    });
    filterChange.addEventListener('change', (e) => {
        activeFilters.Change = e.target.checked;
        renderFeed();
    });
    filterIssue.addEventListener('change', (e) => {
        activeFilters.Issue = e.target.checked;
        renderFeed();
    });
    filterDeprecation.addEventListener('change', (e) => {
        activeFilters.Deprecation = e.target.checked;
        renderFeed();
    });

    // Modal Closing
    closeModalBtn.addEventListener('click', closeTweetComposer);
    cancelTweetBtn.addEventListener('click', closeTweetComposer);
    
    // Close modal if clicking outside the modal-card
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetComposer();
        }
    });

    // Character Counter
    tweetTextarea.addEventListener('input', updateCharCount);

    // Share action
    postTweetBtn.addEventListener('click', postTweet);

    // Initialize Page
    fetchReleaseNotes();
});
