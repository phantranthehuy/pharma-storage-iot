(function() {
    const ONLINE_THRESHOLD_SECONDS = window.REALTIME_ONLINE_THRESHOLD_SECONDS || 10;
    const SENSOR_METRIC_MAP = {
        O3: 'Cảm biến đo O3',
        NO2: 'Cảm biến đo NO2',
        AQI: 'Cảm biến đo AQI',
        TVOC: 'Cảm biến đo TVOC',
        IAQ: 'Cảm biến đo IAQ',
        TEMP: 'Cảm biến đo nhiệt độ',
        HUM: 'Cảm biến đo độ ẩm',
        HUMID: 'Cảm biến đo độ ẩm',
        PRESS: 'Cảm biến đo áp suất',
        PM25: 'Cảm biến đo PM2.5',
        ECO2: 'Cảm biến đo eCO2'
    };

    let devicesCatalog = [];
    let sensorSearchQuery = '';

    function getHeartbeatLookup() {
        const snapshot = typeof window.getDeviceHeartbeatSnapshot === 'function'
            ? window.getDeviceHeartbeatSnapshot()
            : [];

        const map = new Map();
        snapshot.forEach(entry => {
            const key = (entry.device || '').toLowerCase();
            if (key) {
                map.set(key, entry);
            }
        });
        return map;
    }

    function getSensorDisplayName(record) {
        const metric = (record.metric || '').toUpperCase();
        if (metric && SENSOR_METRIC_MAP[metric]) {
            return SENSOR_METRIC_MAP[metric];
        }
        if (metric) {
            return `Cảm biến đo ${metric}`;
        }
        return record.sensorId ? `Cảm biến ${record.sensorId}` : 'Cảm biến không xác định';
    }

    function buildSensorValueLabel(value, unit) {
        if (value === null || value === undefined || value === '') {
            return 'N/A';
        }

        if (typeof value === 'number' && !Number.isNaN(value)) {
            const absValue = Math.abs(value);
            const decimals = absValue >= 100 || Number.isInteger(value) ? 0 : 2;
            return `${value.toFixed(decimals)}${unit ? ` ${unit}` : ''}`;
        }

        return `${value}${unit ? ` ${unit}` : ''}`;
    }

    function formatLastSeen(timestamp, diffSeconds) {
        if (!timestamp) {
            return 'Chưa có dữ liệu';
        }

        if (diffSeconds !== null && diffSeconds !== undefined) {
            if (diffSeconds < 5) {
                return 'Vừa cập nhật';
            }
            if (diffSeconds < 60) {
                return `${Math.round(diffSeconds)} giây trước`;
            }
        }

        if (typeof window.getRelativeTime === 'function') {
            return window.getRelativeTime(timestamp);
        }

        return new Date(timestamp).toLocaleString('vi-VN');
    }

    function getStatusBadgeMeta(statusInfo, lastSeenText) {
        const status = (statusInfo?.status || 'offline').toLowerCase();
        const tooltip = lastSeenText
            ? `Cập nhật: ${lastSeenText}`
            : 'Chưa có dữ liệu';

        if (status === 'online') {
            return {
                className: 'status-badge status-online',
                label: '🟢 Online',
                tooltip
            };
        }

        return {
            className: 'status-badge status-offline',
            label: '⚪ Offline',
            tooltip
        };
    }

    function buildSensorViewModels() {
        const snapshot = typeof window.getRealtimeSensorSnapshot === 'function'
            ? window.getRealtimeSensorSnapshot()
            : [];

        const heartbeatLookup = getHeartbeatLookup();
        const deviceLookup = new Map(
            devicesCatalog.map(device => [(device.name || '').toLowerCase(), device])
        );

        return snapshot.map(record => {
            const deviceKey = (record.device || '').toLowerCase();
            const device = deviceLookup.get(deviceKey) || null;
            const statusInfo = typeof window.getConnectionStatusInfo === 'function'
                ? window.getConnectionStatusInfo(record.timestamp, ONLINE_THRESHOLD_SECONDS)
                : { status: 'offline', lastSeenSeconds: null };
            const lastSeenText = formatLastSeen(record.timestamp, statusInfo.lastSeenSeconds);
            const badge = getStatusBadgeMeta(statusInfo, lastSeenText);
            const heartbeat = heartbeatLookup.get(deviceKey);

            const deviceLabel = device
                ? `${device.name}${device.type ? ` (${device.type})` : ''}`
                : record.device || 'Không xác định';

            return {
                sensorId: record.sensorId,
                displayName: getSensorDisplayName(record),
                metric: record.metric || 'N/A',
                deviceName: record.device || 'Không xác định',
                deviceLabel,
                lastSeenText,
                badge,
                valueLabel: buildSensorValueLabel(record.value, record.unit),
                rawValue: record.value,
                unit: record.unit || '',
                timestamp: record.timestamp,
                heartbeat
            };
        });
    }

    function displaySensors(viewModels, options = {}) {
        const grid = document.getElementById('sensorsGrid');
        if (!grid) {
            return;
        }

        grid.innerHTML = '';

        if (!viewModels.length) {
            const message = options.isFiltered
                ? 'Không tìm thấy cảm biến phù hợp'
                : 'Chưa nhận được dữ liệu cảm biến realtime';
            
            // Override grid display to center content for empty state
            grid.style.display = 'flex';
            grid.style.justifyContent = 'center';
            grid.style.alignItems = 'center';
            grid.style.minHeight = '300px';
            grid.style.gridTemplateColumns = 'none'; // Reset grid columns

            grid.innerHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; color: #666;">
                    <img src="icons/sensors.svg" style="width: 48px; height: 48px; opacity: 0.5;">
                    <span>${message}</span>
                </div>
            `;
            return;
        }

        // Restore grid display
        grid.style.display = 'grid';
        grid.style.justifyContent = '';
        grid.style.alignItems = '';
        grid.style.minHeight = '';
        grid.style.gridTemplateColumns = ''; // Restore grid columns from CSS

        const sorted = viewModels.slice().sort((a, b) => {
            const deviceCompare = a.deviceName.localeCompare(b.deviceName);
            if (deviceCompare !== 0) {
                return deviceCompare;
            }
            return a.sensorId.localeCompare(b.sensorId);
        });

        sorted.forEach(sensor => {
            const card = document.createElement('div');
            card.className = 'sensor-card';
            card.innerHTML = `
                <div class="card-header">
                    <h3>${sensor.displayName}</h3>
                    <span class="${sensor.badge.className}" title="${sensor.badge.tooltip}">${sensor.badge.label}</span>
                </div>
                <div class="card-body">
                    <div class="sensor-reading">
                        <span class="label">Giá trị hiện tại:</span>
                        <span class="value">${sensor.valueLabel}</span>
                    </div>
                    <div class="sensor-reading">
                        <span class="label">Thiết bị:</span>
                        <span class="value">${sensor.deviceLabel}</span>
                    </div>
                    <div class="sensor-reading">
                        <span class="label">Mã cảm biến:</span>
                        <span class="value">${sensor.sensorId}</span>
                    </div>
                    <div class="sensor-reading">
                        <span class="label">Cập nhật:</span>
                        <span class="value">${sensor.lastSeenText}</span>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    function renderSensors() {
        const models = buildSensorViewModels();
        if (!sensorSearchQuery) {
            displaySensors(models, { isFiltered: false });
            return models.length > 0;
        }

        const query = sensorSearchQuery.toLowerCase();
        const filtered = models.filter(sensor => {
            const haystack = [
                sensor.displayName,
                sensor.sensorId,
                sensor.deviceLabel,
                sensor.deviceName
            ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
            return haystack.includes(query);
        });

        displaySensors(filtered, { isFiltered: true });
        return filtered.length > 0;
    }

    function refreshDevicesCatalog() {
        return fetchDevices().then(devices => {
            if (Array.isArray(devices)) {
                devicesCatalog = devices;
            }
        }).catch(error => {
            console.error('Error loading devices catalog:', error);
        });
    }

    function handleManualRefresh() {
        renderSensors();
        showNotification('Đã làm mới danh sách cảm biến realtime', 'info');
    }

    document.addEventListener('DOMContentLoaded', async () => {
        await refreshDevicesCatalog();
        renderSensors();

        const refreshBtn = document.getElementById('sensorRefreshBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', handleManualRefresh);
        }

        if (typeof window.registerSearchHandler === 'function') {
            window.registerSearchHandler('sensors.html', (query) => {
                sensorSearchQuery = query;
                return renderSensors();
            });
        }

        document.addEventListener('realtimeSensorData', () => renderSensors());
        document.addEventListener('realtimeStatusTick', () => renderSensors());

        setInterval(() => {
            renderSensors();
        }, 10000);
    });
})();
