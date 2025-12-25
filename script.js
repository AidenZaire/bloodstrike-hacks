// Supabase Configuration
const SUPABASE_URL = 'https://zcfnacannzahcrwxdkbd.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjZm5hY2FubnphaGNyd3hka2JkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY2ODYyMTcsImV4cCI6MjA4MjI2MjIxN30.7rQRMCQ9AXL8_xuLDT4vVmahE2YoaxtbgKyxyIOf9cI';

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// State Management
let currentUser = null;
let isAdmin = false;
let currentPage = 'home';
let currentView = 'grid';
let mods = [];
let pendingNotifications = 0;

// DOM Elements
const elements = {
    // Pages
    pages: document.querySelectorAll('.page'),
    navLinks: document.querySelectorAll('.nav-link'),
    
    // Auth
    authBtn: document.getElementById('authBtn'),
    authModal: document.getElementById('authModal'),
    loginForm: document.getElementById('loginForm'),
    signupForm: document.getElementById('signupForm'),
    userMenu: document.querySelector('.user-menu'),
    userAvatar: document.getElementById('userAvatar'),
    username: document.getElementById('username'),
    
    // Mod Store
    modsContainer: document.getElementById('mods-container'),
    searchInput: document.getElementById('searchInput'),
    viewButtons: document.querySelectorAll('.view-btn'),
    filters: {
        price: document.getElementById('priceFilter'),
        system: document.getElementById('systemFilter'),
        feature: document.getElementById('featureFilter'),
        sort: document.getElementById('sortFilter')
    },
    
    // Stats
    totalUsers: document.getElementById('totalUsers'),
    totalMods: document.getElementById('totalMods'),
    totalDownloads: document.getElementById('totalDownloads'),
    totalComments: document.getElementById('totalComments'),
    
    // Upload
    uploadForm: document.getElementById('uploadForm'),
    
    // Profile
    profileForm: document.getElementById('profileForm'),
    profileAvatar: document.getElementById('profileAvatar'),
    profileUsername: document.getElementById('profileUsername'),
    profileEmail: document.getElementById('profileEmail'),
    userMods: document.getElementById('userMods'),
    userDownloads: document.getElementById('userDownloads'),
    userComments: document.getElementById('userComments'),
    
    // Admin
    adminTabs: document.querySelectorAll('.admin-tab'),
    adminTabContents: document.querySelectorAll('.admin-tab-content'),
    
    // Support
    floatingSupport: document.getElementById('floatingSupport'),
    chatMessages: document.getElementById('chatMessages'),
    messageInput: document.getElementById('messageInput'),
    sendMessage: document.getElementById('sendMessage'),
    newMessageBtn: document.getElementById('newMessageBtn'),
    messageModal: document.getElementById('messageModal'),
    
    // Modals
    modModal: document.getElementById('modModal'),
    modModalClose: document.querySelector('.modal-close'),
    
    // Toast
    toast: document.getElementById('toast')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    checkAuthState();
    loadStats();
    loadMods();
    setupRealTime();
});

