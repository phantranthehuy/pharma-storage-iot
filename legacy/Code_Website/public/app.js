// ==================== APP.JS - MAIN APPLICATION LOGIC ====================

// ⚠️ IMPORTANT: Define API_BASE_URL first before any other code
const API_BASE_URL = '/api';

// Socket.IO Connection - Will be initialized when DOM is ready
let socket = null;
const REALTIME_ONLINE_THRESHOLD_SECONDS = 10;
const realtimeSensorState = {
    latestReadings: new Map(),
    deviceHeartbeat: new Map(),
    lastRawPayload: null,
    refreshTimer: null,
    statusTimer: null
};

const alertSystem = {
    alerts: [],
    maxAlerts: 100,
    listeners: []
};

function addAlert(type, title, message, data = null) {
    const alert = {
        id: Date.now(),
        type: type, // 'device_offline', 'sensor_threshold', 'sensor_error', etc.
        title,
        message,
        data,
        timestamp: new Date(),
        read: false
    };

    alertSystem.alerts.unshift(alert);
    if (alertSystem.alerts.length > alertSystem.maxAlerts) {
        alertSystem.alerts.pop();
    }

    localStorage.setItem('systemAlerts', JSON.stringify(alertSystem.alerts));

    alertSystem.listeners.forEach(callback => {
        if (typeof callback === 'function') {
            callback(alert);
        }
    });

    updateAlertBadge();
}

function subscribeToAlerts(callback) {
    if (typeof callback === 'function') {
        alertSystem.listeners.push(callback);
    }
}

function getUnreadAlerts() {
    return alertSystem.alerts.filter(a => !a.read);
}

function markAlertsAsRead() {
    alertSystem.alerts.forEach(a => a.read = true);
    localStorage.setItem('systemAlerts', JSON.stringify(alertSystem.alerts));
    updateAlertBadge();
}

function updateAlertBadge() {
    const badge = document.querySelector('.notification-badge');
    const unread = getUnreadAlerts().length;
    
    if (badge) {
        if (unread > 0) {
            badge.textContent = unread > 99 ? '99+' : unread;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }
}

function loadAlertsFromStorage() {
    try {
        const stored = localStorage.getItem('systemAlerts');
        if (stored) {
            const parsed = JSON.parse(stored);
            alertSystem.alerts = Array.isArray(parsed) ? parsed : [];
            alertSystem.alerts = alertSystem.alerts.map(a => ({
                ...a,
                timestamp: new Date(a.timestamp)
            }));
        }
    } catch (error) {
        console.warn('Không thể tải cảnh báo từ storage:', error);
    }
}

// Initialize socket when IO is available
function initializeSocket() {
    if (typeof io !== 'undefined' && !socket) {
        socket = io();
    }
}

// Preload SVG icons
function preloadIcons() {
    const icons = [
        'icons/dashboard.svg',
        'icons/devices.svg',
        'icons/sensors.svg',
        'icons/data.svg',
        'icons/reports.svg',
        'icons/settings.svg',
        'icons/user.svg',
        'icons/logout.svg'
    ];
    
    icons.forEach(iconPath => {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = iconPath;
        document.head.appendChild(link);
    });
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Initialize the application
 */
function initApp() {
    console.log('Application initialized');
    initializeSocket();
    preloadIcons();
    checkUserSession();
    setupEventListeners();
    setupWebSocket();
    loadAlertsFromStorage();
    updateAlertBadge();
    setupAlertsPanel();

    if (!realtimeSensorState.statusTimer) {
        realtimeSensorState.statusTimer = setInterval(() => {
            document.dispatchEvent(new CustomEvent('realtimeStatusTick'));
        }, 5000);
    }
}

/**
 * Check if user session exists
 */
function checkUserSession() {
    const userEmail = localStorage.getItem('userEmail');
    const currentPage = window.location.pathname;

    // If on dashboard pages and no user, redirect to login
    if (!userEmail && !currentPage.includes('login')) {
        console.log('No active session, redirecting to login');
        window.location.href = 'login.html';
    }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Add global keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);

    // Setup menu highlight based on current page
    highlightCurrentMenu();

    // Hook up global search box interactions when available
    initPageSearch();
}

/**
 * Handle keyboard shortcuts
 */
function handleKeyboardShortcuts(e) {
    // Ctrl+K or Cmd+K for search focus
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.focus();
        }
    }

    // Escape to close modals or search
    if (e.key === 'Escape') {
        const searchInput = document.querySelector('.search-input');
        if (searchInput === document.activeElement) {
            searchInput.blur();
        }
    }
}

/**
 * Highlight current menu item based on page
 */
function highlightCurrentMenu() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-link');
    const userProfile = document.querySelector('.user-profile');

    // Remove active class from all nav links
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // Handle user profile active state
    if (userProfile) {
        userProfile.classList.remove('active');
        if (currentPage === 'profile.html') {
            userProfile.classList.add('active');
        }
    }
}

/**
 * Toggle sidebar
 */
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.classList.toggle('collapsed');
        // Save preference
        localStorage.setItem('sidebarCollapsed', 
            sidebar.classList.contains('collapsed')
        );
    }
}

/**
 * Logout function
 */
