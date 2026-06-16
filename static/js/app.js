/**
 * Antigravity Hub - Changelog Web Application Client Script
 * Features: AJAX updates, Marked Markdown rendering, Modal Editor with Live Preview, Toasts
 */

document.addEventListener('DOMContentLoaded', () => {
    // State Management
    let currentReleases = [];
    let activeVersion = null;

    // DOM Elements
    const btnRefresh = document.getElementById('btn-refresh');
    const btnExportCsv = document.getElementById('btn-export-csv');
    const spinnerSvg = document.getElementById('spinner-svg');
    const btnAddRelease = document.getElementById('btn-add-release');
    const searchInput = document.getElementById('search-input');
    const releasesList = document.getElementById('releases-list');
    
    // Main Display Elements
    const contentLoader = document.getElementById('content-loader');
    const emptyState = document.getElementById('empty-state');
    const releaseView = document.getElementById('release-notes-view');
    const releaseVersionBadge = document.getElementById('release-version');
    const releaseTitleHeading = document.getElementById('release-title');
    const releaseDate = document.getElementById('release-date');
    const releaseContent = document.getElementById('release-content');
    const btnCopyRaw = document.getElementById('btn-copy-raw');
    
    // Modal & Form Elements
    const modalRelease = document.getElementById('modal-release');
    const btnModalClose = document.getElementById('btn-modal-close');
    const btnModalCancel = document.getElementById('btn-modal-cancel');
    const formRelease = document.getElementById('form-release');
    const inputVersion = document.getElementById('input-version');
    const inputDate = document.getElementById('input-date');
    const inputContent = document.getElementById('input-content');
    const editorTabs = document.querySelectorAll('.editor-tab');
    const tabWrite = document.getElementById('editor-write-tab');
    const tabPreview = document.getElementById('editor-preview-tab');
    const previewBody = document.getElementById('editor-preview-body');
    const toastContainer = document.getElementById('toast-container');

    // Configure Marked Options
    if (typeof marked !== 'undefined') {
        marked.setOptions({
            breaks: true,
            gfm: true,
            headerIds: true,
            mangle: false
        });
    } else {
        console.error('Marked.js is not loaded! Markdown rendering will fallback to raw text.');
    }

    // ==========================================================================
    // Fetch and Load Releases
    // ==========================================================================

    async function fetchReleases(isSilent = false) {
        if (!isSilent) {
            // Animate spinner
            spinnerSvg.classList.add('spinning');
            // Show sidebar skeletons
            releasesList.innerHTML = `
                <div class="skeleton-list">
                    <div class="skeleton-item"></div>
                    <div class="skeleton-item"></div>
                    <div class="skeleton-item"></div>
                </div>
            `;
        }

        try {
            // Call API (using default 0.8s latency simulated in python app for demo visualization)
            const response = await fetch('/api/releases?delay=0.8');
            const data = await response.json();

            if (data.success) {
                currentReleases = data.releases;
                renderReleasesList(currentReleases);
                
                if (currentReleases.length > 0) {
                    // If no active version is set, or the active version no longer exists, load the latest one
                    const stillExists = currentReleases.some(r => r.version === activeVersion);
                    if (!activeVersion || !stillExists) {
                        loadRelease(currentReleases[0].version);
                    } else {
                        // Keep current active selected in UI
                        highlightActiveSidebarItem(activeVersion);
                    }
                } else {
                    showEmptyState();
                }
            } else {
                showToast(`Failed to load releases: ${data.error}`, 'error');
                releasesList.innerHTML = `<div class="placeholder-text" style="padding: 12px; color: var(--danger);">Error: ${data.error}</div>`;
            }
        } catch (error) {
            console.error('Fetch error:', error);
            showToast('Unable to connect to the backend server.', 'error');
            releasesList.innerHTML = `<div class="placeholder-text" style="padding: 12px; color: var(--danger);">Network error</div>`;
        } finally {
            spinnerSvg.classList.remove('spinning');
        }
    }

    async function loadRelease(version) {
        // Show loading state in content area
        contentLoader.classList.remove('hidden');
        
        try {
            const response = await fetch(`/api/releases/${encodeURIComponent(version)}?delay=0.4`);
            const data = await response.json();

            if (data.success) {
                activeVersion = data.version;
                
                // Fade out current content, change data, and fade in
                releaseView.classList.add('fade-out');
                
                setTimeout(() => {
                    // Set fields
                    releaseVersionBadge.textContent = data.version;
                    releaseTitleHeading.textContent = `Version ${data.version}`;
                    releaseDate.textContent = data.date;
                    
                    // Render Markdown to HTML
                    if (typeof marked !== 'undefined') {
                        releaseContent.innerHTML = marked.parse(data.content);
                    } else {
                        releaseContent.textContent = data.content;
                    }
                    
                    // Inject code copy buttons to code blocks
                    addCodeCopyButtons(releaseContent);
                    
                    // Store raw markdown content on the copy button
                    btnCopyRaw.dataset.markdown = data.content;

                    // Toggle visibility
                    emptyState.classList.add('hidden');
                    releaseView.classList.remove('hidden');
                    releaseView.classList.remove('fade-out');
                    
                    highlightActiveSidebarItem(data.version);
                }, 150);
                
            } else {
                showToast(`Failed to load release details: ${data.error}`, 'error');
            }
        } catch (error) {
            console.error('Load release error:', error);
            showToast('Failed to load release details.', 'error');
        } finally {
            // Let the transition run, then hide the loader
            setTimeout(() => {
                contentLoader.classList.add('hidden');
            }, 200);
        }
    }

    // ==========================================================================
    // UI Rendering & Interaction
    // ==========================================================================

    function renderReleasesList(releases) {
        if (releases.length === 0) {
            releasesList.innerHTML = `<div class="placeholder-text" style="padding: 16px;">No release notes found.</div>`;
            return;
        }

        releasesList.innerHTML = '';
        releases.forEach((release, index) => {
            const item = document.createElement('button');
            item.className = 'release-item';
            item.dataset.version = release.version;
            
            // Add custom badge to the latest release
            const latestBadgeHtml = index === 0 ? '<span class="release-item-badge">Latest</span>' : '';
            
            item.innerHTML = `
                <div class="release-item-header">
                    <span class="release-item-version">${release.version}</span>
                    ${latestBadgeHtml}
                </div>
                <div class="release-item-date">${release.date}</div>
                <button class="card-copy-btn" title="Copy Raw Markdown" data-version="${release.version}">
                    <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                </button>
            `;

            // Card-level copy to clipboard button handler
            const copyBtn = item.querySelector('.card-copy-btn');
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // Avoid choosing/opening the card
                const markdown = release.content || '';
                navigator.clipboard.writeText(markdown)
                    .then(() => {
                        showToast(`Version ${release.version} markdown copied!`, 'success');
                    })
                    .catch(err => {
                        console.error('Card copy error:', err);
                        showToast('Failed to copy markdown.', 'error');
                    });
            });

            item.addEventListener('click', () => {
                if (activeVersion !== release.version) {
                    loadRelease(release.version);
                }
            });

            releasesList.appendChild(item);
        });

        // Filter releases lists based on current search input value (if any)
        filterReleases(searchInput.value);
    }

    function highlightActiveSidebarItem(version) {
        document.querySelectorAll('.release-item').forEach(item => {
            if (item.dataset.version === version) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    function showEmptyState() {
        releaseView.classList.add('hidden');
        emptyState.classList.remove('hidden');
    }

    // Helper to dynamically inject code copy buttons inside pre/code blocks
    function addCodeCopyButtons(container) {
        const preBlocks = container.querySelectorAll('pre');
        preBlocks.forEach(pre => {
            if (pre.querySelector('.code-copy-btn')) return;
            
            const codeBlock = pre.querySelector('code');
            if (!codeBlock) return;
            
            const copyBtn = document.createElement('button');
            copyBtn.className = 'code-copy-btn';
            copyBtn.title = 'Copy code block';
            copyBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
            `;
            
            copyBtn.addEventListener('click', () => {
                const codeText = codeBlock.textContent;
                navigator.clipboard.writeText(codeText)
                    .then(() => {
                        // Change icon to green checkmark momentarily
                        copyBtn.innerHTML = `
                            <svg viewBox="0 0 24 24" width="14" height="14" stroke="var(--success)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        `;
                        copyBtn.title = 'Copied!';
                        showToast('Code block copied to clipboard!', 'success');
                        
                        setTimeout(() => {
                            copyBtn.innerHTML = `
                                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                </svg>
                            `;
                            copyBtn.title = 'Copy code block';
                        }, 1500);
                    })
                    .catch(err => {
                        console.error('Failed to copy code block:', err);
                        showToast('Failed to copy code.', 'error');
                    });
            });
            
            pre.appendChild(copyBtn);
        });
    }

    // Filter/Search Release List
    function filterReleases(query) {
        const cleanedQuery = query.toLowerCase().trim();
        const items = document.querySelectorAll('.release-item');
        
        items.forEach(item => {
            const version = item.dataset.version.toLowerCase();
            const date = item.querySelector('.release-item-date').textContent.toLowerCase();
            
            if (version.includes(cleanedQuery) || date.includes(cleanedQuery)) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    }

    searchInput.addEventListener('input', (e) => {
        filterReleases(e.target.value);
    });

    btnRefresh.addEventListener('click', () => {
        fetchReleases(false);
        showToast('Refreshing release notes database...', 'info');
    });

    btnExportCsv.addEventListener('click', () => {
        window.location.href = '/api/export/csv';
        showToast('Exporting changelog data to CSV...', 'success');
    });

    // Copy Raw Markdown
    btnCopyRaw.addEventListener('click', () => {
        const markdown = btnCopyRaw.dataset.markdown;
        if (!markdown) return;

        navigator.clipboard.writeText(markdown)
            .then(() => {
                showToast('Raw Markdown copied to clipboard!', 'success');
            })
            .catch(err => {
                console.error('Clipboard error:', err);
                showToast('Failed to copy to clipboard.', 'error');
            });
    });

    // ==========================================================================
    // Modal & Editor Operations
    // ==========================================================================

    function openModal() {
        // Reset form
        formRelease.reset();
        activeTab('write');
        
        // Populate default date with current date in human-friendly format
        const today = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        inputDate.placeholder = today.toLocaleDateString('en-US', options);

        modalRelease.classList.remove('hidden');
        inputVersion.focus();
    }

    function closeModal() {
        modalRelease.classList.add('hidden');
    }

    function activeTab(tabName) {
        editorTabs.forEach(tab => {
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active');
            } else {
                tab.classList.remove('active');
            }
        });

        if (tabName === 'write') {
            tabWrite.classList.add('active');
            tabPreview.classList.remove('active');
        } else {
            tabWrite.classList.remove('active');
            tabPreview.classList.add('active');
            
            // Build live preview
            const markdownVal = inputContent.value.trim();
            if (markdownVal) {
                if (typeof marked !== 'undefined') {
                    previewBody.innerHTML = marked.parse(markdownVal);
                    addCodeCopyButtons(previewBody);
                } else {
                    previewBody.textContent = markdownVal;
                }
            } else {
                previewBody.innerHTML = '<p class="placeholder-text">Nothing to preview yet. Write some markdown first!</p>';
            }
        }
    }

    btnAddRelease.addEventListener('click', openModal);
    btnModalClose.addEventListener('click', closeModal);
    btnModalCancel.addEventListener('click', closeModal);

    // Modal click out to close
    modalRelease.addEventListener('click', (e) => {
        if (e.target === modalRelease) {
            closeModal();
        }
    });

    // Tab Toggle handlers
    editorTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            activeTab(tab.dataset.tab);
        });
    });

    // Form Submission
    formRelease.addEventListener('submit', async (e) => {
        e.preventDefault();

        const version = inputVersion.value.trim();
        const date = inputDate.value.trim();
        const content = inputContent.value.trim();

        if (!version || !content) {
            showToast('Version tag and release content are required.', 'error');
            return;
        }

        // Disable submit button state
        const btnSubmit = document.getElementById('btn-modal-submit');
        const originalText = btnSubmit.innerHTML;
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<span>Saving...</span>';

        try {
            const response = await fetch('/api/releases', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ version, date, content })
            });

            const data = await response.json();

            if (data.success) {
                showToast(`Release ${version} saved successfully!`, 'success');
                closeModal();
                activeVersion = version; // Auto select the new release
                await fetchReleases(true); // Silent reload releases list
                await loadRelease(version); // Load details
            } else {
                showToast(`Failed to save release: ${data.error}`, 'error');
            }
        } catch (error) {
            console.error('Post release error:', error);
            showToast('Failed to save release due to network error.', 'error');
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = originalText;
        }
    });

    // ==========================================================================
    // Toast Notification Utility
    // ==========================================================================

    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconSvg = '';
        if (type === 'success') {
            iconSvg = `
                <svg class="toast-icon toast-icon-success" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            `;
        } else if (type === 'error') {
            iconSvg = `
                <svg class="toast-icon toast-icon-error" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
            `;
        } else {
            iconSvg = `
                <svg class="toast-icon toast-icon-info" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
            `;
        }

        toast.innerHTML = `
            <div class="toast-icon">${iconSvg}</div>
            <div class="toast-message">${message}</div>
        `;

        toastContainer.appendChild(toast);
        
        // Trigger reflow & show
        setTimeout(() => toast.classList.add('show'), 10);

        // Remove after 4 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 4000);
    }

    // Initialize App
    fetchReleases(false);
});