// Event Listeners
function initEventListeners() {
    // Navigation
    elements.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = e.target.closest('.nav-link').dataset.page;
            switchPage(page);
        });
    });
    
    // Mobile menu
    document.querySelector('.mobile-menu-btn').addEventListener('click', () => {
        document.querySelector('.nav-links').classList.toggle('active');
    });
    
    // Auth
    elements.authBtn.addEventListener('click', showAuthModal);
    document.querySelector('.btn-logout').addEventListener('click', handleLogout);
    
    // Auth forms
    elements.loginForm.addEventListener('submit', handleLogin);
    elements.signupForm.addEventListener('submit', handleSignup);
    
    // Auth modal tabs
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            const tabId = e.target.dataset.tab;
            switchAuthTab(tabId);
        });
    });
    
    // Mod store
    elements.searchInput.addEventListener('input', debounce(filterMods, 300));
    elements.viewButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const view = e.target.closest('.view-btn').dataset.view;
            switchView(view);
        });
    });
    
    // Filters
    Object.values(elements.filters).forEach(filter => {
        filter.addEventListener('change', filterMods);
    });
    
    // Upload form
    elements.uploadForm.addEventListener('submit', handleUpload);
    
    // Profile form
    elements.profileForm.addEventListener('submit', updateProfile);
    
    // Admin tabs
    elements.adminTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            const tabId = e.target.closest('.admin-tab').dataset.tab;
            switchAdminTab(tabId);
        });
    });
    
    // Support
    elements.floatingSupport.addEventListener('click', () => {
        switchPage('support');
    });
    
    elements.sendMessage.addEventListener('click', sendSupportMessage);
    elements.newMessageBtn.addEventListener('click', () => {
        showModal(elements.messageModal);
    });
    
    document.getElementById('newMessageForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const subject = document.getElementById('messageSubject').value;
        const body = document.getElementById('messageBody').value;
        sendNewMessage(subject, body);
    });
    
    // Modals
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.modal').forEach(modal => {
                modal.classList.remove('active');
            });
        });
    });
    
    // Click outside modal to close
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
    
    // Escape key to close modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal').forEach(modal => {
                modal.classList.remove('active');
            });
        }
    });
}

// Page Navigation
function switchPage(page) {
    // Hide all pages
    elements.pages.forEach(p => p.classList.remove('active'));
    elements.navLinks.forEach(l => l.classList.remove('active'));
    
    // Show target page
    document.getElementById(`${page}-page`).classList.add('active');
    document.querySelector(`[data-page="${page}"]`).classList.add('active');
    
    currentPage = page;
    
    // Hide mobile menu
    document.querySelector('.nav-links').classList.remove('active');
    
    // Page-specific initialization
    switch(page) {
        case 'home':
            loadMods();
            break;
        case 'profile':
            loadProfile();
            break;
        case 'management':
            if (isAdmin) {
                loadPendingMods();
                loadUsers();
            } else {
                showToast('Access denied. Admin only.', 'error');
                switchPage('home');
            }
            break;
        case 'support':
            loadMessages();
            break;
    }
}

// Authentication Functions
async function checkAuthState() {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (session) {
        currentUser = session.user;
        await checkAdminStatus();
        updateAuthUI();
        loadUserData();
        
        // Show admin nav if admin
        if (isAdmin) {
            document.querySelectorAll('.admin-only').forEach(el => {
                el.style.display = 'flex';
            });
        }
    } else {
        updateAuthUI();
    }
}

async function checkAdminStatus() {
    if (!currentUser) return false;
    
    const { data, error } = await supabase
        .from('users')
        .select('is_admin')
        .eq('id', currentUser.id)
        .single();
    
    isAdmin = data?.is_admin || false;
    return isAdmin;
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });
    
    if (error) {
        showToast(error.message, 'error');
    } else {
        currentUser = data.user;
        await checkAdminStatus();
        updateAuthUI();
        showToast('Logged in successfully!', 'success');
        elements.authModal.classList.remove('active');
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const email = document.getElementById('signupEmail').value;
    const username = document.getElementById('signupUsername').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }
    
    // Check if username exists
    const { data: existingUser } = await supabase
        .from('users')
        .select('username')
        .eq('username', username)
        .single();
    
    if (existingUser) {
        showToast('Username already taken', 'error');
        return;
    }
    
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                username
            }
        }
    });
    
    if (error) {
        showToast(error.message, 'error');
    } else {
        // Create user profile
        await supabase
            .from('users')
            .insert([{
                id: data.user.id,
                email: data.user.email,
                username,
                avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`
            }]);
        
        showToast('Account created successfully! Please check your email for verification.', 'success');
        switchAuthTab('login');
    }
}

async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
        showToast(error.message, 'error');
    } else {
        currentUser = null;
        isAdmin = false;
        updateAuthUI();
        showToast('Logged out successfully', 'success');
        switchPage('home');
    }
}

function updateAuthUI() {
    if (currentUser) {
        elements.authBtn.classList.add('hidden');
        elements.userMenu.classList.remove('hidden');
        elements.floatingSupport.classList.remove('hidden');
        elements.userAvatar.src = currentUser.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.email}`;
        elements.username.textContent = currentUser.user_metadata?.username || currentUser.email;
    } else {
        elements.authBtn.classList.remove('hidden');
        elements.userMenu.classList.add('hidden');
        elements.floatingSupport.classList.add('hidden');
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = 'none';
        });
    }
}