function logout() {
    if (confirm('Bạn chắc chắn muốn đăng xuất?')) {
        localStorage.removeItem('userEmail');
        localStorage.removeItem('sidebarCollapsed');
        window.location.href = 'login.html';
    }
}

/**
 * Show notification
 */
function showNotification(message, type = 'info') {
    const notificationContainer = document.getElementById('notifications') || 
        createNotificationContainer();
    

    // Always show icon and text in a rounded box
    let icon = '';
    switch(type) {
        case 'success': icon = '✓'; break;
        case 'error': icon = '✕'; break;
        case 'warning': icon = '⚠'; break;
        case 'info': icon = 'ℹ'; break;
        default: icon = '';
    }
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notif-icon notif-icon-${type}">${icon}</div>
        <span class="notif-text">${message.replace(/^[✓✕⚠ℹ]\s*/, '')}</span>
    `;
    notificationContainer.appendChild(notification);
    setTimeout(() => {
        notification.classList.add('removing');
        setTimeout(() => {
            notification.remove();
        }, 350);
    }, 4000);
}

/**
 * Create notification container
 */
function createNotificationContainer() {
    const container = document.createElement('div');
    container.id = 'notifications';
    container.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        display: flex;
        flex-direction: column-reverse;
        align-items: flex-end;
        gap: 12px;
    `;
    document.body.appendChild(container);
    return container;
}

// ==================== WEBSOCKET FUNCTIONS ====================

/**
 * Setup WebSocket connection
 */
function setupWebSocket() {
    if (typeof io === 'undefined') {
        console.warn('Socket.IO not available');
        return;
    }

    if (!socket) {
        initializeSocket();
    }

    if (!socket) {
        console.warn('Socket.IO client could not be initialized');
        return;
    }

    socket.on('connect', () => {
        console.log('Connected to server');
        showNotification('Kết nối thành công', 'success');
    });

    socket.on('disconnect', () => {
        console.log('Disconnected from server');
        showNotification('Mất kết nối với server', 'warning');
    });

    socket.on('sensorData', (data) => {
        console.log('Received sensor data:', data);
        handleSensorData(data);
    });

    socket.on('sensorDataUpdate', (data) => {
        console.log('Received sensor data update:', data);
        handleSensorData(data);
    });

    socket.on('dataAdded', (data) => {
        console.log('New sensor data persisted:', data);
        handleSensorData(data);
    });

    socket.on('pumpStatusUpdate', (data) => {
        console.log('Received pumpStatusUpdate:', data);
        if (typeof updatePumpUIFromMQTT === 'function') {
            updatePumpUIFromMQTT(data);
        }
    });

    socket.on('pumpCommandSent', (data) => {
        console.log('Received pumpCommandSent:', data);
        const logEl = document.getElementById('pumpCmdLog');
        if (logEl) {
            logEl.innerHTML = `<span style="color: #2563eb; font-weight: 600;">📤 [${new Date(data.timestamp).toLocaleTimeString()}]</span> ${data.message}`;
        }
    });

    socket.on('systemAlert', (alert) => {
        console.log('Received systemAlert:', alert);
        if (typeof handleIncomingSystemAlert === 'function') {
            handleIncomingSystemAlert(alert);
        }
    });

    socket.on('error', (error) => {
        console.error('Socket error:', error);
        showNotification('Lỗi kết nối: ' + error, 'error');
    });
}

/**
 * Normalize incoming realtime sensor payload
 */
function normalizeRealtimeSensorRecords(payload) {
    if (payload === null || payload === undefined) {
        return [];
    }

    let workingPayload = payload;

    if (typeof payload === 'string') {
        const trimmed = payload.trim();
        if (!trimmed) {
            realtimeSensorState.lastRawPayload = '';
            return [];
        }

        try {
            workingPayload = JSON.parse(trimmed);
        } catch (error) {
            console.warn('Không thể parse dữ liệu cảm biến realtime:', error, payload);
            realtimeSensorState.lastRawPayload = trimmed;
            return [];
        }

        realtimeSensorState.lastRawPayload = trimmed;
    } else {
        realtimeSensorState.lastRawPayload = payload;
    }

    const candidates = Array.isArray(workingPayload) ? workingPayload : [workingPayload];

    return candidates
        .map(candidate => {
            if (!candidate || typeof candidate !== 'object') {
                return null;
            }

            const sensorId = candidate.sensor_id ?? candidate.sensorId ?? candidate.id ?? null;
            const value = candidate.value ?? candidate.reading ?? candidate.measurement ?? candidate.data ?? null;
            const unit = candidate.unit ?? candidate.units ?? null;
            const rawTimestamp = candidate.timestamp ?? candidate.time ?? Date.now();
            const timestampDate = new Date(rawTimestamp);
            const timestamp = Number.isNaN(timestampDate.getTime())
                ? new Date().toISOString()
                : timestampDate.toISOString();

            let derivedDevice = null;
            let derivedMetric = null;
            if (sensorId) {
                const parts = String(sensorId).split('_');
                if (parts.length > 1) {
                    derivedMetric = parts.pop();
                    derivedDevice = parts.join('_');
                }
            }

            const device = candidate.device ?? candidate.deviceName ?? derivedDevice;
            const metric = candidate.metric ?? candidate.metricName ?? derivedMetric;

            return {
                sensorId: sensorId !== null && sensorId !== undefined ? String(sensorId) : null,
                value,
                unit,
                timestamp,
                device: device !== undefined ? device : null,
                metric: metric !== undefined ? (metric ? String(metric).toUpperCase() : null) : null,
                source: candidate
            };
        })
        .filter(Boolean);
}

