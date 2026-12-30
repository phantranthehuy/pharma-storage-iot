(function() {
    // ==================== STATE MANAGEMENT ====================
    let currentEditId = null;
    let devicesCache = [];
    let deviceSearchQuery = '';
    let deviceSocketListenersBound = false;
    const ONLINE_THRESHOLD_SECONDS = window.REALTIME_ONLINE_THRESHOLD_SECONDS || 10;
    let heartbeatLookup = new Map();

    // ==================== DOM ELEMENTS ====================
    const elements = {
        devicesTableBody: document.getElementById('devicesTableBody'),
        deviceModal: document.getElementById('deviceModal'),
        modalTitle: document.getElementById('modalTitle'),
        deviceForm: document.getElementById('deviceForm'),
        deviceName: document.getElementById('deviceName'),
        deviceType: document.getElementById('deviceType'),
        deviceStatus: document.getElementById('deviceStatus'),
        deviceStatusBadge: document.getElementById('deviceStatusBadge'),
        deviceIP: document.getElementById('deviceIP')
    };

    // ==================== HELPER FUNCTIONS ====================

    function refreshHeartbeatLookup() {
        const snapshot = typeof window.getDeviceHeartbeatSnapshot === 'function'
            ? window.getDeviceHeartbeatSnapshot()
            : [];

        heartbeatLookup = new Map();
        snapshot.forEach(entry => {
            const key = (entry.device || '').toLowerCase();
            if (key) {
                heartbeatLookup.set(key, entry);
            }
        });

        return heartbeatLookup;
    }

    function getHeartbeatForDevice(device) {
        if (!device) return null;
        const nameKey = (device.name || '').toLowerCase();
        const typeKey = (device.type || '').toLowerCase();
        return heartbeatLookup.get(nameKey) || heartbeatLookup.get(typeKey) || null;
    }

    function resolveDeviceStatusInfo(device) {
        const heartbeat = getHeartbeatForDevice(device);
        const timestamp = heartbeat ? heartbeat.timestamp : null;
        const statusInfo = typeof window.getConnectionStatusInfo === 'function'
            ? window.getConnectionStatusInfo(timestamp, ONLINE_THRESHOLD_SECONDS)
            : { status: timestamp ? 'online' : 'offline', lastSeenSeconds: null };

        return { heartbeat, statusInfo };
    }

    function buildDeviceStatusBadge(statusInfo, heartbeat) {
        const status = (statusInfo?.status || 'offline').toLowerCase();
        let className = 'badge badge-warning';
        let label = '⚪ Offline';
        let tooltip = 'Chưa nhận dữ liệu realtime';

        if (heartbeat?.timestamp) {
            const lastSeen = typeof window.getRelativeTime === 'function'
                ? window.getRelativeTime(heartbeat.timestamp)
                : new Date(heartbeat.timestamp).toLocaleString('vi-VN');
            tooltip = `Cập nhật: ${lastSeen}`;
        }

        if (status === 'online') {
            className = 'badge badge-success';
            label = '🟢 Online';
        } else if (status === 'offline') {
            className = 'badge badge-warning';
            label = '⚪ Offline';
        }

        return { className, label, tooltip };
    }

    function sanitizeIpAddressInput(rawValue) {
        if (typeof rawValue !== 'string') return '';
        let sanitized = rawValue.replace(/[^0-9.]/g, '');
        sanitized = sanitized.replace(/\.{2,}/g, '.');
        const segments = sanitized.split('.').slice(0, 4).map(segment => segment.slice(0, 3));
        return segments.join('.');
    }

    function isValidIPv4(address) {
        if (typeof address !== 'string') return false;
        const trimmed = address.trim();
        const segments = trimmed.split('.');
        if (segments.length !== 4) return false;
        return segments.every(segment => {
            if (!/^[0-9]{1,3}$/.test(segment)) return false;
            const value = Number(segment);
            return value >= 0 && value <= 255;
        });
    }

    function updateDeviceStatusDisplay(status) {
        if (!elements.deviceStatus || !elements.deviceStatusBadge) return;

        const normalized = (status || 'offline').toLowerCase();
        elements.deviceStatus.value = normalized;

        elements.deviceStatusBadge.classList.remove('status-online', 'status-offline', 'status-unknown');

        let badgeClass = 'status-unknown';
        let badgeLabel = 'Không xác định';

        if (normalized === 'online') {
            badgeClass = 'status-online';
            badgeLabel = 'Online';
        } else if (normalized === 'offline') {
            badgeClass = 'status-offline';
            badgeLabel = 'Offline';
        } else if (normalized) {
            badgeLabel = normalized.charAt(0).toUpperCase() + normalized.slice(1);
        }

        elements.deviceStatusBadge.classList.add(badgeClass);
        elements.deviceStatusBadge.textContent = badgeLabel;
    }

    // ==================== CORE LOGIC ====================

    /**
     * Load devices from API
     */
    async function loadDevices() {
        console.log('🔄 Loading devices...');
        const devices = await fetchDevices();
        devicesCache = Array.isArray(devices) ? devices : [];
        applyDeviceSearch(deviceSearchQuery);
        listenToDeviceUpdates();
    }

    /**
     * Display devices in table
     */
    function displayDevices(devices, options = {}) {
        elements.devicesTableBody.innerHTML = '';
        const tableHeader = document.querySelector('.devices-table thead');

        if (devices.length === 0) {
            const message = options.isFiltered
                ? 'Không tìm thấy thiết bị phù hợp'
                : 'Không có thiết bị nào';
            elements.devicesTableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 40px; color: #666;">
                <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                    <img src="icons/devices.svg" style="width: 48px; height: 48px; opacity: 0.5;">
                    <span>${message}</span>
                </div>
            </td></tr>`;
            if (tableHeader) tableHeader.style.display = 'none';
            return;
        }

        if (tableHeader) tableHeader.style.display = '';

        devices.forEach(device => {
            const { heartbeat, statusInfo } = resolveDeviceStatusInfo(device);
            const badgeMeta = buildDeviceStatusBadge(statusInfo, heartbeat);
            const createdAt = device.created_at ? formatDate(device.created_at) : 'N/A';

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${device.id}</td>
                <td>${device.name}</td>
                <td>${device.type}</td>
                <td><span class="${badgeMeta.className}" title="${badgeMeta.tooltip}">${badgeMeta.label}</span></td>
                <td>${device.ip_address || 'N/A'}</td>
                <td>${createdAt}</td>
                <td>
                    <button class="btn-action edit" onclick="openEditDeviceModal(${device.id})">
                        <img src="icons/edit.svg" alt="Edit" class="action-icon">
                    </button>
                    <button class="btn-action delete" onclick="handleDeleteDevice(${device.id})">
                        <img src="icons/delete.svg" alt="Delete" class="action-icon">
                    </button>
                </td>
            `;
            elements.devicesTableBody.appendChild(row);
        });
    }

    /**
     * Filter devices based on search query
     */
    function applyDeviceSearch(query) {
        const normalized = (query || '').trim().toLowerCase();
        refreshHeartbeatLookup();

        if (!normalized) {
            displayDevices(devicesCache, { isFiltered: false });
            return devicesCache.length > 0;
        }

        const filtered = devicesCache.filter(device => {
            const { statusInfo } = resolveDeviceStatusInfo(device);
            const text = [
                String(device.id),
                device.name,
                device.type,
                device.status,
                statusInfo.status,
                device.ip_address,
                device.created_at ? formatDate(device.created_at) : ''
            ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

            return text.includes(normalized);
        });

        displayDevices(filtered, { isFiltered: true });
        return filtered.length > 0;
    }

    // ==================== MODAL & FORM HANDLERS ====================

    window.openAddDeviceModal = function() {
        currentEditId = null;
        elements.modalTitle.textContent = 'Thêm thiết bị mới';
        elements.deviceForm.reset();
        if (elements.deviceIP) elements.deviceIP.classList.remove('input-error');
        updateDeviceStatusDisplay('offline');
        if (elements.deviceModal) elements.deviceModal.classList.add('active');
    };

    window.openEditDeviceModal = async function(id) {
        currentEditId = id;
        const device = await fetchDevice(id);
        
        if (device) {
            elements.modalTitle.textContent = 'Chỉnh Sửa Thiết Bị';
            elements.deviceName.value = device.name;
            elements.deviceType.value = device.type;
            refreshHeartbeatLookup();
            const { statusInfo } = resolveDeviceStatusInfo(device);
            updateDeviceStatusDisplay(statusInfo.status);
            elements.deviceIP.value = device.ip_address || '';
            if (elements.deviceIP) elements.deviceIP.classList.remove('input-error');
            if (elements.deviceModal) elements.deviceModal.classList.add('active');
        }
    };

    window.closeDeviceModal = function() {
        if (elements.deviceModal) elements.deviceModal.classList.remove('active');
        currentEditId = null;
    };

    window.handleDeviceFormSubmit = async function(event) {
        event.preventDefault();

        if (elements.deviceIP) {
            elements.deviceIP.value = sanitizeIpAddressInput(elements.deviceIP.value);
        }
        const ipAddress = elements.deviceIP ? elements.deviceIP.value.trim() : '';

        if (ipAddress && !isValidIPv4(ipAddress)) {
            elements.deviceIP.classList.add('input-error');
            showNotification('Địa chỉ IP không hợp lệ. Vui lòng nhập theo dạng 192.168.1.100', 'warning');
            elements.deviceIP.focus();
            return;
        }

        if (elements.deviceIP) {
            elements.deviceIP.classList.remove('input-error');
        }

        const formData = {
            name: elements.deviceName.value,
            type: elements.deviceType.value,
            status: elements.deviceStatus.value,
            ip_address: ipAddress || null
        };

        if (currentEditId) {
            await updateDevice(currentEditId, formData);
        } else {
            await createDevice(formData);
        }

        closeDeviceModal();
        loadDevices();
    };

    window.handleDeleteDevice = async function(id) {
        await deleteDevice(id);
        loadDevices();
    };

    // ==================== EVENT LISTENERS ====================

    function setupIpInputRestrictions() {
        if (!elements.deviceIP) return;

        elements.deviceIP.addEventListener('input', () => {
            const sanitized = sanitizeIpAddressInput(elements.deviceIP.value);
            if (sanitized !== elements.deviceIP.value) {
                elements.deviceIP.value = sanitized;
            }

            if (!elements.deviceIP.value) {
                elements.deviceIP.classList.remove('input-error');
                delete elements.deviceIP.dataset.lastInvalidValue;
                return;
            }

            if (isValidIPv4(elements.deviceIP.value)) {
                elements.deviceIP.classList.remove('input-error');
                delete elements.deviceIP.dataset.lastInvalidValue;
            }
        });

        elements.deviceIP.addEventListener('blur', () => {
            const currentValue = elements.deviceIP.value.trim();
            if (!currentValue) {
                elements.deviceIP.classList.remove('input-error');
                delete elements.deviceIP.dataset.lastInvalidValue;
                return;
            }

            if (!isValidIPv4(currentValue)) {
                elements.deviceIP.classList.add('input-error');
                if (elements.deviceIP.dataset.lastInvalidValue !== currentValue) {
                    showNotification('Địa chỉ IP không hợp lệ. Vui lòng nhập theo dạng 192.168.1.100', 'warning');
                    elements.deviceIP.dataset.lastInvalidValue = currentValue;
                }
            }
        });
    }

    function listenToDeviceUpdates() {
        if (deviceSocketListenersBound || typeof socket === 'undefined' || !socket) return;

        deviceSocketListenersBound = true;

        socket.on('deviceAdded', (device) => {
            console.log('✨ New device added:', device);
            loadDevices();
        });

        socket.on('deviceUpdated', (device) => {
            console.log('🔄 Device updated:', device);
            loadDevices();
        });

        socket.on('deviceDeleted', (device) => {
            console.log('❌ Device deleted:', device);
            loadDevices();
        });
    }

    // ==================== INITIALIZATION ====================

    document.addEventListener('DOMContentLoaded', () => {
        if (typeof registerSearchHandler === 'function') {
            registerSearchHandler('devices.html', (query) => {
                deviceSearchQuery = query;
                return applyDeviceSearch(query);
            });
        }

        setupIpInputRestrictions();
        loadDevices();

        document.addEventListener('realtimeSensorData', () => {
            applyDeviceSearch(deviceSearchQuery);
        });

        document.addEventListener('realtimeStatusTick', () => {
            applyDeviceSearch(deviceSearchQuery);
        });

        setInterval(() => {
            applyDeviceSearch(deviceSearchQuery);
        }, 10000);
    });

    // Modal close handlers
    document.addEventListener('click', (e) => {
        if (e.target === elements.deviceModal) {
            closeDeviceModal();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            if (elements.deviceModal && elements.deviceModal.classList.contains('active')) {
                closeDeviceModal();
            }
        }
    });

})();