function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(`${tab}Form`).classList.add('active');
}

function showAuthModal() {
    showModal(elements.authModal);
    switchAuthTab('login');
}

// Mod Store Functions
async function loadMods() {
    elements.modsContainer.innerHTML = `
        <div class="loading-spinner">
            <div class="spinner"></div>
            <p>Loading mods...</p>
        </div>
    `;
    
    const { data, error } = await supabase
        .from('mods')
        .select(`
            *,
            author:users(username, avatar_url),
            comments(count)
        `)
        .eq('approved', true)
        .eq('expired', false);
    
    if (error) {
        showToast('Error loading mods', 'error');
        elements.modsContainer.innerHTML = '<p class="error">Failed to load mods. Please try again.</p>';
        return;
    }
    
    mods = data || [];
    renderMods();
}

function renderMods() {
    if (mods.length === 0) {
        elements.modsContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-box-open"></i>
                <h3>No mods found</h3>
                <p>Try adjusting your filters or check back later</p>
            </div>
        `;
        return;
    }
    
    const filteredMods = filterModsList();
    const sortedMods = sortMods(filteredMods);
    
    if (currentView === 'grid') {
        renderGridView(sortedMods);
    } else {
        renderListView(sortedMods);
    }
}

function filterModsList() {
    let filtered = [...mods];
    
    // Search filter
    const searchTerm = elements.searchInput.value.toLowerCase();
    if (searchTerm) {
        filtered = filtered.filter(mod => 
            mod.name.toLowerCase().includes(searchTerm) ||
            mod.description.toLowerCase().includes(searchTerm) ||
            mod.author?.username?.toLowerCase().includes(searchTerm)
        );
    }
    
    // Price filter
    const priceFilter = elements.filters.price.value;
    if (priceFilter !== 'all') {
        filtered = filtered.filter(mod => mod.price_type === priceFilter);
    }
    
    // System filter
    const systemFilter = elements.filters.system.value;
    if (systemFilter !== 'all') {
        filtered = filtered.filter(mod => mod.system_req === systemFilter);
    }
    
    // Feature filter
    const featureFilter = elements.filters.feature.value;
    if (featureFilter !== 'all') {
        filtered = filtered.filter(mod => 
            mod.features && mod.features.includes(featureFilter)
        );
    }
    
    return filtered;
}

function sortMods(modsList) {
    const sortBy = elements.filters.sort.value;
    
    switch(sortBy) {
        case 'newest':
            return modsList.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        case 'popular':
            return modsList.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
        case 'downloads':
            return modsList.sort((a, b) => (b.download_count || 0) - (a.download_count || 0));
        case 'rating':
            return modsList.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        default:
            return modsList;
    }
}

function renderGridView(modsList) {
    elements.modsContainer.className = 'mods-grid';
    elements.modsContainer.innerHTML = modsList.map(mod => createModCard(mod)).join('');
    
    // Add event listeners to mod cards
    document.querySelectorAll('.mod-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (!e.target.closest('.mod-actions')) {
                const modId = card.dataset.modId;
                showModDetails(modId);
            }
        });
    });
}

function renderListView(modsList) {
    elements.modsContainer.className = 'mods-grid list-view';
    elements.modsContainer.innerHTML = modsList.map(mod => createModCard(mod, true)).join('');
    
    // Add event listeners
    document.querySelectorAll('.mod-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (!e.target.closest('.mod-actions')) {
                const modId = card.dataset.modId;
                showModDetails(modId);
            }
        });
    });
}

function createModCard(mod, isList = false) {
    const isActive = !mod.expired && mod.key_valid;
    const daysLeft = mod.key_durability ? calculateDaysLeft(mod.created_at, mod.key_durability) : null;
    
    return `
        <div class="mod-card ${isList ? 'list-view' : ''}" data-mod-id="${mod.id}">
            <div class="mod-image">
                <span class="mod-status ${isActive ? 'active' : 'expired'}">
                    ${isActive ? 'Active' : 'Expired'}
                </span>
                ${daysLeft !== null ? `
                    <div class="durability-badge">
                        <i class="fas fa-clock"></i> ${daysLeft} days left
                    </div>
                ` : ''}
            </div>
            <div class="mod-content">
                <div class="mod-header">
                    <h3 class="mod-title">${mod.name}</h3>
                    <span class="mod-price ${mod.price_type === 'free' ? 'price-free' : 'price-paid'}">
                        ${mod.price_type === 'free' ? 'FREE' : 'PAID'}
                    </span>
                </div>
                <div class="mod-meta">
                    <span><i class="fas fa-user"></i> ${mod.author?.username || 'Unknown'}</span>
                    <span><i class="fas fa-laptop"></i> ${mod.system_req}</span>
                    <span><i class="fas fa-download"></i> ${mod.download_count || 0}</span>
                </div>
                <div class="mod-features-preview">
                    ${(mod.features || []).slice(0, 3).map(feature => `
                        <span class="feature-tag">${feature}</span>
                    `).join('')}
                    ${(mod.features || []).length > 3 ? `
                        <span class="feature-tag">+${(mod.features || []).length - 3}</span>
                    ` : ''}
                </div>
                <p class="mod-description">${mod.description.substring(0, 100)}...</p>
                <div class="mod-stats">
                    <span><i class="fas fa-star"></i> ${mod.rating?.toFixed(1) || 'N/A'}</span>
                    <span><i class="fas fa-comment"></i> ${mod.comments?.[0]?.count || 0}</span>
                    <span><i class="fas fa-calendar"></i> ${formatDate(mod.created_at)}</span>
                </div>
                <div class="mod-actions">
                    <button class="btn-primary btn-download" data-mod-id="${mod.id}">
                        <i class="fas fa-download"></i> Download
                    </button>
                    <button class="btn-secondary btn-details" data-mod-id="${mod.id}">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                </div>
            </div>
        </div>
    `;
}

function switchView(view) {
    currentView = view;
    elements.viewButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });
    renderMods();
}

function filterMods() {
    renderMods();
}

// Upload Functions
async function handleUpload(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showToast('Please login to upload mods', 'error');
        showAuthModal();
        return;
    }
    
    const features = Array.from(document.querySelectorAll('input[name="features"]:checked'))
        .map(input => input.value);
    
    const modData = {
        name: document.getElementById('modName').value,
        author_id: currentUser.id,
        download_link: document.getElementById('downloadLink').value,
        price_type: document.getElementById('priceType').value,
        mod_key: document.getElementById('modKey').value || null,
        key_durability: document.getElementById('keyDurability').value,
        system_req: document.querySelector('input[name="systemReq"]:checked').value,
        contact_info: {
            telegram: document.getElementById('telegram').value,
            whatsapp: document.getElementById('whatsapp').value,
            discord: document.getElementById('discord').value
        },
        features,
        description: document.getElementById('description').value,
        approved: false,
        expired: false,
        key_valid: true,
        download_count: 0,
        rating: 0
    };
    
    const { data, error } = await supabase
        .from('mods')
        .insert([modData]);
    
    if (error) {
        showToast('Error uploading mod: ' + error.message, 'error');
    } else {
        showToast('Mod submitted for approval!', 'success');
        elements.uploadForm.reset();
        
        // Notify admins
        await notifyAdmins('New mod pending approval', `${currentUser.user_metadata?.username} submitted a new mod: ${modData.name}`);
    }
}

// Profile Functions
async function loadProfile() {
    if (!currentUser) {
        showToast('Please login to view profile', 'error');
        switchPage('home');
        return;
    }
    
    const { data: userData, error } = await supabase
        .from('users')
        .select(`
            *,
            mods:mods(count),
            downloads:downloads(count),
            comments:comments(count)
        `)
        .eq('id', currentUser.id)
        .single();
    
    if (error) {
        showToast('Error loading profile', 'error');
        return;
    }
    
    elements.profileAvatar.src = userData.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userData.email}`;
    elements.profileUsername.textContent = userData.username || 'User';
    elements.profileEmail.textContent = userData.email;
    elements.userMods.textContent = userData.mods?.[0]?.count || 0;
    elements.userDownloads.textContent = userData.downloads?.[0]?.count || 0;
    elements.userComments.textContent = userData.comments?.[0]?.count || 0;
    
    // Pre-fill form
    document.getElementById('editUsername').value = userData.username || '';
    document.getElementById('editAvatar').value = userData.avatar_url || '';
    
    loadUserActivity();
}

async function updateProfile(e) {
    e.preventDefault();
    
    const username = document.getElementById('editUsername').value;
    const avatarUrl = document.getElementById('editAvatar').value;
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    const updates = {};
    
    if (username) {
        updates.username = username;
    }
    
    if (avatarUrl) {
        updates.avatar_url = avatarUrl;
    }
    
    if (newPassword) {
        if (newPassword !== confirmPassword) {
            showToast('Passwords do not match', 'error');
            return;
        }
        
        if (!currentPassword) {
            showToast('Please enter current password', 'error');
            return;
        }
        
        const { error } = await supabase.auth.updateUser({
            password: newPassword
        });
        
        if (error) {
            showToast('Error updating password: ' + error.message, 'error');
            return;
        }
    }
    
    if (Object.keys(updates).length > 0) {
        const { error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', currentUser.id);
        
        if (error) {
            showToast('Error updating profile: ' + error.message, 'error');
        } else {
            showToast('Profile updated successfully!', 'success');
            loadProfile();
            updateAuthUI();
        }
    }
    
    // Clear password fields
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';
}

async function loadUserActivity() {
    const { data: activity, error } = await supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false })
        .limit(10);
    
    const activityList = document.getElementById('userActivity');
    
    if (error || !activity || activity.length === 0) {
        activityList.innerHTML = `
            <div class="activity-item">
                <i class="fas fa-info-circle"></i>
                <p>No recent activity</p>
            </div>
        `;
        return;
    }
    
    activityList.innerHTML = activity.map(item => `
        <div class="activity-item">
            <i class="fas fa-${getActivityIcon(item.action)}"></i>
            <div>
                <p>${item.description}</p>
                <small>${formatDate(item.created_at)}</small>
            </div>
        </div>
    `).join('');
}