function requestDashboardRefresh(silent = true) {
    if (typeof loadDashboardStats !== 'function') {
        return;
    }

    if (realtimeSensorState.refreshTimer) {
        return;
    }

    realtimeSensorState.refreshTimer = setTimeout(() => {
        realtimeSensorState.refreshTimer = null;
        loadDashboardStats({ silent });
    }, 300);
}

/**
 * Handle incoming sensor data
 */
function handleSensorData(data) {
    const updates = normalizeRealtimeSensorRecords(data);

    if (!updates.length) {
        return;
    }

    console.log('Processing realtime sensor updates:', updates);

    updates.forEach(update => {
        if (!update.sensorId) {
            return;
        }

        const record = {
            sensorId: update.sensorId,
            value: update.value,
            unit: update.unit ?? null,
            timestamp: update.timestamp ?? new Date().toISOString(),
            device: update.device ?? null,
            metric: update.metric ?? null,
            source: update.source ?? null
        };

        realtimeSensorState.latestReadings.set(update.sensorId, record);

        if (record.device) {
            const deviceKey = String(record.device).toLowerCase();
            realtimeSensorState.deviceHeartbeat.set(deviceKey, {
                device: record.device,
                timestamp: record.timestamp,
                lastSensorId: record.sensorId,
                lastMetric: record.metric,
                value: record.value,
                unit: record.unit
            });
        }

        if (record.value !== null && record.value !== undefined) {
            // Ngưỡng có thể được kiểm tra tại đây trong tương lai.
        }
    });

    document.dispatchEvent(new CustomEvent('realtimeSensorData', {
        detail: {
            updates,
            raw: data
        }
    }));

    requestDashboardRefresh(true);
}

function getRealtimeSensorSnapshot() {
    return Array.from(realtimeSensorState.latestReadings.values()).map(record => ({
        sensorId: record.sensorId,
        value: record.value,
        unit: record.unit,
        timestamp: record.timestamp,
        device: record.device,
        metric: record.metric,
        source: record.source
    }));
}

function getDeviceHeartbeatSnapshot() {
    return Array.from(realtimeSensorState.deviceHeartbeat.values()).map(record => ({
        device: record.device,
        timestamp: record.timestamp,
        lastSensorId: record.lastSensorId,
        lastMetric: record.lastMetric,
        value: record.value,
        unit: record.unit
    }));
}

function getConnectionStatusInfo(timestamp, thresholdSeconds = REALTIME_ONLINE_THRESHOLD_SECONDS) {
    if (!timestamp) {
        return { status: 'offline', lastSeenSeconds: null };
    }

    const ts = new Date(timestamp);
    if (Number.isNaN(ts.getTime())) {
        return { status: 'offline', lastSeenSeconds: null };
    }

    const diffSeconds = (Date.now() - ts.getTime()) / 1000;

    if (diffSeconds <= thresholdSeconds) {
        return { status: 'online', lastSeenSeconds: diffSeconds };
    }

    return { status: 'offline', lastSeenSeconds: diffSeconds };
}

/**
 * Send message via WebSocket
 */
function sendMessage(message) {
    if (socket && socket.connected) {
        socket.emit('message', message);
    } else {
        console.warn('Socket not connected');
        showNotification('Không thể gửi - Chưa kết nối', 'warning');
    }
}

// ==================== API FUNCTIONS ====================

/**
 * Make API call
 */
async function apiCall(method, endpoint, data = null) {
    try {
        const fullURL = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
        
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
            }
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(fullURL, options);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        showNotification('Lỗi yêu cầu: ' + error.message, 'error');
        throw error;
    }
}

/**
 * GET request
 */
function apiGet(endpoint) {
    return apiCall('GET', endpoint);
}

/**
 * POST request
 */
function apiPost(endpoint, data) {
    return apiCall('POST', endpoint, data);
}

/**
 * PUT request
 */
function apiPut(endpoint, data) {
    return apiCall('PUT', endpoint, data);
}

/**
 * DELETE request
 */
function apiDelete(endpoint) {
    return apiCall('DELETE', endpoint);
}

// ==================== DEVICES API ====================

/**
 * Lấy danh sách tất cả devices
 */
async function fetchDevices() {
    try {
        const result = await apiGet('/devices');
        console.log('📋 Devices loaded:', result.data);
        return result.data || [];
    } catch (error) {
        console.error('Error fetching devices:', error);
        return [];
    }
}

/**
 * Lấy một device theo ID
 */
async function fetchDevice(id) {
    try {
        const result = await apiGet(`/devices/${id}`);
        return result.data;
    } catch (error) {
        console.error('Error fetching device:', error);
        return null;
    }
}

/**
 * Thêm device mới
 */
async function createDevice(deviceData) {
    try {
        const result = await apiPost('/devices', deviceData);
        if (result.success) {
            showNotification('Thiết bị đã được thêm', 'success');
            // Reload table
            setTimeout(() => {
                if (typeof loadDevices === 'function') {
                    loadDevices();
                }
            }, 500);
            return result;
        }
    } catch (error) {
        console.error('Error creating device:', error);
        showNotification('Lỗi khi thêm thiết bị', 'error');
    }
}

/**
 * Cập nhật device
 */
async function updateDevice(id, deviceData) {
    try {
        const result = await apiPut(`/devices/${id}`, deviceData);
        if (result.success) {
            showNotification('Thiết bị đã được cập nhật', 'success');
            // Reload table
            setTimeout(() => {
                if (typeof loadDevices === 'function') {
                    loadDevices();
                }
            }, 500);
            return result;
        }
    } catch (error) {
        console.error('Error updating device:', error);
        showNotification('Lỗi khi cập nhật thiết bị', 'error');
    }
}

/**
 * Xóa device
 */
async function deleteDevice(id) {
    try {
        if (confirm('Bạn chắc chắn muốn xóa thiết bị này?')) {
            const result = await apiDelete(`/devices/${id}`);
            if (result.success) {
                showNotification('Thiết bị đã được xóa', 'success');
                // Reload table
                setTimeout(() => {
                    if (typeof loadDevices === 'function') {
                        loadDevices();
                    }
                }, 500);
                return result;
            }
        }
    } catch (error) {
        console.error('Error deleting device:', error);
        showNotification('Lỗi khi xóa thiết bị', 'error');
    }
}

// ==================== SENSORS API ====================

/**
 * Lấy tất cả sensors
 */
async function fetchSensors() {
    try {
        const result = await apiGet('/sensors');
        console.log('📊 Sensors loaded:', result.data);
        return result.data || [];
    } catch (error) {
        console.error('Error fetching sensors:', error);
        return [];
    }
}

/**
 * Lấy sensors của một device
 */
async function fetchSensorsByDevice(deviceId) {
    try {
        const result = await apiGet(`/sensors/${deviceId}`);
        return result.data || [];
    } catch (error) {
        console.error('Error fetching sensors:', error);
        return [];
    }
}

/**
 * Thêm sensor mới
 */
async function createSensor(sensorData) {
    try {
        const result = await apiPost('/sensors', sensorData);
        if (result.success) {
            showNotification('Cảm biến đã được thêm', 'success');
            // Reload table
            setTimeout(() => {
                if (typeof loadSensors === 'function') {
                    loadSensors();
                }
            }, 500);
            return result;
        }
    } catch (error) {
        console.error('Error creating sensor:', error);
        showNotification('Lỗi khi thêm cảm biến', 'error');
    }
}

/**
 * Cập nhật sensor
 */
async function updateSensor(id, sensorData) {
    try {
        const result = await apiPut(`/sensors/${id}`, sensorData);
        if (result.success) {
            showNotification('Cảm biến đã được cập nhật', 'success');
            // Reload table
            setTimeout(() => {
                if (typeof loadSensors === 'function') {
                    loadSensors();
                }
            }, 500);
            return result;
        }
    } catch (error) {
        console.error('Error updating sensor:', error);
        showNotification('Lỗi khi cập nhật cảm biến', 'error');
    }
}

/**
 * Xóa sensor
 */
async function deleteSensor(id) {
    try {
        if (confirm('Bạn chắc chắn muốn xóa cảm biến này?')) {
            const result = await apiDelete(`/sensors/${id}`);
            if (result.success) {
                showNotification('Cảm biến đã được xóa', 'success');
                // Reload table
                setTimeout(() => {
                    if (typeof loadSensors === 'function') {
                        loadSensors();
                    }
                }, 500);
                return result;
            }
        }
    } catch (error) {
        console.error('Error deleting sensor:', error);
        showNotification('Lỗi khi xóa cảm biến', 'error');
    }
}

// ==================== SENSOR DATA API ====================

/**
 * Lấy dữ liệu cảm biến
 */
async function fetchSensorData(options = {}) {
    try {
        const { sensorId } = options;
        const params = new URLSearchParams();
        
        if (sensorId) params.append('sensorId', sensorId);
        
        const queryString = params.toString();
        const url = '/data' + (queryString ? '?' + queryString : '');
        
        const result = await apiGet(url);
        console.log('📈 Data loaded:', result.data);
        return result.data || [];
    } catch (error) {
        console.error('Error fetching data:', error);
        return [];
    }
}

/**
 * Thêm dữ liệu mới
 */
async function saveSensorData(sensorId, value) {
    try {
        const result = await apiPost('/data', {
            sensor_id: sensorId,
            value: value
        });
        if (result.success) {
            console.log('✅ Dữ liệu đã được lưu');
            return result;
        }
    } catch (error) {
        console.error('Error saving data:', error);
    }
}

// ==================== LOCAL STORAGE HELPERS ====================

/**
 * Save user preferences
 */
function savePreference(key, value) {
    localStorage.setItem(`pref_${key}`, JSON.stringify(value));
}

/**
 * Get user preferences
 */
function getPreference(key, defaultValue = null) {
    const value = localStorage.getItem(`pref_${key}`);
    return value ? JSON.parse(value) : defaultValue;
}

/**
 * Remove user preference
 */
function removePreference(key) {
    localStorage.removeItem(`pref_${key}`);
}

// ==================== DATE/TIME UTILITIES ====================

/**
 * Format date
 */