// Admin Functions
async function loadPendingMods() {
    const { data: pendingMods, error } = await supabase
        .from('mods')
        .select(`
            *,
            author:users(username)
        `)
        .eq('approved', false)
        .order('created_at', { ascending: false });
    
    const container = document.getElementById('pendingMods');
    
    if (error || !pendingMods || pendingMods.length === 0) {
        container.innerHTML = '<p class="empty">No pending mods</p>';
        return;
    }
    
    container.innerHTML = pendingMods.map(mod => `
        <div class="approval-item" data-mod-id="${mod.id}">
            <div>
                <h4>${mod.name}</h4>
                <p>By ${mod.author?.username || 'Unknown'} • ${formatDate(mod.created_at)}</p>
                <p class="mod-features">${(mod.features || []).join(', ')}</p>
            </div>
            <div class="approval-actions">
                <button class="btn-primary btn-approve" data-mod-id="${mod.id}">
                    <i class="fas fa-check"></i> Approve
                </button>
                <button class="btn-secondary btn-reject" data-mod-id="${mod.id}">
                    <i class="fas fa-times"></i> Reject
                </button>
                <button class="btn-secondary btn-preview" data-mod-id="${mod.id}">
                    <i class="fas fa-eye"></i> Preview
                </button>
            </div>
        </div>
    `).join('');
    
    // Add event listeners
    container.querySelectorAll('.btn-approve').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const modId = btn.dataset.modId;
            approveMod(modId);
        });
    });
    
    container.querySelectorAll('.btn-reject').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const modId = btn.dataset.modId;
            rejectMod(modId);
        });
    });
}