function formatDate(date, format = 'DD/MM/YYYY') {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');

    return format
        .replace('DD', day)
        .replace('MM', month)
        .replace('YYYY', year)
        .replace('HH', hours)
        .replace('mm', minutes);
}

/**
 * Get relative time (e.g., "2 hours ago")
 */
function getRelativeTime(date) {
    const now = new Date();
    const diff = now - new Date(date);
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'vừa xong';
    if (minutes < 60) return `${minutes} phút trước`;
    if (hours < 24) return `${hours} giờ trước`;
    if (days < 7) return `${days} ngày trước`;
    
    return formatDate(date);
}

// ==================== FORM VALIDATION ====================

/**
 * Validate email
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate phone number
 */
function isValidPhone(phone) {
    const phoneRegex = /^(\+84|0)\d{9,10}$/;
    return phoneRegex.test(phone);
}

/**
 * Validate password strength
 */
function getPasswordStrength(password) {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;
    
    return ['Yếu', 'Trung bình', 'Khá', 'Mạnh'][strength] || 'Rất yếu';
}

// ==================== DOM UTILITIES ====================

/**
 * Show element
 */
function showElement(selector) {
    const element = document.querySelector(selector);
    if (element) {
        element.style.display = '';
    }
}

/**
 * Hide element
 */
function hideElement(selector) {
    const element = document.querySelector(selector);
    if (element) {
        element.style.display = 'none';
    }
}

/**
 * Toggle element
 */
function toggleElement(selector) {
    const element = document.querySelector(selector);
    if (element) {
        if (element.style.display === 'none') {
            element.style.display = '';
        } else {
            element.style.display = 'none';
        }
    }
}

/**
 * Add/Remove class
 */
function addClass(selector, className) {
    const element = document.querySelector(selector);
    if (element) {
        element.classList.add(className);
    }
}

function removeClass(selector, className) {
    const element = document.querySelector(selector);
    if (element) {
        element.classList.remove(className);
    }
}

// ==================== GLOBAL SEARCH MANAGER ====================

const searchManager = {
    handlers: {},
    currentPage: null,
    input: null,
    button: null,
    lastQuery: '',
    highlightClass: 'search-hit-highlight',

    register(page, handler) {
        if (!page || typeof handler !== 'function') {
            return;
        }
        this.handlers[page] = handler;

        if (this.currentPage === page) {
            const result = handler(this.lastQuery || '');
            const hasResults = typeof result === 'boolean' ? result : true;
            this.updateInputState(Boolean(this.lastQuery) && !hasResults);
        }
    },

    run(query) {
        const sanitized = (query || '').trim();
        this.lastQuery = sanitized;

        if (!sanitized) {
            this.clearHighlights();
            this.updateInputState(false);
        }

        const handler = this.handlers[this.currentPage];

        if (typeof handler === 'function') {
            const result = handler(sanitized);
            const hasResults = typeof result === 'boolean' ? result : true;
            this.updateInputState(Boolean(sanitized) && !hasResults);
            return;
        }

        this.defaultSearch(sanitized);
    },

    defaultSearch(query) {
        this.clearHighlights();

        if (!query) {
            this.updateInputState(false);
            return;
        }

        const contentRoot = document.querySelector('.page-content') || document.body;
        const searchValue = query.toLowerCase();
        const candidates = Array.from(
            contentRoot.querySelectorAll('[data-search-text], h1, h2, h3, h4, h5, h6, p, td, th, li, span, strong, label')
        );

        let match = null;
        for (const candidate of candidates) {
            const rawText = candidate.getAttribute('data-search-text') || candidate.textContent || '';
            if (rawText && rawText.toLowerCase().includes(searchValue)) {
                match = candidate;
                break;
            }
        }

        if (match) {
            match.classList.add(this.highlightClass);
            match.scrollIntoView({ behavior: 'smooth', block: 'center' });
            this.updateInputState(false);
        } else {
            this.updateInputState(true);
        }
    },

    clearHighlights() {
        document.querySelectorAll(`.${this.highlightClass}`).forEach(element =>
            element.classList.remove(this.highlightClass)
        );
    },

    updateInputState(noResults) {
        if (!this.input) {
            return;
        }
        this.input.classList.toggle('search-no-results', Boolean(noResults));
    }
};

function registerSearchHandler(page, handler) {
    searchManager.register(page, handler);
}

function initPageSearch() {
    const searchBox = document.querySelector('.search-box');
    if (!searchBox) {
        return;
    }

    const searchInput = searchBox.querySelector('.search-input');
    if (!searchInput) {
        return;
    }

    const searchButton = searchBox.querySelector('.search-btn');
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    searchManager.currentPage = currentPage;
    searchManager.input = searchInput;
    searchManager.button = searchButton;

    const triggerSearch = () => {
        const query = searchInput.value.trim();
        searchManager.run(query);
    };

    let debounceTimer = null;
    searchInput.addEventListener('input', () => {
        if (debounceTimer) {
            clearTimeout(debounceTimer);
        }

        debounceTimer = setTimeout(() => {
            triggerSearch();
        }, 200);

        if (!searchInput.value.trim()) {
            searchManager.run('');
        }
    });

    searchInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            event.preventDefault();
            triggerSearch();
        } else if (event.key === 'Escape') {
            searchInput.value = '';
            searchManager.run('');
        }
    });

    if (searchButton) {
        searchButton.addEventListener('click', event => {
            event.preventDefault();
            triggerSearch();
        });
    }

    if (searchManager.handlers[currentPage]) {
        const handler = searchManager.handlers[currentPage];
        const result = handler(searchManager.lastQuery || '');
        const hasResults = typeof result === 'boolean' ? result : true;
        searchManager.updateInputState(Boolean(searchManager.lastQuery) && !hasResults);
    } else {
        searchManager.clearHighlights();
        searchManager.updateInputState(false);
    }
}

// ==================== ALERTS DROPDOWN PANEL MANAGEMENT ====================

/**
 * Toggle the alerts dropdown panel
 */
function toggleAlertsPanel() {
    const panel = document.getElementById('alertsPanel');
    if (!panel) return;
    
    const isOpen = panel.classList.contains('show');
    
    if (isOpen) {
        closeAlertsPanel();
    } else {
        openAlertsPanel();
    }
}

/**
 * Open the alerts dropdown panel
 */
function openAlertsPanel() {
    const panel = document.getElementById('alertsPanel');
    if (!panel) return;
    
    panel.classList.add('show');
    
    // Mark alerts as read when opening
    markAlertsAsRead();
    
    // Populate alerts list
    renderAlertsList();
}

/**
 * Close the alerts dropdown panel
 */
function closeAlertsPanel() {
    const panel = document.getElementById('alertsPanel');
    if (!panel) return;
    
    panel.classList.remove('show');
}

/**
 * Render all alerts in the dropdown panel
 */
function renderAlertsList() {
    const alertsList = document.getElementById('alertsList');
    if (!alertsList) return;
    
    if (alertSystem.alerts.length === 0) {
        alertsList.innerHTML = '<p style="text-align: center; color: #999; padding: 16px;">Chưa có thông báo nào</p>';
        return;
    }
    
    alertsList.innerHTML = alertSystem.alerts.map(alert => {
        const timeStr = getRelativeTime(alert.timestamp);
        const iconMap = {
            'device_offline': '⚠️',
            'sensor_threshold': '📊',
            'sensor_error': '❌',
            'sensor_normal': '✓',
            'WATER_BREACH': '🚨',
            'WATER_ALERT': '🚨',
            'WATER_RESTORED': '✅',
            'TEMP_THRESHOLD': '🌡️',
            'HUM_THRESHOLD': '💧'
        };
        const icon = iconMap[alert.type] || '⚠️';
        
        return `
            <div class="alert-item type-${alert.type}">
                <div class="alert-icon">${icon}</div>
                <div class="alert-content">
                    <p class="alert-title">${alert.title}</p>
                    <p class="alert-message">${alert.message}</p>
                </div>
                <div class="alert-time">${timeStr}</div>
            </div>
        `;
    }).join('');
}

/**
 * Get relative time string (e.g., "5 minutes ago")
 */
function getRelativeTime(timestamp) {
    const now = new Date();
    const diff = now - new Date(timestamp);
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Vừa xong';
    if (minutes < 60) return `${minutes}p`;
    if (hours < 24) return `${hours}h`;
    if (days < 7) return `${days}d`;
    
    return new Date(timestamp).toLocaleDateString('vi-VN');
}

/**
 * Setup alerts panel handlers
 */
function setupAlertsPanel() {
    const panel = document.getElementById('alertsPanel');
    if (!panel) return;
    
    // Close panel on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && panel.classList.contains('show')) {
            closeAlertsPanel();
        }
    });
    
    // Close panel on outside click
    document.addEventListener('click', (e) => {
        const notificationBtn = document.getElementById('notificationBtn');
        if (panel.classList.contains('show') && 
            !panel.contains(e.target) && 
            !notificationBtn?.contains(e.target)) {
            closeAlertsPanel();
        }
    });
    
    // Bind notification button to panel toggle
    const notificationBtn = document.getElementById('notificationBtn');
    if (notificationBtn) {
        notificationBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleAlertsPanel();
        });
    }
}

// ==================== PUMP CONTROL FUNCTIONS ====================

function updatePumpSliderLabel(val) {
    const label = document.getElementById('pumpSliderLabel');
    if (label) {
        const percent = Math.round((val * 100) / 255);
        label.textContent = `${val} / 255 (${percent}%)`;
    }
}

function setPumpPreset(val) {
    const slider = document.getElementById('pumpPwmSlider');
    if (slider) {
        slider.value = val;
        updatePumpSliderLabel(val);
    }
}