async function loadUsers() {
    const { data: users, error } = await supabase
        .from('users')
        .select(`
            *,
            mods:mods(count),
            last_login
        `)
        .order('created_at', { ascending: false });
    
    const tableBody = document.getElementById('usersTable');
    
    if (error || !users) {
        tableBody.innerHTML = '<tr><td colspan="6">Error loading users</td></tr>';
        return;
    }
    
    tableBody.innerHTML = users.map(user => `
        <tr>
            <td>
                <div class="user-cell">
                    <img src="${user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`}" 
                         alt="${user.username}" class="user-table-avatar">
                    ${user.username}
                    ${user.is_admin ? '<span class="admin-badge">Admin</span>' : ''}
                </div>
            </td>
            <td>${user.email}</td>
            <td>${user.is_admin ? 'Administrator' : 'User'}</td>
            <td>${user.mods?.[0]?.count || 0}</td>
            <td>${formatDate(user.created_at)}</td>
            <td>
                <button class="btn-secondary btn-sm" onclick="viewUser('${user.id}')">
                    <i class="fas fa-eye"></i>
                </button>
                ${!user.is_admin ? `
                    <button class="btn-secondary btn-sm" onclick="toggleAdmin('${user.id}', ${!user.is_admin})">
                        <i class="fas fa-shield-alt"></i>
                    </button>
                ` : ''}
            </td>
        </tr>
    `).join('');
}

async function approveMod(modId) {
    const { error } = await supabase
        .from('mods')
        .update({ approved: true })
        .eq('id', modId);
    
    if (error) {
        showToast('Error approving mod', 'error');
    } else {
        showToast('Mod approved successfully!', 'success');
        loadPendingMods();
        loadMods();
    }
}

async function rejectMod(modId) {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;
    
    const { error } = await supabase
        .from('mods')
        .update({ 
            approved: false,
            rejection_reason: reason
        })
        .eq('id', modId);
    
    if (error) {
        showToast('Error rejecting mod', 'error');
    } else {
        showToast('Mod rejected', 'success');
        loadPendingMods();
    }
}

function switchAdminTab(tabId) {
    elements.adminTabs.forEach(tab => tab.classList.remove('active'));
    elements.adminTabContents.forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    document.getElementById(tabId).classList.add('active');
}

// Support Functions
async function loadMessages() {
    if (!currentUser) return;
    
    const { data: messages, error } = await supabase
        .from('support_messages')
        .select('*')
        .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
        .order('created_at', { ascending: false });
    
    if (error || !messages || messages.length === 0) {
        elements.chatMessages.innerHTML = `
            <div class="empty-chat">
                <i class="fas fa-comment-slash"></i>
                <p>No messages yet. Start a conversation!</p>
            </div>
        `;
        return;
    }
    
    elements.chatMessages.innerHTML = messages.map(msg => `
        <div class="message ${msg.sender_id === currentUser.id ? 'sent' : 'received'}">
            <div class="message-header">
                <strong>${msg.subject}</strong>
                <small>${formatDate(msg.created_at)}</small>
            </div>
            <p>${msg.body}</p>
            ${msg.reply ? `
                <div class="message-reply">
                    <strong>Admin reply:</strong>
                    <p>${msg.reply}</p>
                </div>
            ` : ''}
        </div>
    `).join('');
}

async function sendSupportMessage() {
    if (!currentUser) {
        showToast('Please login to send messages', 'error');
        return;
    }
    
    const message = elements.messageInput.value.trim();
    if (!message) return;
    
    const { error } = await supabase
        .from('support_messages')
        .insert([{
            sender_id: currentUser.id,
            receiver_id: null, // Admin
            subject: 'Support Request',
            body: message,
            read: false
        }]);
    
    if (error) {
        showToast('Error sending message', 'error');
    } else {
        elements.messageInput.value = '';
        loadMessages();
        showToast('Message sent!', 'success');
    }
}

async function sendNewMessage(subject, body) {
    if (!currentUser) return;
    
    const { error } = await supabase
        .from('support_messages')
        .insert([{
            sender_id: currentUser.id,
            receiver_id: null,
            subject,
            body,
            read: false
        }]);
    
    if (error) {
        showToast('Error sending message', 'error');
    } else {
        elements.messageModal.classList.remove('active');
        loadMessages();
        showToast('Message sent!', 'success');
        document.getElementById('newMessageForm').reset();
    }
}

// Mod Details Modal
async function showModDetails(modId) {
    const { data: mod, error } = await supabase
        .from('mods')
        .select(`
            *,
            author:users(username, avatar_url),
            comments(
                *,
                user:users(username, avatar_url)
            )
        `)
        .eq('id', modId)
        .single();
    
    if (error || !mod) {
        showToast('Error loading mod details', 'error');
        return;
    }
    
    // Update modal content
    document.getElementById('modalModName').textContent = mod.name;
    document.getElementById('modalAuthor').textContent = mod.author?.username || 'Unknown';
    document.getElementById('modalPrice').textContent = mod.price_type === 'free' ? 'Free' : 'Paid';
    document.getElementById('modalPrice').className = `price-${mod.price_type}`;
    document.getElementById('modalSystem').textContent = mod.system_req;
    document.getElementById('modalDurability').textContent = 
        mod.key_durability === 'permanent' ? 'Permanent' : `${mod.key_durability} Days`;
    document.getElementById('modalDescription').textContent = mod.description;
    
    // Update features
    const featuresContainer = document.getElementById('modalFeatures');
    featuresContainer.innerHTML = (mod.features || []).map(feature => `
        <span class="feature-tag">${feature}</span>
    `).join('');
    
    // Update comments
    const commentsList = document.getElementById('commentsList');
    commentsList.innerHTML = (mod.comments || []).map(comment => `
        <div class="comment">
            <div class="comment-header">
                <span class="comment-author">${comment.user?.username || 'Anonymous'}</span>
                <span class="comment-date">${formatDate(comment.created_at)}</span>
            </div>
            <p>${comment.content}</p>
        </div>
    `).join('');
    
    // Set up download button
    const downloadBtn = document.querySelector('.btn-download');
    downloadBtn.onclick = () => handleDownload(mod.id, mod.download_link);
    
    // Set up copy key button
    const copyKeyBtn = document.getElementById('copyKeyBtn');
    if (mod.mod_key) {
        copyKeyBtn.style.display = 'inline-flex';
        copyKeyBtn.onclick = () => {
            navigator.clipboard.writeText(mod.mod_key);
            showToast('Key copied to clipboard!', 'success');
        };
    } else {
        copyKeyBtn.style.display = 'none';
    }
    
    // Set up comment form
    const postCommentBtn = document.getElementById('postComment');
    const commentInput = document.getElementById('commentInput');
    
    postCommentBtn.onclick = async () => {
        if (!currentUser) {
            showToast('Please login to comment', 'error');
            return;
        }
        
        const content = commentInput.value.trim();
        if (!content) return;
        
        const { error } = await supabase
            .from('comments')
            .insert([{
                mod_id: mod.id,
                user_id: currentUser.id,
                content
            }]);
        
        if (error) {
            showToast('Error posting comment', 'error');
        } else {
            commentInput.value = '';
            showModDetails(modId); // Reload comments
            showToast('Comment posted!', 'success');
        }
    };
    
    showModal(elements.modModal);
}

async function handleDownload(modId, downloadLink) {
    if (!currentUser) {
        showToast('Please login to download', 'error');
        showAuthModal();
        return;
    }
    
    // Increment download count
    const { error } = await supabase
        .from('mods')
        .update({ 
            download_count: supabase.raw('download_count + 1')
        })
        .eq('id', modId);
    
    if (error) {
        console.error('Error updating download count:', error);
    }
    
    // Record download in user's activity
    await supabase
        .from('downloads')
        .insert([{
            user_id: currentUser.id,
            mod_id: modId,
            downloaded_at: new Date().toISOString()
        }]);
    
    // Open download link
    window.open(downloadLink, '_blank');
    showToast('Download started!', 'success');
}

// Stats Functions
async function loadStats() {
    // Total users
    const { count: userCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });
    
    // Total mods
    const { count: modCount } = await supabase
        .from('mods')
        .select('*', { count: 'exact', head: true })
        .eq('approved', true);
    
    // Total downloads
    const { data: downloads } = await supabase
        .from('downloads')
        .select('id');
    
    // Total comments
    const { count: commentCount } = await supabase
        .from('comments')
        .select('*', { count: 'exact', head: true });
    
    elements.totalUsers.textContent = userCount || 0;
    elements.totalMods.textContent = modCount || 0;
    elements.totalDownloads.textContent = downloads?.length || 0;
    elements.totalComments.textContent = commentCount || 0;
}

// Utility Functions
function showModal(modal) {
    modal.classList.add('active');
}

function showToast(message, type = 'info') {
    const toast = elements.toast;
    toast.textContent = message;
    toast.className = `toast ${type}`;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
        return 'Today';
    } else if (days === 1) {
        return 'Yesterday';
    } else if (days < 7) {
        return `${days} days ago`;
    } else {
        return date.toLocaleDateString();
    }
}

function calculateDaysLeft(createdAt, durability) {
    if (durability === 'permanent') return null;
    
    const created = new Date(createdAt);
    const expiry = new Date(created);
    expiry.setDate(expiry.getDate() + parseInt(durability));
    
    const now = new Date();
    const diff = expiry - now;
    const daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    return Math.max(0, daysLeft);
}

function getActivityIcon(action) {
    const icons = {
        'upload': 'cloud-upload-alt',
        'download': 'download',
        'comment': 'comment',
        'login': 'sign-in-alt',
        'logout': 'sign-out-alt',
        'update': 'edit',
        'delete': 'trash'
    };
    
    return icons[action] || 'info-circle';
}

async function notifyAdmins(title, message) {
    // Send notification to all admins
    const { data: admins } = await supabase
        .from('users')
        .select('id')
        .eq('is_admin', true);
    
    if (!admins) return;
    
    admins.forEach(async (admin) => {
        await supabase
            .from('notifications')
            .insert([{
                user_id: admin.id,
                title,
                message,
                read: false
            }]);
    });
}

// Real-time Subscriptions
function setupRealTime() {
    // Mod updates
    supabase
        .channel('mods-channel')
        .on('postgres_changes', 
            { event: '*', schema: 'public', table: 'mods' },
            (payload) => {
                if (currentPage === 'home') {
                    loadMods();
                }
                if (currentPage === 'management') {
                    loadPendingMods();
                }
            }
        )
        .subscribe();
    
    // Support messages
    if (currentUser) {
        supabase
            .channel(`support-${currentUser.id}`)
            .on('postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'support_messages' },
                (payload) => {
                    if (payload.new.receiver_id === currentUser.id) {
                        pendingNotifications++;
                        updateNotificationBadge();
                        if (currentPage === 'support') {
                            loadMessages();
                        }
                    }
                }
            )
            .subscribe();
    }
}

function updateNotificationBadge() {
    const badge = document.querySelector('.notification-badge');
    if (pendingNotifications > 0) {
        badge.textContent = pendingNotifications;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}

// Global functions for admin operations
window.viewUser = async (userId) => {
    // Implementation for viewing user details
    showToast('View user functionality', 'info');
};

window.toggleAdmin = async (userId, makeAdmin) => {
    if (!confirm(`Are you sure you want to ${makeAdmin ? 'make' : 'remove'} this user as admin?`)) {
        return;
    }
    
    const { error } = await supabase
        .from('users')
        .update({ is_admin: makeAdmin })
        .eq('id', userId);
    
    if (error) {
        showToast('Error updating user role', 'error');
    } else {
        showToast(`User ${makeAdmin ? 'promoted to' : 'demoted from'} admin`, 'success');
        loadUsers();
    }
};

// Initialize service worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registered:', registration);
            })
            .catch(error => {
                console.log('ServiceWorker registration failed:', error);
            });
    });
}