async function sendPumpCommand() {
    const slider = document.getElementById('pumpPwmSlider');
    const btn = document.getElementById('btnSendPumpCmd');
    const logEl = document.getElementById('pumpCmdLog');
    if (!slider || !btn) return;

    const duty = parseInt(slider.value);
    const percent = Math.round((duty * 100) / 255);
    btn.disabled = true;
    btn.textContent = '⏳ Đang truyền gói tin...';

    if (logEl) {
        logEl.innerHTML = `<span style="color: #ea580c; font-weight: 600;">⏳ Đang gửi gói tin MQTT [setPwm=${duty} (${percent}%)] tới ESP32...</span>`;
    }

    try {
        const response = await fetch('/api/pump/control', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ duty: duty })
        });
        const result = await response.json();

        if (result.success) {
            if (logEl) {
                logEl.innerHTML = `<span style="color: #16a34a; font-weight: 600;">✅ [Đã gửi gói tin]</span> ${result.message}`;
            }
            showNotification(`Đã truyền gói tin PWM=${duty} (${percent}%) xuống ESP32`, 'success');

            // Cập nhật trạng thái chờ nhận lệnh
            const ackStatus = document.getElementById('pumpAckStatus');
            const ackIcon = document.getElementById('pumpAckIcon');
            if (ackStatus && ackIcon) {
                ackIcon.textContent = '⏳';
                ackStatus.textContent = `Đã gửi gói tin (PWM=${duty}), đang chờ ESP32 phản hồi ACK...`;
                ackStatus.style.color = '#ea580c';
            }
        } else {
            if (logEl) {
                logEl.innerHTML = `<span style="color: #dc2626; font-weight: 600;">❌ Lỗi:</span> ${result.error || 'Gửi thất bại'}`;
            }
            showNotification(result.error || 'Gửi lệnh thất bại', 'error');
        }
    } catch (err) {
        console.error('Send pump command error:', err);
        if (logEl) {
            logEl.innerHTML = `<span style="color: #dc2626; font-weight: 600;">❌ Lỗi kết nối:</span> ${err.message}`;
        }
        showNotification('Lỗi kết nối tới Web Server: ' + err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = '🚀 Gửi Lệnh MQTT Về ESP32';
    }
}

function updatePumpUIFromMQTT(data) {
    const duty = data.pump_pwm !== undefined ? Math.round(data.pump_pwm) : 0;
    const percent = Math.round((duty * 100) / 255);

    // 1. Tình trạng bơm hiện tại
    const currentVal = document.getElementById('pumpCurrentVal');
    const stateBadge = document.getElementById('pumpStateBadge');
    const progressBar = document.getElementById('pumpProgressBar');

    if (currentVal) currentVal.textContent = `${duty} / 255 (${percent}%)`;
    if (progressBar) progressBar.style.width = `${percent}%`;
    if (stateBadge) {
        if (duty === 0) {
            stateBadge.textContent = 'Đang Tắt (0%)';
            stateBadge.style.background = '#e2e8f0';
            stateBadge.style.color = '#475569';
        } else if (duty < 128) {
            stateBadge.textContent = `Tốc Độ Thấp (${percent}%)`;
            stateBadge.style.background = '#dbeafe';
            stateBadge.style.color = '#1e40af';
        } else {
            stateBadge.textContent = `Tốc Độ Cao (${percent}%)`;
            stateBadge.style.background = '#dcfce7';
            stateBadge.style.color = '#166534';
        }
    }

    // 2. Tình trạng đã nhận lệnh từ website xuống chưa
    const ackIcon = document.getElementById('pumpAckIcon');
    const ackStatus = document.getElementById('pumpAckStatus');
    const ackTime = document.getElementById('pumpAckTime');

    if (ackIcon && ackStatus) {
        if (data.cmd_ack === 'OK') {
            ackIcon.textContent = '✅';
            ackStatus.textContent = `ESP32 đã nhận lệnh thành công (${data.cmd_status || 'Ack OK'})`;
            ackStatus.style.color = '#16a34a';
        } else {
            ackIcon.textContent = 'ℹ️';
            ackStatus.textContent = data.cmd_status || 'Đang kết nối bình thường';
            ackStatus.style.color = '#334155';
        }
    }
    if (ackTime) {
        const t = data.timestamp ? new Date(data.timestamp) : new Date();
        ackTime.textContent = `Thời gian ESP32 phản hồi: ${t.toLocaleTimeString()}`;
    }

    // 3. Tình trạng đã thay đổi thành công mực nước/công suất bơm chưa
    const changeIcon = document.getElementById('pumpChangeIcon');
    const changeStatus = document.getElementById('pumpChangeStatus');

    if (changeIcon && changeStatus) {
        changeIcon.textContent = '🎉';
        changeStatus.textContent = `ESP32 đã cập nhật thành công công suất máy bơm lên mức ${duty}/255 (${percent}%)`;
        changeStatus.style.color = '#16a34a';
    }
}

// ==================== SYSTEM ALERT HANDLERS ====================

function handleIncomingSystemAlert(alert) {
    if (!alert) return;

    // 1. Thêm vào hệ thống quản lý cảnh báo (alertSystem + storage + unread badge)
    addAlert(alert.type, alert.title, alert.message, alert.data || alert);

    // 2. Hiển thị thông báo Toast nổi (Slide-in Notification)
    let notifType = 'info';
    if (alert.level === 'danger' || alert.level === 'critical' || alert.type === 'WATER_BREACH' || alert.type === 'WATER_ALERT') {
        notifType = 'error';
    } else if (alert.level === 'warning' || (alert.type && alert.type.includes('THRESHOLD'))) {
        notifType = 'warning';
    } else if (alert.level === 'success' || alert.type === 'WATER_RESTORED') {
        notifType = 'success';
    }
    showNotification(`${alert.title}: ${alert.message}`, notifType);

    // 3. Hiển thị Banner Cảnh Báo Khẩn Cấp trên Dashboard (nếu đang ở trang Dashboard)
    updateDashboardAlertBanner(alert);

    // 4. Phát âm thanh cảnh báo âm bíp nhẹ nhàng (Web Audio API)
    playAlertSound(notifType);
}

function updateDashboardAlertBanner(alert) {
    const banner = document.getElementById('activeAlertBanner');
    const bannerTitle = document.getElementById('activeAlertTitle');
    const bannerMsg = document.getElementById('activeAlertMsg');
    const bannerTime = document.getElementById('activeAlertTime');
    if (!banner || !bannerTitle || !bannerMsg) return;

    if (alert.type === 'WATER_RESTORED') {
        banner.className = 'active-alert-banner alert-banner-success';
        bannerTitle.textContent = '✅ MỰC NƯỚC ĐÃ VỀ 0 - AN TOÀN';
        bannerMsg.textContent = alert.message;
        if (bannerTime) bannerTime.textContent = `Cập nhật lúc: ${new Date().toLocaleTimeString()}`;
        banner.style.display = 'flex';

        setTimeout(() => {
            if (banner.classList.contains('alert-banner-success')) {
                banner.style.display = 'none';
            }
        }, 15000);
        return;
    }

    if (alert.level === 'danger' || alert.type === 'WATER_BREACH' || alert.type === 'WATER_ALERT') {
        banner.className = 'active-alert-banner alert-banner-danger';
        bannerTitle.textContent = alert.title || '🚨 CẢNH BÁO NGUY HIỂM';
        bannerMsg.textContent = alert.message;
        if (bannerTime) bannerTime.textContent = `Phát hiện lúc: ${new Date().toLocaleTimeString()}`;
        banner.style.display = 'flex';
    } else if (alert.level === 'warning') {
        banner.className = 'active-alert-banner alert-banner-warning';
        bannerTitle.textContent = alert.title || '⚠️ CẢNH BÁO VƯỢT NGƯỠNG';
        bannerMsg.textContent = alert.message;
        if (bannerTime) bannerTime.textContent = `Phát hiện lúc: ${new Date().toLocaleTimeString()}`;
        banner.style.display = 'flex';
    }
}

function dismissAlertBanner() {
    const banner = document.getElementById('activeAlertBanner');
    if (banner) {
        banner.style.display = 'none';
    }
}

let sharedAudioCtx = null;

function getAudioContext() {
    if (!sharedAudioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
            sharedAudioCtx = new AudioCtx();
        }
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

// Tự động mở khóa AudioContext ngay khi người dùng click/chạm vào trang web
['click', 'keydown', 'touchstart'].forEach(eventType => {
    window.addEventListener(eventType, () => {
        getAudioContext();
    }, { once: false, passive: true });
});

function playAlertSound(type = 'error') {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;

        if (ctx.state === 'suspended') {
            ctx.resume();
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;

        if (type === 'error' || type === 'danger') {
            // Âm báo động nguy hiểm (2 nốt bíp dồn dập A5 -> A4)
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.setValueAtTime(440, now + 0.15);
            gain.gain.setValueAtTime(0.4, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
            console.log('🔊 [Alert Sound] Đã phát chuông báo động NGUY HIỂM (Danger Beep)');
        } else {
            // Âm cảnh báo vượt ngưỡng GSP (1 tiếng bíp tít rõ ràng 750Hz)
            osc.type = 'sine';
            osc.frequency.setValueAtTime(750, now);
            gain.gain.setValueAtTime(0.35, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
            console.log('🔊 [Alert Sound] Đã phát tiếng bíp CẢNH BÁO VƯỢT NGƯỠNG (Warning Beep)');
        }
    } catch (e) {
        console.warn('Audio playback restriction:', e.message);
    }
}

// Expose alert functions globally
window.handleIncomingSystemAlert = handleIncomingSystemAlert;
window.updateDashboardAlertBanner = updateDashboardAlertBanner;
window.dismissAlertBanner = dismissAlertBanner;
window.playAlertSound = playAlertSound;

// Expose pump functions globally
window.updatePumpSliderLabel = updatePumpSliderLabel;
window.setPumpPreset = setPumpPreset;
window.sendPumpCommand = sendPumpCommand;
window.updatePumpUIFromMQTT = updatePumpUIFromMQTT;

// ==================== INITIALIZATION ====================

// Expose helpers for inline scripts that register search handlers
window.registerSearchHandler = registerSearchHandler;

// Expose global functions for inline HTML onclick
window.toggleAlertsPanel = toggleAlertsPanel;
window.openAlertsPanel = openAlertsPanel;
window.closeAlertsPanel = closeAlertsPanel;
window.getRealtimeSensorSnapshot = getRealtimeSensorSnapshot;
window.getDeviceHeartbeatSnapshot = getDeviceHeartbeatSnapshot;
window.getConnectionStatusInfo = getConnectionStatusInfo;
window.REALTIME_ONLINE_THRESHOLD_SECONDS = REALTIME_ONLINE_THRESHOLD_SECONDS;

// Initialize app when DOM is ready AND Socket.IO is loaded
function startApp() {
    if (typeof io === 'undefined') {
        // Socket.IO not loaded yet, retry after 100ms
        setTimeout(startApp, 100);
        return;
    }
    initApp();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
} else {
    startApp();
}


