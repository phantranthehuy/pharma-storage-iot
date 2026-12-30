(function() {
    const chartsContainer = document.getElementById('chartsContainer');
    // Refresh buttons removed
    const openConfigBtn = document.getElementById('openChartConfigBtn');
    const addChartBtn = document.getElementById('addChartBtn');
    const sensorTypeFilter = document.getElementById('sensorTypeFilter');
    const chartConfigModal = document.getElementById('chartConfigModal');
    const chartResizeModal = document.getElementById('chartResizeModal');
    const dataModeGroup = document.getElementById('dataModeSelect');
    const timeRangeSlider = document.getElementById('timeRangeSlider');
    const timeRangeValueLabel = document.getElementById('timeRangeValueLabel');
    const timeRangeSelect = document.getElementById('timeRangeSelect');
    const chartCountInput = document.getElementById('chartCount');
    const CHART_COUNT_MIN = 1;
    const CHART_COUNT_MAX = 10;
    
    const TIME_RANGES = [
        { value: '1m', label: '1 Phút', ms: 60000 },
        { value: '3m', label: '3 Phút', ms: 180000 },
        { value: '5m', label: '5 Phút', ms: 300000 },
        { value: '10m', label: '10 Phút', ms: 600000 },
        { value: '15m', label: '15 Phút', ms: 900000 },
        { value: '30m', label: '30 Phút', ms: 1800000 },
        { value: '1h', label: '1 Giờ', ms: 3600000 },
        { value: '2h', label: '2 Giờ', ms: 7200000 },
        { value: '5h', label: '5 Giờ', ms: 18000000 },
        { value: '10h', label: '10 Giờ', ms: 36000000 },
        { value: '12h', label: '12 Giờ', ms: 43200000 },
        { value: '24h', label: '24 Giờ', ms: 86400000 }
    ];

    const ONLINE_THRESHOLD_SECONDS = window.REALTIME_ONLINE_THRESHOLD_SECONDS || 10;
    const SENSOR_METRIC_LABELS = {
        O3: 'Cảm biến đo O3',
        NO2: 'Cảm biến đo NO2',
        AQI: 'Cảm biến đo AQI',
        TVOC: 'Cảm biến đo TVOC',
        IAQ: 'Cảm biến đo IAQ',
        TEMP: 'Cảm biến đo nhiệt độ',
        HUM: 'Cảm biến đo độ ẩm',
        WATER: 'Cảm biến đo mực nước',
        ECO2: 'Cảm biến đo eCO2'
    };

    // Chart resize
    let currentChartResizeIndex = null;
    const DEFAULT_CHART_HEIGHT = 420;
    const MIN_CHART_HEIGHT = 320;
    const MAX_CHART_HEIGHT = 900;
    const HEIGHT_PRESETS = [320, 420, 550, 700, 900];
    const WIDTH_PRESET_ORDER = ['auto', 'wide', 'extra', 'full'];
    const WIDTH_PRESETS = {
        auto: { gridColumn: '', width: '' },
        wide: { gridColumn: 'span 2', width: '' },
        extra: { gridColumn: 'span 3', width: '' },
        full: { gridColumn: '1 / -1', width: '' }
    };
    const VALID_WIDTH_PRESETS = [...WIDTH_PRESET_ORDER];
    const WIDTH_DRAG_THRESHOLD = 120;
    const MIN_CANVAS_WIDTH = 320;
    const MAX_CANVAS_WIDTH = 1600;
    const DEFAULT_CANVAS_WIDTH = 640;
    const DRAG_PLACEHOLDER_MIN_HEIGHT = 140;
    const DEFAULT_NAME_COLOR = '#1d1d1f';

    const chartHeights = new Map();

    const CHART_MASONRY_ROW_HEIGHT = 16;
    let chartCardResizeObserver = null;
    let masonryLayoutFrame = null;
    let masonryResizeListenerAttached = false;

    const DEFAULT_CHART_CONFIG = {
        count: 1,
        showGridX: true,
        showGridY: true,
        names: ['Biểu đồ 1'],
        order: [0],
        chartType: 'line',
        dataMode: 'average',
        timeRange: '24h',
        selectedSensors: [],
        activeSensorType: 'all',
        // Per-chart configuration
        perChartConfig: {
            0: createDefaultPerChartConfig()
        },
        // Chart dimensions (height and width for each chart)
        chartDimensions: {
            0: { height: 420, width: 'auto' }
        }
    };

    const SENSOR_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#6366f1', '#ef4444', '#14b8a6', '#8b5cf6', '#ec4899', '#22d3ee', '#84cc16'];

    let chartConfig = normalizeChartConfig(loadChartConfig());
    let chartInstances = new Map();
    let dragSourceEl = null;
    let dragPlaceholder = null;
    let dragSourceIndex = null;
    let dragSourceHeight = 0;
    let dragContainerHandlersAttached = false;
    let allDevices = [];
    let allSensors = [];
    let allSensorData = [];
    const sensorColorMap = new Map();
    const STATS_VIEW_STORAGE_KEY = 'dashboardStatsView';
    let statsViewInitialized = false;
    let currentStatsView = loadStatsViewPreference() || 'devices';

    let debounceChartTimer = null;
    let chartRenderScheduled = false;
    let lastLatestSensorMap = null;
    let dashboardRealtimeListenersBound = false;
    let realtimeSensorSnapshot = [];
    let realtimeSensorMap = new Map();
    let deviceHeartbeatSnapshot = [];
    let deviceHeartbeatMap = new Map();
    
    // Chart Move State
    let isMovingChart = false;
    let movingChartIndex = null;
    let movePlaceholder = null;
    let currentConfigChartIndex = null;
    
    // NEW: Buffer for realtime history in this session
    let sensorHistoryBuffer = [];
    const MAX_BUFFER_SIZE = 10000;

    function getSensorTypeLabel(sensor) {
        if (!sensor) return 'Khác';
        const value = sensor.sensor_type || sensor.type;
        return value ? String(value) : 'Khác';
    }

    function refreshRealtimeCaches() {
        realtimeSensorSnapshot = typeof window.getRealtimeSensorSnapshot === 'function'
            ? window.getRealtimeSensorSnapshot()
            : [];

        realtimeSensorMap = new Map();
        realtimeSensorSnapshot.forEach(record => {
            if (!record || !record.sensorId) {
                return;
            }
            const sensorId = String(record.sensorId);
            const timestamp = new Date(record.timestamp || Date.now()).getTime();
            const existing = realtimeSensorMap.get(sensorId);
            if (!existing || timestamp > existing.__ts) {
                realtimeSensorMap.set(sensorId, {
                    ...record,
                    __ts: timestamp
                });
            }
        });

        deviceHeartbeatSnapshot = typeof window.getDeviceHeartbeatSnapshot === 'function'
            ? window.getDeviceHeartbeatSnapshot()
            : [];

        deviceHeartbeatMap = new Map();
        deviceHeartbeatSnapshot.forEach(entry => {
            if (!entry) {
                return;
            }
            const candidates = [entry.device, entry.lastSensorId]
                .map(value => (value ? String(value).toLowerCase() : null))
                .filter(Boolean);
            candidates.forEach(key => {
                const timestamp = new Date(entry.timestamp || Date.now()).getTime();
                const existing = deviceHeartbeatMap.get(key);
                if (!existing || timestamp > existing.__ts) {
                    deviceHeartbeatMap.set(key, {
                        ...entry,
                        __ts: timestamp
                    });
                }
            });
        });

        return { realtimeSensorMap, deviceHeartbeatMap };
    }

    function getDeviceHeartbeatEntry(device) {
        if (!device) {
            return null;
        }

        const candidates = [device.name, device.type, device.ip_address]
            .map(value => (value ? String(value).toLowerCase() : null))
            .filter(Boolean);

        for (const key of candidates) {
            if (deviceHeartbeatMap.has(key)) {
                return deviceHeartbeatMap.get(key);
            }
        }

        return null;
    }

    function resolveDeviceRealtimeStatus(device) {
        const heartbeat = getDeviceHeartbeatEntry(device);
        // Prioritize realtime heartbeat. If no heartbeat, assume offline regardless of DB status.
        const fallbackStatus = 'offline';

        if (!heartbeat) {
            return {
                status: fallbackStatus,
                lastSeenText: 'Chưa có dữ liệu',
                heartbeat: null,
                statusInfo: { status: fallbackStatus, lastSeenSeconds: null }
            };
        }

        const timestamp = heartbeat.timestamp;
        const statusInfo = typeof window.getConnectionStatusInfo === 'function'
            ? window.getConnectionStatusInfo(timestamp, ONLINE_THRESHOLD_SECONDS)
            : { status: fallbackStatus, lastSeenSeconds: null };

        return {
            status: statusInfo.status || fallbackStatus,
            lastSeenText: formatRelativeTime(timestamp),
            heartbeat,
            statusInfo
        };
    }

    function getRealtimeSensorRecords() {
        if (!realtimeSensorMap || !realtimeSensorMap.size) {
            return [];
        }

        return Array.from(realtimeSensorMap.values())
            .map(record => {
                const timestamp = new Date(record.timestamp || Date.now());
                return {
                    ...record,
                    timestamp,
                    numericTimestamp: timestamp.getTime()
                };
            })
            .filter(entry => Number.isFinite(entry.numericTimestamp))
            .sort((a, b) => b.numericTimestamp - a.numericTimestamp);
    }

    function getRealtimeSensorMetric(record) {
        if (!record) {
            return 'N/A';
        }
        if (record.metric) {
            return String(record.metric).toUpperCase();
        }
        const sensorId = record.sensorId ? String(record.sensorId) : '';
        const parts = sensorId.split('_');
        if (parts.length > 1) {
            return parts[parts.length - 1].toUpperCase();
        }
        return sensorId ? sensorId.toUpperCase() : 'N/A';
    }

    function getRealtimeSensorFriendlyName(record) {
        const metric = getRealtimeSensorMetric(record);
        if (SENSOR_METRIC_LABELS[metric]) {
            return SENSOR_METRIC_LABELS[metric];
        }
        if (metric && metric !== 'N/A') {
            return `Cảm biến đo ${metric}`;
        }
        return record.sensorId ? `Cảm biến ${record.sensorId}` : 'Cảm biến không xác định';
    }

    function buildRealtimeSensorValueLabel(record) {
        if (!record) {
            return 'N/A';
        }
        const value = record.value;
        const unit = record.unit ? String(record.unit) : '';

        if (value === null || value === undefined || value === '') {
            return 'N/A';
        }

        if (typeof value === 'number' && Number.isFinite(value)) {
            const decimals = Math.abs(value) >= 100 || Number.isInteger(value) ? 0 : 2;
            return `${value.toFixed(decimals)}${unit ? ` ${unit}` : ''}`;
        }

        return `${value}${unit ? ` ${unit}` : ''}`;
    }

    function loadStatsViewPreference() {
        try {
            return localStorage.getItem(STATS_VIEW_STORAGE_KEY) || null;
        } catch (error) {
            console.warn('Không thể đọc tuỳ chọn thống kê:', error);
            return null;
        }
    }

    function saveStatsViewPreference(view) {
        try {
            if (view) {
                localStorage.setItem(STATS_VIEW_STORAGE_KEY, view);
            }
        } catch (error) {
            console.warn('Không thể lưu tuỳ chọn thống kê:', error);
        }
    }

    function createDefaultPerChartConfig() {
        return {
            type: 'line',
            averageValue: 1,
            averageUnit: 'minute',
            showGridX: true,
            showGridY: true,
            axisXLabel: 'Thời gian',
            axisYLabel: 'Giá trị',
            axisRanges: {
                xMin: '',
                xMax: '',
                yMin: '',
                yMax: ''
            },
            nameColor: DEFAULT_NAME_COLOR,
            sensorConfig: {}
        };
    }

    function shiftIndexedObject(source, removedIndex) {
        if (!source || typeof source !== 'object') {
            return {};
        }

        const result = {};
        Object.keys(source).forEach(key => {
            const numericIndex = Number(key);
            if (Number.isNaN(numericIndex)) {
                return;
            }
            if (numericIndex === removedIndex) {
                return;
            }
            const nextIndex = numericIndex > removedIndex ? numericIndex - 1 : numericIndex;
            result[nextIndex] = source[key];
        });
        return result;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeDashboard);
    } else {
        initializeDashboard();
    }

    function initializeDashboard() {
        populateTimeRangeOptions();
        setupModalInteractions();
        setupToolbarInteractions();
        ensureChartDragContainer();
        setupRealtimeListeners();
        updateToolbarState();
        loadDashboardStats();
    }

    function populateTimeRangeOptions() {
        if (!timeRangeSelect) return;
        timeRangeSelect.innerHTML = TIME_RANGES.map(range => 
            `<option value="${range.value}">${range.label}</option>`
        ).join('');
    }

    function loadChartConfig() {
        try {
            const stored = localStorage.getItem('dashboardChartConfig');
            return stored ? { ...DEFAULT_CHART_CONFIG, ...JSON.parse(stored) } : { ...DEFAULT_CHART_CONFIG };
        } catch (error) {
            console.warn('Không thể đọc cấu hình biểu đồ, sử dụng mặc định.', error);
            return { ...DEFAULT_CHART_CONFIG };
        }
    }

    function persistChartConfig() {
        if (!chartConfig.chartDimensions || typeof chartConfig.chartDimensions !== 'object') {
            chartConfig.chartDimensions = {};
        }

        for (let i = 0; i < chartConfig.count; i++) {
            const existing = chartConfig.chartDimensions[i] || {};
            const rawHeight = chartHeights.has(i) ? chartHeights.get(i) : existing.height;
            const snappedHeight = snapHeightToPreset(rawHeight);
            const widthKey = sanitizeWidthPreset(existing.width);
            const widthPx = sanitizeCanvasWidthPx(existing.canvasWidthPx);

            chartConfig.chartDimensions[i] = {
                height: snappedHeight,
                width: widthKey
            };

            if (widthPx) {
                chartConfig.chartDimensions[i].canvasWidthPx = widthPx;
            }

            if (snappedHeight === DEFAULT_CHART_HEIGHT) {
                chartHeights.delete(i);
            } else {
                chartHeights.set(i, snappedHeight);
            }
        }

        // Clean up all stale dimensions beyond current count
        Object.keys(chartConfig.chartDimensions)
            .map(Number)
            .filter(index => !Number.isNaN(index) && index >= chartConfig.count)
            .forEach(index => {
                delete chartConfig.chartDimensions[index];
            });

        // Clean up all stale height entries beyond current count
        Array.from(chartHeights.keys()).forEach(index => {
            if (index >= chartConfig.count) {
                chartHeights.delete(index);
            }
        });

        // Clean up all stale per-chart configs beyond current count
        if (chartConfig.perChartConfig && typeof chartConfig.perChartConfig === 'object') {
            Object.keys(chartConfig.perChartConfig)
                .map(Number)
                .filter(index => !Number.isNaN(index) && index >= chartConfig.count)
                .forEach(index => {
                    delete chartConfig.perChartConfig[index];
                });
        }

        // Ensure names array matches count exactly once
        if (!Array.isArray(chartConfig.names)) {
            chartConfig.names = [];
        }
        chartConfig.names = chartConfig.names.slice(0, chartConfig.count);
        for (let i = chartConfig.names.length; i < chartConfig.count; i++) {
            chartConfig.names[i] = `Biểu đồ ${i + 1}`;
        }

        // Ensure order array is valid and complete
        if (!Array.isArray(chartConfig.order)) {
            chartConfig.order = [];
        }
        const orderSet = new Set();
        chartConfig.order = chartConfig.order.filter(idx => {
            const isValid = Number.isInteger(idx) && idx >= 0 && idx < chartConfig.count && !orderSet.has(idx);
            if (isValid) orderSet.add(idx);
            return isValid;
        });
        for (let i = 0; i < chartConfig.count; i++) {
            if (!orderSet.has(i)) {
                chartConfig.order.push(i);
                orderSet.add(i);
            }
        }

        localStorage.setItem('dashboardChartConfig', JSON.stringify(chartConfig));
    }

    function normalizeChartConfig(config) {
        const normalized = { ...DEFAULT_CHART_CONFIG, ...config };
        normalized.count = clampNumber(Number(normalized.count) || CHART_COUNT_MIN, CHART_COUNT_MIN, CHART_COUNT_MAX);

        if (!Array.isArray(normalized.names)) {
            normalized.names = [];
        }
        if (normalized.names.length > normalized.count) {
            normalized.names = normalized.names.slice(0, normalized.count);
        }
        for (let i = normalized.names.length; i < normalized.count; i++) {
            normalized.names[i] = 'Biểu đồ ' + (i + 1);
        }

        if (!Array.isArray(normalized.order)) {
            normalized.order = Array.from({ length: normalized.count }, (_, index) => index);
        } else {
            const seen = new Set();
            normalized.order = normalized.order
                .map(Number)
                .filter(index => !Number.isNaN(index) && index >= 0 && index < normalized.count && !seen.has(index) && seen.add(index));
            for (let i = 0; i < normalized.count; i++) {
                if (!seen.has(i)) {
                    normalized.order.push(i);
                    seen.add(i);
                }
            }
        }

        if (!Array.isArray(normalized.selectedSensors)) {
            normalized.selectedSensors = [];
        }
        normalized.selectedSensors = normalized.selectedSensors.map(String);

        normalized.activeSensorType = normalized.activeSensorType || 'all';

        // Initialize per-chart configuration
        if (!normalized.perChartConfig || typeof normalized.perChartConfig !== 'object') {
            normalized.perChartConfig = {};
        }
        for (let i = 0; i < normalized.count; i++) {
            const existing = normalized.perChartConfig[i] || {};
            const defaults = createDefaultPerChartConfig();
            const merged = {
                ...defaults,
                ...existing,
                sensorConfig: { ...defaults.sensorConfig, ...(existing.sensorConfig || {}) },
                axisRanges: {
                    ...defaults.axisRanges,
                    ...(existing.axisRanges || {})
                }
            };

            merged.nameColor = typeof merged.nameColor === 'string' && merged.nameColor.trim()
                ? merged.nameColor.trim()
                : DEFAULT_NAME_COLOR;

            const axisRanges = merged.axisRanges;
            axisRanges.xMin = sanitizeDateTimeString(axisRanges.xMin);
            axisRanges.xMax = sanitizeDateTimeString(axisRanges.xMax);
            axisRanges.yMin = sanitizeNumericString(axisRanges.yMin);
            axisRanges.yMax = sanitizeNumericString(axisRanges.yMax);

            normalized.perChartConfig[i] = merged;
        }

        // Clean up stale per-chart configs beyond count
        Object.keys(normalized.perChartConfig)
            .map(Number)
            .filter(index => !Number.isNaN(index) && index >= normalized.count)
            .forEach(index => {
                delete normalized.perChartConfig[index];
            });

        // Initialize and restore chart dimensions
        if (!normalized.chartDimensions || typeof normalized.chartDimensions !== 'object') {
            normalized.chartDimensions = {};
        }
        for (let i = 0; i < normalized.count; i++) {
            const dims = normalized.chartDimensions[i] || {};
            const snappedHeight = snapHeightToPreset(dims.height);
            const widthKey = sanitizeWidthPreset(dims.width);
            const widthPx = sanitizeCanvasWidthPx(dims.canvasWidthPx);

            normalized.chartDimensions[i] = {
                height: snappedHeight,
                width: widthKey
            };

            if (widthPx) {
                normalized.chartDimensions[i].canvasWidthPx = widthPx;
            }

            if (snappedHeight !== DEFAULT_CHART_HEIGHT) {
                chartHeights.set(i, snappedHeight);
            } else if (chartHeights.has(i)) {
                chartHeights.delete(i);
            }
        }

        // Clean up stale dimensions beyond count
        Object.keys(normalized.chartDimensions)
            .map(Number)
            .filter(index => !Number.isNaN(index) && index >= normalized.count)
            .forEach(index => {
                delete normalized.chartDimensions[index];
            });

        Array.from(chartHeights.keys()).forEach(index => {
            if (index >= normalized.count) {
                chartHeights.delete(index);
            }
        });

        return normalized;
    }

    function ensureMasonrySupport() {
        if (!masonryResizeListenerAttached) {
            window.addEventListener('resize', () => scheduleMasonryLayout());
            masonryResizeListenerAttached = true;
        }
        if (typeof ResizeObserver === 'function' && !chartCardResizeObserver) {
            chartCardResizeObserver = new ResizeObserver(entries => {
                entries.forEach(entry => {
                    if (entry?.target) {
                        scheduleMasonryLayout(entry.target);
                    }
                });
            });
        }
    }

    function observeChartCardForMasonry(card) {
        if (!chartsContainer || !card) return;
        ensureMasonrySupport();
        if (chartCardResizeObserver) {
            chartCardResizeObserver.observe(card);
        }
        scheduleMasonryLayout(card);
    }

    function disconnectMasonryObserver() {
        if (chartCardResizeObserver) {
            chartCardResizeObserver.disconnect();
        }
    }

    function scheduleMasonryLayout(target = null) {
        if (!chartsContainer) return;
        if (masonryLayoutFrame) {
            cancelAnimationFrame(masonryLayoutFrame);
        }
        masonryLayoutFrame = requestAnimationFrame(() => {
            if (target && chartsContainer.contains(target)) {
                applyMasonrySpan(target);
            } else {
                chartsContainer.querySelectorAll('.chart-card:not(.chart-drop-placeholder)').forEach(applyMasonrySpan);
            }
            masonryLayoutFrame = null;
        });
    }

    function applyMasonrySpan(card) {
        if (!card || !chartsContainer.contains(card) || card.classList.contains('chart-drop-placeholder')) return;

        card.style.gridRowEnd = 'auto';

        const { rowHeight, rowGap } = getMasonryMetrics();
        const cardHeight = card.getBoundingClientRect().height;
        if (!Number.isFinite(cardHeight) || cardHeight <= 0) return;

        const span = calculateMasonrySpan(cardHeight, rowHeight, rowGap);
        card.style.gridRowEnd = `span ${span}`;
    }

    function getMasonryMetrics() {
        if (!chartsContainer) {
            return { rowHeight: CHART_MASONRY_ROW_HEIGHT, rowGap: 0 };
        }
        const containerStyles = window.getComputedStyle(chartsContainer);
        let rowHeight = CHART_MASONRY_ROW_HEIGHT;
        const autoRows = containerStyles.gridAutoRows;
        const matched = autoRows && autoRows.match(/([\d.]+)px/);
        if (matched) {
            rowHeight = parseFloat(matched[1]);
        }
        const rowGap = parseFloat(containerStyles.rowGap || containerStyles.gridRowGap) || 0;
        return { rowHeight, rowGap };
    }

    function calculateMasonrySpan(height, rowHeight, rowGap) {
        if (!Number.isFinite(height) || height <= 0) {
            return 1;
        }
        return Math.max(Math.round((height + rowGap) / (rowHeight + rowGap)), 1);
    }

    function clampNumber(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function snapHeightToPreset(value) {
        const target = clampNumber(Number(value) || DEFAULT_CHART_HEIGHT, MIN_CHART_HEIGHT, MAX_CHART_HEIGHT);
        let closest = HEIGHT_PRESETS[0];
        HEIGHT_PRESETS.forEach(preset => {
            if (Math.abs(preset - target) < Math.abs(closest - target)) {
                closest = preset;
            }
        });
        return closest;
    }

    function sanitizeCanvasWidthPx(value) {
        const numeric = Number(value);
        if (!Number.isFinite(numeric)) {
            return null;
        }
        const clamped = clampNumber(numeric, MIN_CANVAS_WIDTH, MAX_CANVAS_WIDTH);
        return Math.round(clamped / 10) * 10;
    }

    function sanitizeWidthPreset(value) {
        return VALID_WIDTH_PRESETS.includes(value) ? value : 'auto';
    }

    function sanitizeDateTimeString(value) {
        if (!value && value !== 0) {
            return '';
        }
        const stringValue = String(value).trim();
        if (!stringValue) {
            return '';
        }
        const parsed = new Date(stringValue);
        if (Number.isNaN(parsed.getTime())) {
            return '';
        }
        return formatDateTimeLocal(parsed);
    }

    function sanitizeNumericString(value) {
        if (value === null || value === undefined || value === '') {
            return '';
        }
        const numeric = Number(value);
        if (!Number.isFinite(numeric)) {
            return '';
        }
        return String(numeric);
    }

    function parseDateTimeInput(value) {
        if (!value) {
            return null;
        }
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return null;
        }
        return date;
    }

    function parseNumericInput(value) {
        if (value === null || value === undefined || value === '') {
            return null;
        }
        const numeric = Number(value);
        return Number.isFinite(numeric) ? numeric : null;
    }

    function applyWidthPresetToCard(card, presetKey) {
        if (!card) return 'auto';
        const key = sanitizeWidthPreset(presetKey);
        const preset = WIDTH_PRESETS[key];

        card.style.gridColumn = preset.gridColumn || '';
        if (preset.width) {
            card.style.width = preset.width;
        } else {
            card.style.removeProperty('width');
        }
        card.dataset.widthPreset = key;
        return key;
    }

    function applyCanvasWidthToCard(card, widthPx) {
        if (!card) return null;
        const wrapper = card.querySelector('.chart-canvas-wrapper');
        if (!wrapper) return null;
        const sanitized = sanitizeCanvasWidthPx(widthPx);
        if (sanitized) {
            wrapper.style.setProperty('--chart-canvas-width', `${sanitized}px`);
        } else {
            wrapper.style.removeProperty('--chart-canvas-width');
        }
        return sanitized;
    }

    function triggerWidthPresetAnimation(card, direction) {
        if (!card) return;
        if (card.__widthAnimationHandler) {
            card.removeEventListener('animationend', card.__widthAnimationHandler);
            card.__widthAnimationHandler = null;
        }
        card.classList.remove('chart-width-grow', 'chart-width-shrink', 'chart-width-animating');
        // Force reflow so the animation can restart if the same class is re-applied
        // eslint-disable-next-line no-unused-expressions
        card.offsetWidth;
        card.style.removeProperty('transform');
        card.style.zIndex = '4';
        const animationClass = direction === 'expand' ? 'chart-width-grow' : 'chart-width-shrink';
        card.classList.add('chart-width-animating', animationClass);
        const handleAnimationEnd = () => {
            card.classList.remove('chart-width-animating', animationClass);
            card.removeEventListener('animationend', handleAnimationEnd);
            card.__widthAnimationHandler = null;
            card.style.removeProperty('z-index');
        };
        card.__widthAnimationHandler = handleAnimationEnd;
        card.addEventListener('animationend', handleAnimationEnd);
    }

    function ensureChartDragContainer() {
        // Removed
    }

    function handleContainerDragEnter(event) {
        // Removed
    }

    function handleContainerDragOver(event) {
        // Removed
    }

    function handleContainerDrop(event) {
        // Removed
    }

    function determinePlaceholderPosition(x, y) {
        if (!movePlaceholder || !chartsContainer) return;
        // Use movingChartIndex if dragSourceEl is null (since we removed dragSourceEl logic)
        const sourceEl = chartsContainer.querySelector(`[data-chart-index="${movingChartIndex}"]`);
        
        const reference = findInsertionReference(x, y, sourceEl);
        if (reference === movePlaceholder) {
            return;
        }
        if (reference) {
            chartsContainer.insertBefore(movePlaceholder, reference);
        } else {
            chartsContainer.appendChild(movePlaceholder);
        }
    }

    function findInsertionReference(x, y, sourceEl) {
        if (!chartsContainer) return null;
        const cards = Array.from(chartsContainer.querySelectorAll('.chart-card:not(.chart-drop-placeholder)'))
            .filter(card => card !== sourceEl);

        for (const card of cards) {
            const rect = card.getBoundingClientRect();
            if (y < rect.top) {
                return card;
            }
            if (y >= rect.top && y <= rect.bottom) {
                if (x < rect.left + rect.width / 2) {
                    return card;
                }
                return card.nextSibling;
            }
        }
        return null;
    }

    function createDragPlaceholder(sourceElement) {
        removeDragPlaceholder();
        const placeholder = document.createElement('div');
        placeholder.className = 'chart-card chart-drop-placeholder';
        placeholder.setAttribute('aria-hidden', 'true');
        const widthPreset = sourceElement?.dataset?.widthPreset;
        if (widthPreset) {
            applyWidthPresetToCard(placeholder, widthPreset);
        } else if (sourceElement?.style?.gridColumn) {
            placeholder.style.gridColumn = sourceElement.style.gridColumn;
        }
        movePlaceholder = placeholder;
        updatePlaceholderDimensions(sourceElement?.getBoundingClientRect().height);
        return placeholder;
    }

    function updatePlaceholderDimensions(heightValue) {
        if (!movePlaceholder) {
            return;
        }
        // Use heightValue directly
        const effectiveHeight = Math.max(Number(heightValue) || 0, DRAG_PLACEHOLDER_MIN_HEIGHT);
        movePlaceholder.style.height = `${Math.round(effectiveHeight)}px`;
        const { rowHeight, rowGap } = getMasonryMetrics();
        const span = calculateMasonrySpan(effectiveHeight, rowHeight, rowGap);
        movePlaceholder.style.gridRowEnd = `span ${span}`;
    }

    function removeDragPlaceholder() {
        if (movePlaceholder && movePlaceholder.parentNode) {
            movePlaceholder.parentNode.removeChild(movePlaceholder);
        }
        movePlaceholder = null;
    }

    function getPlaceholderTargetIndex() {
        if (!chartsContainer || !movePlaceholder) {
            return 0;
        }
        let index = 0;
        const children = Array.from(chartsContainer.children);
        const sourceEl = chartsContainer.querySelector(`[data-chart-index="${movingChartIndex}"]`);
        
        for (const child of children) {
            if (child === movePlaceholder) {
                break;
            }
            if (child === sourceEl) {
                continue;
            }
            if (child.classList && child.classList.contains('chart-card')) {
                index += 1;
            }
        }
        return index;
    }

    function finalizeDrag(success) {
        // Removed
    }

    function setupModalInteractions() {
        if (dataModeGroup) {
            dataModeGroup.addEventListener('click', event => {
                const button = event.target.closest('button[data-mode]');
                if (!button) return;
                dataModeGroup.querySelectorAll('.btn').forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                chartConfig.dataMode = button.dataset.mode;
            });
        }

        if (timeRangeSelect) {
            timeRangeSelect.addEventListener('change', event => {
                chartConfig.timeRange = event.target.value;
            });
        }

        if (chartCountInput) {
            chartCountInput.addEventListener('change', () => {
                const count = clampNumber(parseInt(chartCountInput.value, 10) || CHART_COUNT_MIN, CHART_COUNT_MIN, CHART_COUNT_MAX);
                chartConfig.count = count;
                generateChartNameInputs(count);
            });
        }

        // Refresh buttons removed

        if (openConfigBtn) {
            openConfigBtn.addEventListener('click', () => openChartConfigModal());
        }

        if (addChartBtn) {
            addChartBtn.addEventListener('click', () => {
                if (chartConfig.count < CHART_COUNT_MAX) {
                    chartConfig.count += 1;
                    chartConfig = normalizeChartConfig(chartConfig);
                    persistChartConfig();
                    createMultipleSensorCharts();
                } else {
                    alert(`Tối đa ${CHART_COUNT_MAX} biểu đồ được phép!`);
                }
            });
        }

        // Stats Dashboard Refresh Button Removed
        
        // Esc key to close modals
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                if (chartConfigModal && chartConfigModal.classList.contains('active')) {
                    closeChartConfigModal();
                }
            }
        });
    }

    function setupToolbarInteractions() {
        const toolbarDataMode = document.getElementById('toolbarDataMode');

        if (timeRangeSlider) {
            const tooltip = document.getElementById('rangeTooltip');
            const tooltipValue = document.getElementById('rangeTooltipValue');
            const track = document.getElementById('timeRangeTrack');

            const updateSliderVisuals = () => {
                const val = parseInt(timeRangeSlider.value, 10);
                const max = parseInt(timeRangeSlider.max, 10);
                const min = parseInt(timeRangeSlider.min, 10);
                const percent = (val - min) / (max - min);
                
                // Update Tooltip
                if (tooltip && tooltipValue) {
                    const range = TIME_RANGES[val];
                    if (range) {
                        tooltipValue.textContent = range.label;
                    }
                    // Thumb width approx 24px. Center moves from 12px to Width-12px
                    const newLeft = `calc(12px + (100% - 24px) * ${percent})`;
                    tooltip.style.left = newLeft;
                }

                // Update Track Fill
                if (track) {
                    const percentVal = percent * 100;
                    track.style.background = `linear-gradient(to right, var(--primary-color) 0%, var(--primary-color) ${percentVal}%, #e2e8f0 ${percentVal}%, #e2e8f0 100%)`;
                }
            };

            timeRangeSlider.addEventListener('input', event => {
                updateSliderVisuals();
            });

            timeRangeSlider.addEventListener('change', event => {
                const index = parseInt(event.target.value, 10);
                const range = TIME_RANGES[index];
                if (range) {
                    chartConfig.timeRange = range.value;
                    persistChartConfig();
                    updateToolbarState();
                    scheduleChartRender();
                }
            });

            const showTooltip = () => {
                if(tooltip) {
                    updateSliderVisuals();
                    tooltip.style.opacity = '1';
                }
            };
            
            const hideTooltip = () => {
                if(tooltip) tooltip.style.opacity = '0';
            };

            timeRangeSlider.addEventListener('mouseenter', showTooltip);
            timeRangeSlider.addEventListener('mouseleave', hideTooltip);
            timeRangeSlider.addEventListener('touchstart', showTooltip);
            timeRangeSlider.addEventListener('touchend', hideTooltip);
            
            // Initialize
            updateSliderVisuals();
        }

        if (toolbarDataMode) {
            toolbarDataMode.addEventListener('click', event => {
                const button = event.target.closest('button[data-mode]');
                if (!button) return;
                chartConfig.dataMode = button.dataset.mode;
                persistChartConfig();
                updateToolbarState();
                scheduleChartRender();
            });
        }

        if (sensorTypeFilter) {
            sensorTypeFilter.addEventListener('change', event => {
                chartConfig.activeSensorType = event.target.value || 'all';
                persistChartConfig();
                scheduleChartRender();
            });
        }

        if (chartsContainer) {
            chartsContainer.addEventListener('click', event => {
                const button = event.target.closest('[data-chart-action]');
                if (!button) return;
                const chartIndex = Number(button.dataset.chartIndex);
                if (button.dataset.chartAction === 'download') {
                    downloadChartImage(chartIndex);
                } else if (button.dataset.chartAction === 'delete') {
                    deleteChart(chartIndex);
                } else if (button.dataset.chartAction === 'config') {
                    openChartConfigModal(chartIndex);
                }
            });
        }

        if (chartConfigModal) {
            chartConfigModal.addEventListener('click', event => {
                if (event.target === chartConfigModal) {
                    closeChartConfigModal();
                }
            });
        }
    }

    function setupRealtimeListeners() {
        if (dashboardRealtimeListenersBound) return;
        if (typeof socket === 'undefined' || !socket) return;

        const realtimeEvents = [
            'deviceAdded',
            'deviceUpdated',
            'deviceDeleted',
            'sensorAdded',
            'sensorUpdated',
            'sensorDeleted'
        ];

        realtimeEvents.forEach(eventName => {
            socket.on(eventName, () => loadDashboardStats({ silent: true }));
        });

        dashboardRealtimeListenersBound = true;
    }

    function updateToolbarState() {
        if (timeRangeSlider) {
            const index = TIME_RANGES.findIndex(r => r.value === chartConfig.timeRange);
            if (index !== -1) {
                timeRangeSlider.value = index;
                // Trigger input event to update tooltip position and track fill
                timeRangeSlider.dispatchEvent(new Event('input'));
                
                if (timeRangeValueLabel) {
                    timeRangeValueLabel.textContent = TIME_RANGES[index].label;
                }
            }
        }

        if (timeRangeSelect) {
            timeRangeSelect.value = chartConfig.timeRange;
        }

        document.querySelectorAll('#toolbarDataMode .btn-toggle').forEach(button => {
            button.classList.toggle('active', button.dataset.mode === chartConfig.dataMode);
        });

        if (sensorTypeFilter) {
            sensorTypeFilter.value = chartConfig.activeSensorType;
        }

        if (dataModeGroup) {
            dataModeGroup.querySelectorAll('.btn').forEach(button => {
                button.classList.toggle('active', button.dataset.mode === chartConfig.dataMode);
            });
        }

        if (chartCountInput) {
            chartCountInput.value = chartConfig.count;
        }
    }

    function scheduleChartRender() {
        if (chartRenderScheduled) return;
        chartRenderScheduled = true;

        if (debounceChartTimer) clearTimeout(debounceChartTimer);
        debounceChartTimer = setTimeout(() => {
            createMultipleSensorCharts();
            chartRenderScheduled = false;
        }, 300);
    }

    async function loadDashboardStats({ silent = false, skipCharts = false } = {}) {
        const previousScrollX = window.scrollX || 0;
        const previousScrollY = window.scrollY || 0;
        try {
            const [devices, sensors, sensorData] = await Promise.all([
                typeof fetchDevices === 'function' ? fetchDevices() : Promise.resolve([]),
                typeof fetchSensors === 'function' ? fetchSensors() : Promise.resolve([]),
                typeof fetchSensorData === 'function' ? fetchSensorData() : Promise.resolve([])
            ]);

            allDevices = Array.isArray(devices) ? devices : [];
            allSensors = Array.isArray(sensors) ? sensors : [];
            allSensorData = Array.isArray(sensorData) ? sensorData : [];

            currentStatsView = currentStatsView || loadStatsViewPreference() || 'devices';

            refreshRealtimeCaches();
            ensureChartSelections();
            populateToolbarFilters();
            updateToolbarState();
            updateSummaryCards();
            displayStatsDashboard();
            
            if (!skipCharts) {
                await createMultipleSensorCharts();
            }
            
            updateWelcomeMessage();
        } catch (error) {
            if (!silent) {
                console.error('Không thể tải dữ liệu dashboard:', error);
            }
        } finally {
            requestAnimationFrame(() => {
                window.scrollTo({
                    left: previousScrollX,
                    top: previousScrollY,
                    behavior: 'auto'
                });
            });
        }
    }

    function ensureChartSelections() {
        if (!chartConfig.selectedSensors.length && allSensors.length) {
            chartConfig.selectedSensors = allSensors.slice(0, Math.min(3, allSensors.length)).map(sensor => String(sensor.id));
        }

        chartConfig = normalizeChartConfig(chartConfig);
        persistChartConfig();
    }

    function populateToolbarFilters() {
        if (!sensorTypeFilter) return;
        const currentValue = chartConfig.activeSensorType || 'all';
        const fragment = document.createDocumentFragment();
        const optionAll = document.createElement('option');
        optionAll.value = 'all';
        optionAll.textContent = 'Tất cả';
        fragment.appendChild(optionAll);

        const typeSet = new Set();
        allSensors.forEach(sensor => {
            const type = getSensorTypeLabel(sensor);
            if (!typeSet.has(type)) {
                typeSet.add(type);
                const option = document.createElement('option');
                option.value = type;
                option.textContent = type;
                fragment.appendChild(option);
            }
        });

        sensorTypeFilter.innerHTML = '';
        sensorTypeFilter.appendChild(fragment);
        sensorTypeFilter.value = typeSet.has(currentValue) || currentValue === 'all' ? currentValue : 'all';
        chartConfig.activeSensorType = sensorTypeFilter.value;
    }

    function updateSummaryCards() {
        const totalDevicesEl = document.getElementById('totalDevices');
        const activeDevicesEl = document.getElementById('activeDevices');
        const totalSensorsEl = document.getElementById('totalSensors');
        const totalDataEl = document.getElementById('totalData');

        if (totalDevicesEl) {
            totalDevicesEl.textContent = allDevices.length;
        }

        if (activeDevicesEl) {
            const activeDevices = allDevices.filter(device => resolveDeviceRealtimeStatus(device).status === 'online').length;
            activeDevicesEl.textContent = activeDevices;
        }

        if (totalSensorsEl) {
            // Only count sensors from database, not from realtime socket
            totalSensorsEl.textContent = Array.isArray(allSensors) ? allSensors.length : 0;
        }

        if (totalDataEl) {
            const historicalCount = allSensorData.length;
            const realtimeSamples = sensorHistoryBuffer.length;
            // Sum them up, but be aware of potential overlap if we re-fetch.
            // However, allSensorData is static from load, sensorHistoryBuffer is new.
            // So sum is correct for "Total Data Recorded in this session + history".
            totalDataEl.textContent = historicalCount + realtimeSamples;
        }
    }

    function updateWelcomeMessage() {
        const welcomeEl = document.getElementById('welcomeTime');
        if (!welcomeEl) return;
        const now = new Date();
        const hour = now.getHours();

        let greeting = 'Good morning!';
        let imgHtml = '<img src="image/good_morning.gif" alt="Good morning" style="height:2em; vertical-align:middle; margin-right:8px;">';

        if (hour >= 12 && hour < 18) {
            greeting = 'Good afternoon!';
            imgHtml = '<img src="image/good_afternoon.gif" alt="Good afternoon" style="height:2em; vertical-align:middle; margin-right:8px;">';
        } else if (hour >= 18) {
            greeting = 'Good evening!';
            imgHtml = '<img src="image/good_night.gif" alt="Good night" style="height:2em; vertical-align:middle; margin-right:8px;">';
        }

        // Update once to avoid overwriting innerHTML/textContent from multiple branches
        welcomeEl.innerHTML = `${imgHtml} ${greeting} - ${now.toLocaleString('vi-VN')}`;
    }

    // NEW: Statistics Dashboard Functions
    function displayStatsDashboard() {
        setupStatsViewSwitcher();

        displayDevicesTable();
        displaySensorsTable();
        // Data table removed

        const select = document.getElementById('statsViewSelect');
        if (select) {
            const preferredView = currentStatsView || loadStatsViewPreference() || select.value || 'devices';
            currentStatsView = preferredView === 'overview' ? 'devices' : preferredView;
            // If preference was 'data', fallback to 'devices'
            if (currentStatsView === 'data') currentStatsView = 'devices';
            
            if (select.value !== currentStatsView) {
                select.value = currentStatsView;
            }
        }

        showStatsView(currentStatsView || 'devices');
    }

    function renderTableRows(tbodyId, items, emptyMessage, rowBuilder) {
        const tbody = document.getElementById(tbodyId);
        if (!tbody) return;

        if (!items || items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" class="table-empty">${emptyMessage}</td></tr>`;
            return;
        }

        tbody.innerHTML = items.map(rowBuilder).join('');
    }

    function displayDevicesTable() {
        refreshRealtimeCaches();

        const items = allDevices
            .map(device => {
                const statusBundle = resolveDeviceRealtimeStatus(device);
                const timestampSource = statusBundle.heartbeat?.timestamp || device.updated_at || device.created_at;
                return { device, statusBundle, timestamp: getDateValue(timestampSource) };
            })
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 50);

        renderTableRows('devicesTableBody', items, 'Chưa có thiết bị nào', ({ device, statusBundle }) => {
            const status = (statusBundle.status || 'offline').toLowerCase();
            const statusIcon = status === 'online' ? '🟢' : '⚪';
            const badgeClass = status === 'online' ? 'status-online' : 'status-offline';
            const locationDisplay = device.location || device.ip_address || '---';
            const lastSeen = statusBundle.lastSeenText || formatRelativeTime(device.updated_at || device.created_at);

            return `
                <tr>
                    <td><strong>${device.name || `Thiết bị #${device.id}`}</strong></td>
                    <td>${locationDisplay}</td>
                    <td><span class="status-badge ${badgeClass}" title="${statusBundle.lastSeenText || ''}">${statusIcon} ${status.toUpperCase()}</span></td>
                    <td>${lastSeen}</td>
                </tr>
            `;
        });
    }

    function displaySensorsTable() {
        refreshRealtimeCaches();
        const realtimeRecords = getRealtimeSensorRecords();

        if (realtimeRecords.length) {
            renderTableRows('sensorsTableBody', realtimeRecords.slice(0, 50), 'Chưa có cảm biến nào', record => {
                const friendlyName = getRealtimeSensorFriendlyName(record);
                const metric = getRealtimeSensorMetric(record);
                const valueLabel = buildRealtimeSensorValueLabel(record);
                const lastSeen = formatRelativeTime(record.timestamp);
                return `
                    <tr>
                        <td><strong>${friendlyName}</strong></td>
                        <td><span class="sensor-type-badge">${metric}</span></td>
                        <td class="table-value">${valueLabel}</td>
                        <td>${lastSeen}</td>
                    </tr>
                `;
            });
            return;
        }

        const latestBySensor = buildLatestSensorDataMap();
        const items = allSensors
            .map(s => {
                const latest = latestBySensor.get(String(s.id));
                return { sensor: s, latest, timestamp: latest ? getDateValue(latest.timestamp) : 0 };
            })
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 50);

        renderTableRows('sensorsTableBody', items, 'Chưa có dữ liệu cảm biến', ({ sensor, latest }) => {
            const value = latest ? Number(latest.value) : Number.NaN;
            const unit = sensor.unit || (latest && latest.unit) || '';
            const typeLabel = getSensorTypeLabel(sensor);
            const valueDisplay = Number.isNaN(value) ? '---' : `${value.toFixed(2)} ${unit}`.trim();
            const timeDisplay = latest ? formatRelativeTime(latest.timestamp) : '---';
            return `
                <tr>
                    <td><strong>${sensor.name || `Cảm biến #${sensor.id}`}</strong></td>
                    <td><span class="sensor-type-badge">${typeLabel}</span></td>
                    <td class="table-value">${valueDisplay}</td>
                    <td>${timeDisplay}</td>
                </tr>
            `;
        });
    }

    function displayDataTable() {
        const items = allSensorData
            .map((d, i) => ({ data: d, index: i, timestamp: getDateValue(d.timestamp) }))
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 50);

        renderTableRows('dataTableBody', items, 'Chưa có dữ liệu ghi nhận', ({ data }) => {
            const sensor = allSensors.find(s => String(s.id) === String(data.sensor_id));
            const device = sensor ? allDevices.find(d => String(d.id) === String(sensor.device_id)) : null;
            const value = Number(data.value);
            const unit = sensor ? sensor.unit : '';
            return `
                <tr>
                    <td>${sensor ? sensor.name : `Cảm biến #${data.sensor_id}`}</td>
                    <td class="table-value"><strong>${!Number.isNaN(value) ? value.toFixed(2) : '---'}</strong> <span>${unit}</span></td>
                    <td>${formatRelativeTime(data.timestamp)}</td>
                    <td>${device ? device.name : '---'}</td>
                </tr>
            `;
        });
    }

    function setupStatsViewSwitcher() {
        if (statsViewInitialized) return;
        const select = document.getElementById('statsViewSelect');
        if (!select) return;

        const preferredView = currentStatsView || loadStatsViewPreference() || select.value || 'devices';
        currentStatsView = preferredView === 'overview' ? 'devices' : preferredView;
        if (select.value !== currentStatsView) {
            select.value = currentStatsView;
        }

        select.addEventListener('change', (e) => {
            const view = e.target.value || 'devices';
            currentStatsView = view;
            showStatsView(view);
        });

        statsViewInitialized = true;
    }

    function showStatsView(view) {
        const targetView = view || 'devices';
        currentStatsView = targetView;
        saveStatsViewPreference(targetView);

        const select = document.getElementById('statsViewSelect');
        if (select && select.value !== targetView) {
            select.value = targetView;
        }

        document.querySelectorAll('.stats-view-panel').forEach(panel => {
            panel.classList.remove('active');
        });

        switch (targetView) {
            case 'devices':
                document.getElementById('statsDevicesView')?.classList.add('active');
                displayDevicesTable();
                break;
            case 'sensors':
                document.getElementById('statsSensorsView')?.classList.add('active');
                displaySensorsTable();
                break;
            default:
                document.getElementById('statsDevicesView')?.classList.add('active');
                displayDevicesTable();
                break;
        }
    }

    function updateChartsRealtime(updates) {
        if (!updates || !updates.length) return;

        // Map sensor IDs to their new values for quick lookup
        const updateMap = new Map();
        updates.forEach(u => {
            if (u.sensorId) {
                updateMap.set(String(u.sensorId), u);
            }
        });

        chartInstances.forEach((chart, index) => {
            if (!chart) return;

            const perChartCfg = chartConfig.perChartConfig?.[index] || {};
            const averageValue = perChartCfg.averageValue || 1;
            const averageUnit = perChartCfg.averageUnit || 'minute';
            
            // Calculate interval in ms
            let intervalMs = 60000;
            if (averageUnit === 'second') intervalMs = averageValue * 1000;
            else if (averageUnit === 'minute') intervalMs = averageValue * 60000;
            else if (averageUnit === 'hour') intervalMs = averageValue * 3600000;
            
            const safeInterval = Math.max(intervalMs, 1000);
            let chartNeedsUpdate = false;

            chart.data.datasets.forEach((dataset, i) => {
                const sensorId = dataset.sensorId;
                if (sensorId && updateMap.has(sensorId)) {
                    const update = updateMap.get(sensorId);
                    let timestamp = new Date(update.timestamp).getTime();
                    if (Number.isNaN(timestamp) || timestamp === 0) {
                        timestamp = Date.now();
                    }
                    const value = Number(update.value);
                    
                    if (chartConfig.dataMode === 'average') {
                        const bucketTime = Math.floor(timestamp / safeInterval) * safeInterval;
                        
                        // Initialize pending if missing (should be done in create, but safety check)
                        if (!dataset._pendingBucket) {
                            dataset._pendingBucket = {
                                timestamp: Math.floor(Date.now() / safeInterval) * safeInterval,
                                sum: 0,
                                count: 0
                            };
                        }

                        if (bucketTime > dataset._pendingBucket.timestamp) {
                            // A NEW interval has started! 
                            // 1. Finalize the pending bucket (if it has data)
                            if (dataset._pendingBucket.count > 0) {
                                dataset.data.push({
                                    x: new Date(dataset._pendingBucket.timestamp),
                                    y: dataset._pendingBucket.sum / dataset._pendingBucket.count,
                                    sum: dataset._pendingBucket.sum,
                                    count: dataset._pendingBucket.count
                                });
                                chartNeedsUpdate = true;
                            }
                            
                            // 2. Update pending bucket to new time
                            dataset._pendingBucket = {
                                timestamp: bucketTime,
                                sum: value,
                                count: 1
                            };
                        } else if (bucketTime === dataset._pendingBucket.timestamp) {
                            // Current pending interval - accumulate ONLY
                            dataset._pendingBucket.sum += value;
                            dataset._pendingBucket.count += 1;
                            // Do NOT update chart
                        } else {
                            // Past data - update existing point if found
                            const existingPoint = dataset.data.find(p => p.x.getTime() === bucketTime);
                            if (existingPoint) {
                                if (typeof existingPoint.sum === 'undefined') {
                                    existingPoint.sum = existingPoint.y;
                                    existingPoint.count = 1;
                                }
                                existingPoint.sum += value;
                                existingPoint.count += 1;
                                existingPoint.y = existingPoint.sum / existingPoint.count;
                                chartNeedsUpdate = true;
                            }
                        }
                    } else {
                        // Latest mode - just push
                        dataset.data.push({
                            x: new Date(timestamp),
                            y: value
                        });
                        chartNeedsUpdate = true;
                    }
                    
                    // Remove old points based on time range
                    if (chartConfig.timeRange) {
                        const rangeMs = getTimeRangeInMs(chartConfig.timeRange);
                        const cutoff = Date.now() - rangeMs;
                        while (dataset.data.length > 0 && dataset.data[0].x.getTime() < cutoff) {
                            dataset.data.shift();
                        }
                    } else {
                        // Default limit if no range
                        if (dataset.data.length > 500) {
                            dataset.data.shift();
                        }
                    }
                }
            });

            if (chartNeedsUpdate) {
                chart.update('none'); // Efficient update

                // Update overlay and meta visibility
                const totalPoints = chart.data.datasets.reduce((sum, ds) => sum + ds.data.length, 0);
                const meta = document.getElementById(`chartMeta${index}`);
                const emptyOverlay = document.getElementById(`chartEmpty${index}`);
                
                if (meta) {
                    if (totalPoints > 0) {
                        meta.hidden = false;
                        meta.textContent = `Hiển thị ${totalPoints} điểm dữ liệu`;
                    } else {
                        meta.hidden = true;
                    }
                }
                
                if (emptyOverlay) {
                    emptyOverlay.hidden = totalPoints > 0;
                }
            }
        });
    }

    function createChartCardDOM(index) {
        const chartWrapper = document.createElement('section');
        chartWrapper.className = 'chart-container chart-card';
        chartWrapper.dataset.chartIndex = index;
        // Draggable removed

        const header = document.createElement('div');
        header.className = 'chart-card-header';

        const title = document.createElement('h4');
        title.textContent = chartConfig.names[index] || `Biểu đồ${index + 1}`;
        const initialPerChartCfg = chartConfig.perChartConfig?.[index] || {};
        const initialNameColor = initialPerChartCfg.nameColor || DEFAULT_NAME_COLOR;
        title.style.color = initialNameColor;
        header.appendChild(title);

        const tools = document.createElement('div');
        tools.className = 'chart-card-tools';
        
        // Config Button
        const configButton = document.createElement('button');
        configButton.type = 'button';
        configButton.className = 'icon-btn primary';
        configButton.dataset.chartAction = 'config';
        configButton.dataset.chartIndex = index;
        configButton.title = 'Cấu hình biểu đồ';
        configButton.innerHTML = '<img src="icons/settings.svg" alt="Cấu hình" class="btn-icon" width="18" height="18">';
        tools.appendChild(configButton);

        // Move Button
        const moveButton = document.createElement('button');
        moveButton.type = 'button';
        moveButton.className = 'icon-btn move-btn';
        moveButton.title = 'Di chuyển biểu đồ';
        moveButton.innerHTML = '<img src="icons/move.svg" alt="Di chuyển" class="btn-icon" width="18" height="18">';
        moveButton.addEventListener('click', (e) => startChartMove(e, index));
        tools.appendChild(moveButton);

        const downloadButton = document.createElement('button');
        downloadButton.type = 'button';
        downloadButton.className = 'icon-btn';
        downloadButton.dataset.chartAction = 'download';
        downloadButton.dataset.chartIndex = index;
        downloadButton.title = 'Tải biểu đồ về ảnh';
        downloadButton.innerHTML = '<img src="icons/download.svg" alt="Tải về" class="btn-icon" width="18" height="18">';
        tools.appendChild(downloadButton);
        
        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'icon-btn';
        deleteButton.dataset.chartAction = 'delete';
        deleteButton.dataset.chartIndex = index;
        deleteButton.title = 'Xoá biểu đồ';
        deleteButton.innerHTML = '<img src="icons/delete.svg" alt="Xoá" class="btn-icon" width="18" height="18">';
        tools.appendChild(deleteButton);
        
        header.appendChild(tools);

        const canvas = document.createElement('canvas');
        canvas.id = `sensorChart${index}`;

        const canvasWrapper = document.createElement('div');
        canvasWrapper.className = 'chart-canvas-wrapper';
        canvasWrapper.appendChild(canvas);

        const emptyOverlay = document.createElement('div');
        emptyOverlay.className = 'chart-empty-overlay';
        emptyOverlay.id = `chartEmpty${index}`;
        emptyOverlay.textContent = 'Chưa có dữ liệu hợp lệ';
        emptyOverlay.hidden = true;
        canvasWrapper.appendChild(emptyOverlay);

        const meta = document.createElement('p');
        meta.className = 'chart-meta';
        meta.id = `chartMeta${index}`;

        const resizeHandle = document.createElement('div');
        resizeHandle.className = 'chart-resize-handle';
        resizeHandle.title = 'Kéo để thay đổi kích cỡ';

        chartWrapper.appendChild(header);
        chartWrapper.appendChild(canvasWrapper);
        chartWrapper.appendChild(meta);
        chartWrapper.appendChild(resizeHandle);
        chartsContainer.appendChild(chartWrapper);

        // Apply saved dimensions
        const dims = (chartConfig.chartDimensions && chartConfig.chartDimensions[index]) || {};
        const appliedHeight = snapHeightToPreset(dims.height);
        chartWrapper.style.height = `${appliedHeight}px`;
        if (appliedHeight === DEFAULT_CHART_HEIGHT) {
            chartHeights.delete(index);
        } else {
            chartHeights.set(index, appliedHeight);
        }

        const appliedWidthKey = applyWidthPresetToCard(chartWrapper, dims.width);
        const appliedCanvasWidth = applyCanvasWidthToCard(chartWrapper, dims.canvasWidthPx);

        if (!chartConfig.chartDimensions) {
            chartConfig.chartDimensions = {};
        }
        chartConfig.chartDimensions[index] = {
            height: appliedHeight,
            width: appliedWidthKey
        };
        if (appliedCanvasWidth) {
            chartConfig.chartDimensions[index].canvasWidthPx = appliedCanvasWidth;
        }

        // Drag handlers removed
        addChartResizeHandler(chartWrapper, index);
        observeChartCardForMasonry(chartWrapper);
    }

    function renderChartInstance(index, allAvailableSensors) {
        const canvas = document.getElementById(`sensorChart${index}`);
        const meta = document.getElementById(`chartMeta${index}`);
        const emptyOverlay = document.getElementById(`chartEmpty${index}`);
        const chartWrapper = chartsContainer.querySelector(`[data-chart-index="${index}"]`);

        if (!canvas) return false;

        const perChartCfg = chartConfig.perChartConfig?.[index] || {
            type: 'line',
            showGridX: true,
            showGridY: true,
            axisXLabel: 'Thời gian',
            axisYLabel: 'Giá trị',
            sensorConfig: {},
            axisRanges: {},
            nameColor: DEFAULT_NAME_COLOR
        };

        const sensorConfig = perChartCfg.sensorConfig || {};
        const sensorsForChart = Object.keys(sensorConfig)
            .filter(sensorId => sensorConfig[sensorId].enabled === true)
            .filter(sensorId => allAvailableSensors.has(sensorId));

        const axisRanges = perChartCfg.axisRanges || {};
        const xMinDate = parseDateTimeInput(axisRanges.xMin);
        const xMaxDate = parseDateTimeInput(axisRanges.xMax);
        const yMinValue = parseNumericInput(axisRanges.yMin);
        const yMaxValue = parseNumericInput(axisRanges.yMax);
        const resolvedNameColor = perChartCfg.nameColor || DEFAULT_NAME_COLOR;
        const averageValue = perChartCfg.averageValue || 1;
        const averageUnit = perChartCfg.averageUnit || 'minute';
        const averageConfig = { value: averageValue, unit: averageUnit };

        const ctx = canvas.getContext('2d');
        const isLineChart = perChartCfg.type === 'line';
        const datasets = sensorsForChart.map(sensorId => {
            const sensor = allAvailableSensors.get(sensorId) || allSensors.find(item => String(item.id) === sensorId);
            const series = getSensorSeries(sensorId, averageConfig);
            
            let color = sensorConfig[sensorId]?.color;
            if (!color) {
                color = getColorForSensor(sensorId);
            }

            const dataset = {
                sensorId: sensorId,
                label: sensor ? sensor.name : `Sensor ${sensorId}`,
                data: series.map(point => ({
                    x: new Date(point.timestamp),
                    y: Number(point.value),
                    sum: point.sum,
                    count: point.count
                })),
                borderColor: color,
                backgroundColor: hexToRgba(color, perChartCfg.type === 'bar' ? 0.9 : 0.15),
                fill: isLineChart,
                tension: isLineChart ? 0.3 : 0,
                borderWidth: 2,
                pointRadius: isLineChart ? 2 : 0,
                pointHoverRadius: isLineChart ? 4 : 0
            };

            if (chartConfig.dataMode === 'average') {
                    let intervalMs = 60000;
                    if (averageConfig.unit === 'second') intervalMs = averageConfig.value * 1000;
                    else if (averageConfig.unit === 'minute') intervalMs = averageConfig.value * 60000;
                    else if (averageConfig.unit === 'hour') intervalMs = averageConfig.value * 3600000;
                    const safeInterval = Math.max(intervalMs, 1000);
                    
                    const currentBucketTime = Math.floor(Date.now() / safeInterval) * safeInterval;
                    
                    const lastPoint = series[series.length - 1];
                    if (lastPoint && lastPoint.timestamp >= currentBucketTime) {
                        dataset.data.pop();
                        dataset._pendingBucket = {
                            timestamp: lastPoint.timestamp,
                            sum: lastPoint.sum,
                            count: lastPoint.count
                        };
                    } else {
                        dataset._pendingBucket = {
                            timestamp: currentBucketTime,
                            sum: 0,
                            count: 0
                        };
                    }
            }

            if (isLineChart) {
                dataset.pointStyle = 'line';
            }
            return dataset;
        });

        const legendLabelConfig = { padding: 18 };
        if (isLineChart) {
            legendLabelConfig.usePointStyle = true;
            legendLabelConfig.boxWidth = 36;
            legendLabelConfig.boxHeight = 12;
        }

        const xScaleConfig = {
            type: 'time',
            time: {
                tooltipFormat: 'dd MMM HH:mm',
                displayFormats: {
                    hour: 'HH:mm',
                    day: 'dd/MM'
                }
            },
            title: {
                display: true,
                text: perChartCfg.axisXLabel || 'Thời gian',
                font: {
                    size: 14,
                    weight: 'bold'
                },
                padding: 10
            },
            ticks: {
                autoSkip: true,
                maxRotation: 0,
                minRotation: 0
            },
            grid: {
                display: perChartCfg.showGridX !== false
            }
        };

        if (xMinDate) xScaleConfig.min = xMinDate;
        if (xMaxDate) xScaleConfig.max = xMaxDate;

        const uniqueUnits = new Set();
        sensorsForChart.forEach(sensorId => {
            const sensor = allAvailableSensors.get(sensorId) || allSensors.find(item => String(item.id) === sensorId);
            if (sensor && sensor.unit) {
                uniqueUnits.add(sensor.unit);
            }
        });
        
        let yAxisTitle = perChartCfg.axisYLabel || 'Giá trị';
        if (uniqueUnits.size > 0) {
            yAxisTitle += ` (${Array.from(uniqueUnits).join('/')})`;
        }

        const yScaleConfig = {
            title: {
                display: true,
                text: yAxisTitle,
                font: {
                    size: 14,
                    weight: 'bold'
                },
                padding: 10
            },
            ticks: {
                autoSkip: true
            },
            grid: {
                display: perChartCfg.showGridY !== false
            }
        };

        if (yMinValue !== null) yScaleConfig.min = yMinValue;
        if (yMaxValue !== null) yScaleConfig.max = yMaxValue;

        const chart = new Chart(ctx, {
            type: perChartCfg.type,
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 0 },
                elements: {
                    point: { hitRadius: 30 }
                },
                scales: {
                    x: xScaleConfig,
                    y: yScaleConfig
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: legendLabelConfig
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });

        chartInstances.set(index, chart);
        const totalPoints = datasets.reduce((sum, dataset) => sum + dataset.data.length, 0);
        
        if (meta) {
            if (totalPoints) {
                meta.hidden = false;
                meta.textContent = `Hiển thị ${totalPoints} điểm dữ liệu`;
            } else {
                meta.hidden = true;
                meta.textContent = '';
            }
        }
        if (emptyOverlay) {
            emptyOverlay.hidden = totalPoints > 0;
        }

        const chartCardHeader = chartWrapper.querySelector('.chart-card-header h4');
        if (chartCardHeader) {
            chartCardHeader.style.color = resolvedNameColor;
        }
        
        requestAnimationFrame(() => {
            if (chart) {
                chart.resize();
                chart.update();
            }
        });
        setTimeout(() => {
            if (chart) {
                chart.resize();
                chart.update();
            }
        }, 100);

        return totalPoints > 0;
    }

    async function createMultipleSensorCharts() {
        if (!chartsContainer || typeof Chart === 'undefined') return;

        if (dragSourceEl) {
            finalizeDrag(false);
        }
        ensureChartDragContainer();

        chartInstances.forEach(chart => chart.destroy());
        chartInstances.clear();
        disconnectMasonryObserver();
        chartsContainer.innerHTML = '';

        refreshRealtimeCaches();

        // Build realtime sensor map for quick lookup
        realtimeSensorMap.clear();
        (realtimeSensorSnapshot || []).forEach(record => {
            if (!record || !record.sensorId) return;
            const id = String(record.sensorId);
            if (!realtimeSensorMap.has(id) || getDateValue(record.timestamp) > getDateValue(realtimeSensorMap.get(id).timestamp)) {
                realtimeSensorMap.set(id, record);
            }
        });

        // Only use sensors from database, not from realtime socket
        const allAvailableSensors = new Map();
        allSensors.forEach(sensor => {
            allAvailableSensors.set(String(sensor.id), sensor);
        });
        // Removed: Do not add sensors from realtimeSensorSnapshot to avoid duplicates

        const orderedCharts = chartConfig.order.slice(0, chartConfig.count);
        let hasAnyData = false;

        // Create all chart containers first
        orderedCharts.forEach(index => {
            createChartCardDOM(index);
        });

        // Render charts synchronously (no requestAnimationFrame)
        for (let i = 0; i < orderedCharts.length; i++) {
            const index = orderedCharts[i];
            const hasData = renderChartInstance(index, allAvailableSensors);
            if (hasData) {
                hasAnyData = true;
            }
        }

        scheduleMasonryLayout();

        // Show overall empty state if no data
        if (!hasAnyData && chartsContainer.children.length === 0) {
            chartsContainer.appendChild(createEmptyState('Chưa chọn cảm biến nào để hiển thị. Mở phần cấu hình để lựa chọn.'));
        }
    }

    function getSensorsForChart() {
        if (!chartConfig.selectedSensors.length) return [];

        const validSensorIds = chartConfig.selectedSensors.filter(sensorId =>
            allSensors.some(sensor => String(sensor.id) === sensorId)
        );

        if (chartConfig.activeSensorType && chartConfig.activeSensorType !== 'all') {
            const filtered = validSensorIds.filter(sensorId => {
                const sensor = allSensors.find(item => String(item.id) === sensorId);
                return sensor && getSensorTypeLabel(sensor) === chartConfig.activeSensorType;
            });
            return filtered.length ? filtered : validSensorIds;
        }

        return validSensorIds;
    }

    function getSensorSeries(sensorId, averageConfig) {
        const id = String(sensorId);
        let records = [];

        // 1. Add historical data from API
        allSensorData
            .filter(entry => String(entry.sensor_id) === id)
            .forEach(entry => {
                const ts = getDateValue(entry.timestamp);
                if (ts) {
                    records.push({
                        sensor_id: id,
                        value: Number(entry.value),
                        timestamp: ts,
                        unit: entry.unit
                    });
                }
            });

        // 2. Add session realtime history
        // IMPORTANT: Do NOT filter by time range here if we want to preserve buffer data
        // when switching ranges. We filter by range at the end.
        sensorHistoryBuffer
            .filter(entry => String(entry.sensorId) === id)
            .forEach(entry => {
                const ts = getDateValue(entry.timestamp);
                if (ts) {
                    records.push({
                        sensor_id: id,
                        value: Number(entry.value),
                        timestamp: ts,
                        unit: entry.unit
                    });
                }
            });

        // Sort by timestamp
        records.sort((a, b) => a.timestamp - b.timestamp);

        // Deduplicate by timestamp (prefer realtime/newer)
        const uniqueMap = new Map();
        records.forEach(r => uniqueMap.set(r.timestamp, r));
        records = Array.from(uniqueMap.values());

        // 3. Filter by Time Range
        // This ensures that when we switch ranges, we re-evaluate ALL available data
        // (both from DB and Buffer) against the new range.
        if (chartConfig.timeRange) {
            const rangeMs = getTimeRangeInMs(chartConfig.timeRange);
            const cutoff = Date.now() - rangeMs;
            records = records.filter(r => r.timestamp >= cutoff);
        }

        if (!records.length) return [];

        if (chartConfig.dataMode === 'average') {
            let intervalMs = 60000; // Default 1 min
            if (averageConfig) {
                const val = averageConfig.value || 1;
                const unit = averageConfig.unit || 'minute';
                if (unit === 'second') intervalMs = val * 1000;
                else if (unit === 'minute') intervalMs = val * 60000;
                else if (unit === 'hour') intervalMs = val * 3600000;
            }
            return aggregateAverageByInterval(records, intervalMs);
        }

        // If 'latest', we still want a line, just maybe less smoothing? 
        // Actually 'latest' usually means raw data points without aggregation.
        // But we still need to limit points for performance if there are too many.
        return downsampleData(records, 500); // Increase limit for better resolution
    }

    function aggregateAverageByInterval(records, intervalMs) {
        if (!records.length) return [];
        
        // Ensure intervalMs is at least 1000ms to avoid infinite loops or div by zero
        const safeInterval = Math.max(intervalMs, 1000);
        const buckets = new Map();

        records.forEach(record => {
            const timestamp = record.timestamp;
            // Round down to nearest interval
            const bucketTime = Math.floor(timestamp / safeInterval) * safeInterval;
            
            if (!buckets.has(bucketTime)) {
                buckets.set(bucketTime, { 
                    timestamp: bucketTime, 
                    sum: 0, 
                    count: 0 
                });
            }
            const bucket = buckets.get(bucketTime);
            bucket.sum += Number(record.value) || 0;
            bucket.count += 1;
        });

        const result = Array.from(buckets.values())
            .sort((a, b) => a.timestamp - b.timestamp)
            .map(bucket => ({
                timestamp: bucket.timestamp,
                value: bucket.count ? bucket.sum / bucket.count : 0,
                sum: bucket.sum,
                count: bucket.count
            }));

        return result;
    }

    function downsampleData(records, maxPoints) {
        if (records.length <= maxPoints) return records;

        const step = Math.ceil(records.length / maxPoints);
        const downsampled = [];
        for (let i = 0; i < records.length; i += step) {
            downsampled.push(records[i]);
        }
        return downsampled.length > maxPoints ? downsampled.slice(0, maxPoints) : downsampled;
    }

    function aggregateAverageByHour(records) {
        // Deprecated, use aggregateAverageByInterval instead
        return aggregateAverageByInterval(records, 60);
    }

    // Move Logic
    function startChartMove(event, index) {
        event.stopPropagation();
        if (isMovingChart) {
            // If already moving, this click might be the "drop" click if on the same button?
            // But usually we want the drop click to be anywhere.
            // Let's assume clicking the button again cancels or drops.
            finishChartMove();
            return;
        }

        isMovingChart = true;
        movingChartIndex = index;
        
        const chartCard = chartsContainer.querySelector(`[data-chart-index="${index}"]`);
        if (chartCard) {
            chartCard.classList.add('is-moving-source');
            // Create placeholder immediately
            movePlaceholder = createDragPlaceholder(chartCard);
            // Insert placeholder after current card initially
            chartCard.after(movePlaceholder);
        }

        document.body.style.cursor = 'move';
        
        // Add global listeners
        document.addEventListener('mousemove', handleGlobalMouseMove);
        // Use a timeout to prevent the current click from triggering the drop immediately
        setTimeout(() => {
            document.addEventListener('click', handleGlobalClick);
        }, 50);
    }

    function handleGlobalMouseMove(event) {
        if (!isMovingChart || !movePlaceholder) return;
        
        event.preventDefault();
        determinePlaceholderPosition(event.clientX, event.clientY);
        scheduleMasonryLayout();
    }

    function handleGlobalClick(event) {
        if (!isMovingChart) return;
        
        // Commit move
        finishChartMove(true);
    }

    function finishChartMove(save = false) {
        isMovingChart = false;
        document.body.style.cursor = '';
        document.removeEventListener('mousemove', handleGlobalMouseMove);
        document.removeEventListener('click', handleGlobalClick);

        const chartCard = chartsContainer.querySelector(`[data-chart-index="${movingChartIndex}"]`);
        if (chartCard) {
            chartCard.classList.remove('is-moving-source');
        }

        if (save && movePlaceholder && movingChartIndex !== null) {
            const insertionIndex = getPlaceholderTargetIndex();
            // Adjust index because the source element is still in the DOM
            // If we move item 5 to pos 2, it becomes 2.
            // If we move item 2 to pos 5, it becomes 5.
            
            // Current order without the moving item
            const currentOrder = chartConfig.order.filter(idx => idx !== movingChartIndex);
            const targetIndex = clampNumber(insertionIndex, 0, currentOrder.length);
            
            currentOrder.splice(targetIndex, 0, movingChartIndex);
            chartConfig.order = currentOrder;
            persistChartConfig();
            
            // Re-render to reflect order
            createMultipleSensorCharts();
        } else {
            // Cancelled
            removeDragPlaceholder();
            scheduleMasonryLayout();
        }

        movingChartIndex = null;
        movePlaceholder = null;
    }

    // Drag handlers removed
    // ensureChartDragContainer, handleContainerDragEnter, handleContainerDragOver, handleContainerDrop, addDragAndDropHandlers removed

    function addChartResizeHandler(element, index) {
        const resizeHandle = element.querySelector('.chart-resize-handle');
        if (!resizeHandle) return;

        let isResizing = false;
        let startHeight = 0;
        let startY = 0;
        let startX = 0;
        let resizeRaf = null;
        let widthPresetIndex = 0;
        let lastAppliedWidthPreset = 'auto';
        let lastResizedHeight = 0;
        let lastResizedWidth = 'auto';
        let pendingResize = false;
        let previewBox = null;
        let previewLabel = null;

        const scheduleChartResize = () => {
            if (resizeRaf) {
                cancelAnimationFrame(resizeRaf);
            }
            resizeRaf = requestAnimationFrame(() => {
                if (pendingResize) {
                    const chart = chartInstances.get(index);
                    if (chart) {
                        chart.resize();
                    }
                    pendingResize = false;
                }
                scheduleMasonryLayout(element);
                resizeRaf = null;
            });
        };

        const ensurePreviewBox = () => {
            if (previewBox && element.contains(previewBox)) {
                return previewBox;
            }
            previewBox = document.createElement('div');
            previewBox.className = 'chart-resize-preview';
            previewLabel = document.createElement('div');
            previewLabel.className = 'chart-resize-preview__label';
            previewBox.appendChild(previewLabel);
            element.appendChild(previewBox);
            return previewBox;
        };

        const showPreviewBox = () => {
            const box = ensurePreviewBox();
            box.classList.add('active');
            return box;
        };

        const hidePreviewBox = () => {
            if (previewBox) {
                previewBox.classList.remove('active');
            }
        };

        const updatePreviewMetrics = heightValue => {
            if (!previewBox || !previewLabel) return;
            const heightLabel = Number.isFinite(heightValue) ? `${Math.round(heightValue)}px` : '—';
            const canvasWrapper = element.querySelector('.chart-canvas-wrapper');
            let measuredWidth = 0;
            if (canvasWrapper) {
                measuredWidth = Math.round(canvasWrapper.getBoundingClientRect().width);
            } else if (element) {
                measuredWidth = Math.round(element.getBoundingClientRect().width);
            }
            const widthLabel = measuredWidth > 0 ? `${measuredWidth}px` : '—';
            previewLabel.textContent = `Cao: ${heightLabel} • Rộng: ${widthLabel}`;
        };

        const clearWidthDragPreview = () => {
            element.style.removeProperty('transform');
            element.style.removeProperty('z-index');
        };

        const updateWidthDragPreview = deltaX => {
            if (!deltaX) {
                clearWidthDragPreview();
                return;
            }
            if (element.classList.contains('chart-width-animating')) {
                return;
            }

            const canExpand = widthPresetIndex < WIDTH_PRESET_ORDER.length - 1;
            const canShrink = widthPresetIndex > 0;
            const normalized = clampNumber(Math.abs(deltaX) / WIDTH_DRAG_THRESHOLD, 0, 1);

            if (normalized <= 0.05) {
                clearWidthDragPreview();
                return;
            }

            const expandRange = canExpand ? 0.12 : 0.04;
            const shrinkRange = canShrink ? 0.1 : 0.03;
            let scale = 1;

            if (deltaX > 0) {
                scale = 1 + normalized * expandRange;
            } else if (deltaX < 0) {
                scale = 1 - normalized * shrinkRange;
                scale = Math.max(scale, 0.86);
            }

            element.style.transform = `scaleX(${scale.toFixed(4)})`;
            element.style.zIndex = '4';
        };

        function prepareWidthState() {
            const dims = (chartConfig.chartDimensions && chartConfig.chartDimensions[index]) || {};
            const currentKey = sanitizeWidthPreset(dims.width || element.dataset.widthPreset);
            widthPresetIndex = Math.max(WIDTH_PRESET_ORDER.indexOf(currentKey), 0);
            lastAppliedWidthPreset = currentKey || 'auto';
            lastResizedWidth = lastAppliedWidthPreset;
            applyWidthPresetToCard(element, lastAppliedWidthPreset);
        }

        // Combined height/width resize via bottom-right handle
        resizeHandle.addEventListener('mousedown', e => {
            isResizing = true;
            element.classList.add('resizing');
            startHeight = element.offsetHeight;
            startY = e.clientY;
            startX = e.clientX;
            element.style.userSelect = 'none';
            document.body.style.cursor = 'se-resize';
            clearWidthDragPreview();
            prepareWidthState();
            lastResizedHeight = startHeight;
            pendingResize = false;
            showPreviewBox();
            updatePreviewMetrics(startHeight);
            e.preventDefault();
        });

        document.addEventListener('mousemove', e => {
            if (!isResizing) return;

            const deltaY = e.clientY - startY;
            const tentativeHeight = startHeight + deltaY;
            const snappedHeight = snapHeightToPreset(tentativeHeight);
            if (Number.isFinite(snappedHeight)) {
                element.style.height = `${snappedHeight}px`;
                chartHeights.set(index, snappedHeight);
                if (snappedHeight !== lastResizedHeight) {
                    lastResizedHeight = snappedHeight;
                    pendingResize = true;
                }
            }

            const deltaX = e.clientX - startX;
            updateWidthDragPreview(deltaX);
            if (Math.abs(deltaX) >= WIDTH_DRAG_THRESHOLD) {
                const direction = deltaX > 0 ? 1 : -1;
                const animationDirection = direction > 0 ? 'expand' : 'shrink';
                const nextIndex = clampNumber(widthPresetIndex + direction, 0, WIDTH_PRESET_ORDER.length - 1);
                if (nextIndex !== widthPresetIndex) {
                    widthPresetIndex = nextIndex;
                    lastAppliedWidthPreset = WIDTH_PRESET_ORDER[widthPresetIndex];
                    if (lastAppliedWidthPreset !== lastResizedWidth) {
                        lastResizedWidth = lastAppliedWidthPreset;
                        pendingResize = true;
                        clearWidthDragPreview();
                        triggerWidthPresetAnimation(element, animationDirection);
                    }
                    applyWidthPresetToCard(element, lastAppliedWidthPreset);
                    startX = e.clientX;
                }
            }

            if (pendingResize) {
                scheduleChartResize();
            }

            const heightForPreview = Number.isFinite(snappedHeight) ? snappedHeight : lastResizedHeight || startHeight;
            updatePreviewMetrics(heightForPreview);
        });

        document.addEventListener('mouseup', () => {
            if (!isResizing) return;
            isResizing = false;
            element.classList.remove('resizing');
            hidePreviewBox();
            element.style.userSelect = 'auto';
            document.body.style.cursor = 'auto';
            clearWidthDragPreview();
            if (resizeRaf) {
                cancelAnimationFrame(resizeRaf);
                resizeRaf = null;
            }

            const finalHeight = snapHeightToPreset(parseInt(element.style.height, 10));
            element.style.height = `${finalHeight}px`;
            if (finalHeight === DEFAULT_CHART_HEIGHT) {
                chartHeights.delete(index);
            } else {
                chartHeights.set(index, finalHeight);
            }

            if (!chartConfig.chartDimensions) {
                chartConfig.chartDimensions = {};
            }
            const stored = chartConfig.chartDimensions[index] || {};
            const storedCanvasWidth = sanitizeCanvasWidthPx(stored.canvasWidthPx);
            const updatedDimensions = {
                height: finalHeight,
                width: lastAppliedWidthPreset
            };
            if (storedCanvasWidth) {
                updatedDimensions.canvasWidthPx = storedCanvasWidth;
            }
            chartConfig.chartDimensions[index] = updatedDimensions;

            // Apply to DOM
            const chartCard = chartsContainer.querySelector(`[data-chart-index="${currentChartResizeIndex}"]`);
            if (chartCard) {
                chartCard.style.height = `${snappedHeight}px`;
                applyWidthPresetToCard(chartCard, widthKey);
                applyCanvasWidthToCard(chartCard, widthPx);
                scheduleMasonryLayout(chartCard);
            }
            
            // Trigger chart redraw
            const chart = chartInstances.get(currentChartResizeIndex);
            if (chart) {
                requestAnimationFrame(() => {
                    chart.resize();
                    scheduleMasonryLayout(chartCard);
                });
            }

            persistChartConfig();
            closeChartResizeModal();
        });
    }

    function openChartConfigModal(index) {
        if (index === undefined || index === null) return;
        currentConfigChartIndex = index;
        
        chartConfig = normalizeChartConfig(loadChartConfig());
        
        const modalTitle = document.getElementById('chartConfigModalTitle');
        if (modalTitle) {
            modalTitle.textContent = `Cấu hình ${chartConfig.names[index] || `Biểu đồ ${index + 1}`}`;
        }

        generateSingleChartConfig(index);
        chartConfigModal.classList.add('active');
    }

    function closeChartConfigModal() {
        chartConfigModal.classList.remove('active');
        currentConfigChartIndex = null;
    }

    function generateSingleChartConfig(i) {
        refreshRealtimeCaches();
        const contentContainer = document.getElementById('chartConfigContent');
        if (!contentContainer) return;

        contentContainer.innerHTML = '';

        const perChartCfg = chartConfig.perChartConfig?.[i] || {};
        const chartSensorConfig = perChartCfg.sensorConfig || {};
        const axisRanges = perChartCfg.axisRanges || {};
        const nameColor = perChartCfg.nameColor || DEFAULT_NAME_COLOR;
        const averageValue = perChartCfg.averageValue || 1;
        const averageUnit = perChartCfg.averageUnit || 'minute';
        const currentName = chartConfig.names[i] || `Biểu đồ ${i + 1}`;

        // Only use sensors from database
        const allAvailableSensors = new Map();
        allSensors.forEach(sensor => {
            allAvailableSensors.set(String(sensor.id), sensor);
        });

        // Build sensor color HTML
        let sensorConfigHTML = '<div class="form-section"><h3>Chọn Cảm Biến & Màu sắc</h3><div id="sensorConfig' + i + '" class="sensor-config-container">';
        
        Array.from(allAvailableSensors.values()).forEach(sensor => {
            const sensorId = String(sensor.id);
            const sensorCfg = chartSensorConfig[sensorId] || {};
            const isChecked = sensorCfg.enabled ? 'checked' : '';
            const selectedColor = sensorCfg.color || '#0ea5e9';
            const typeLabel = getSensorTypeLabel(sensor);
            
            sensorConfigHTML += `
                <div class="sensor-config-item">
                    <input type="checkbox" class="sensor-checkbox" data-chart="${i}" data-sensor="${sensorId}" ${isChecked}>
                    <span class="sensor-config-label">${sensor.name || `Cảm biến #${sensorId}`} (${typeLabel})</span>
                    <div class="color-picker-group">
                        <span style="color:#666; font-size:0.9em;">Màu:</span>
                        <div class="color-option chart-color-1" data-chart="${i}" data-sensor="${sensorId}" data-color="#0ea5e9" ${selectedColor === '#0ea5e9' ? 'class="color-option chart-color-1 active"' : 'class="color-option chart-color-1"'}></div>
                        <div class="color-option chart-color-2" data-chart="${i}" data-sensor="${sensorId}" data-color="#10b981" ${selectedColor === '#10b981' ? 'class="color-option chart-color-2 active"' : 'class="color-option chart-color-2"'}></div>
                        <div class="color-option chart-color-3" data-chart="${i}" data-sensor="${sensorId}" data-color="#f59e0b" ${selectedColor === '#f59e0b' ? 'class="color-option chart-color-3 active"' : 'class="color-option chart-color-3"'}></div>
                        <div class="color-option chart-color-4" data-chart="${i}" data-sensor="${sensorId}" data-color="#ef4444" ${selectedColor === '#ef4444' ? 'class="color-option chart-color-4 active"' : 'class="color-option chart-color-4"'}></div>
                        <div class="color-option chart-color-5" data-chart="${i}" data-sensor="${sensorId}" data-color="#8b5cf6" ${selectedColor === '#8b5cf6' ? 'class="color-option chart-color-5 active"' : 'class="color-option chart-color-5"'}></div>
                        <div class="color-option chart-color-6" data-chart="${i}" data-sensor="${sensorId}" data-color="#ec4899" ${selectedColor === '#ec4899' ? 'class="color-option chart-color-6 active"' : 'class="color-option chart-color-6"'}></div>
                    </div>
                </div>
            `;
        });
        
        sensorConfigHTML += '</div></div>';

        contentContainer.innerHTML = `
            <div class="form-section">
                <h3>Tên Biểu đồ</h3>
                <div class="form-group">
                    <label for="chartName${i}">Tên hiển thị:</label>
                    <input type="text" id="chartName${i}" class="form-control" value="${currentName}">
                </div>
                <div class="form-group">
                    <label for="chartNameColor${i}">Màu tên biểu đồ:</label>
                    <input type="color" id="chartNameColor${i}" class="form-control chart-color-picker" value="${nameColor}">
                </div>
            </div>

            <div class="form-section">
                <h3>Cấu hình Dữ liệu</h3>
                <div class="form-group">
                    <label>Khoảng thời gian tính trung bình:</label>
                    <div style="display: flex; gap: 10px;">
                        <input type="number" id="averageValue${i}" class="form-control" min="1" value="${averageValue}" style="flex: 1;">
                        <select id="averageUnit${i}" class="form-control" style="flex: 1;">
                            <option value="second" ${averageUnit === 'second' ? 'selected' : ''}>Giây</option>
                            <option value="minute" ${averageUnit === 'minute' ? 'selected' : ''}>Phút</option>
                            <option value="hour" ${averageUnit === 'hour' ? 'selected' : ''}>Giờ</option>
                        </select>
                    </div>
                    <small style="color: #666;">Chỉ áp dụng khi chế độ dữ liệu là "Trung bình"</small>
                </div>
            </div>

            <div class="form-section">
                <h3>Loại Biểu đồ</h3>
                <div class="form-group">
                    <select id="chartType${i}" class="form-control">
                        <option value="line" ${perChartCfg.type === 'line' ? 'selected' : ''}>Đường (Line)</option>
                        <option value="bar" ${perChartCfg.type === 'bar' ? 'selected' : ''}>Cột (Bar)</option>
                    </select>
                </div>
            </div>

            <div class="form-section">
                <h3>Nhãn Trục</h3>
                <div class="chart-config-fields">
                    <div class="form-group">
                        <label for="axisXLabel${i}">Trục X (Hoành):</label>
                        <input type="text" id="axisXLabel${i}" class="form-control" placeholder="Ví dụ: Thời gian" value="${perChartCfg.axisXLabel || 'Thời gian'}">
                    </div>
                    <div class="form-group">
                        <label for="axisYLabel${i}">Trục Y (Tung):</label>
                        <input type="text" id="axisYLabel${i}" class="form-control" placeholder="Ví dụ: Giá trị" value="${perChartCfg.axisYLabel || 'Giá trị'}">
                    </div>
                </div>
            </div>

            <div class="form-section">
                <h3>Hiển thị Lưới</h3>
                <div class="form-group checkbox-row">
                    <div class="checkbox-group">
                        <input type="checkbox" id="gridX${i}" ${perChartCfg.showGridX !== false ? 'checked' : ''}>
                        <label for="gridX${i}">Hiển thị lưới Trục X (Ngang)</label>
                    </div>
                    <div class="checkbox-group">
                        <input type="checkbox" id="gridY${i}" ${perChartCfg.showGridY !== false ? 'checked' : ''}>
                        <label for="gridY${i}">Hiển thị lưới Trục Y (Dọc)</label>
                    </div>
                </div>
            </div>

            <div class="form-section">
                <h3>Giới hạn Trục</h3>
                <div class="chart-config-fields">
                    <div class="form-group">
                        <label for="axisXMin${i}">Trục X - Bắt đầu:</label>
                        <input type="datetime-local" id="axisXMin${i}" class="form-control" value="${axisRanges.xMin || ''}">
                    </div>
                    <div class="form-group">
                        <label for="axisXMax${i}">Trục X - Kết thúc:</label>
                        <input type="datetime-local" id="axisXMax${i}" class="form-control" value="${axisRanges.xMax || ''}">
                    </div>
                    <div class="form-group">
                        <label for="axisYMin${i}">Trục Y - Nhỏ nhất:</label>
                        <input type="number" step="any" id="axisYMin${i}" class="form-control" placeholder="Tự động" value="${axisRanges.yMin !== '' && axisRanges.yMin !== undefined ? axisRanges.yMin : ''}">
                    </div>
                    <div class="form-group">
                        <label for="axisYMax${i}">Trục Y - Lớn nhất:</label>
                        <input type="number" step="any" id="axisYMax${i}" class="form-control" placeholder="Tự động" value="${axisRanges.yMax !== '' && axisRanges.yMax !== undefined ? axisRanges.yMax : ''}">
                    </div>
                </div>
                <small>Để trống để Chart.js tự động tính toán phạm vi.</small>
            </div>

            ${sensorConfigHTML}
        `;

        // Attach event listeners for sensor checkboxes and color options
        contentContainer.querySelectorAll('.sensor-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const chartIdx = this.dataset.chart;
                const sensorId = this.dataset.sensor;
                
                if (!chartConfig.perChartConfig[chartIdx].sensorConfig) {
                    chartConfig.perChartConfig[chartIdx].sensorConfig = {};
                }
                
                chartConfig.perChartConfig[chartIdx].sensorConfig[sensorId] = {
                    enabled: this.checked,
                    color: chartConfig.perChartConfig[chartIdx].sensorConfig[sensorId]?.color || '#0ea5e9'
                };
            });
        });

        contentContainer.querySelectorAll('.color-option').forEach(colorBtn => {
            colorBtn.addEventListener('click', function() {
                const chartIdx = this.dataset.chart;
                const sensorId = this.dataset.sensor;
                const color = this.dataset.color;
                
                if (!chartConfig.perChartConfig[chartIdx].sensorConfig) {
                    chartConfig.perChartConfig[chartIdx].sensorConfig = {};
                }
                
                chartConfig.perChartConfig[chartIdx].sensorConfig[sensorId] = {
                    enabled: true,
                    color: color
                };

                // Update UI
                contentContainer.querySelectorAll(`[data-chart="${chartIdx}"][data-sensor="${sensorId}"]`).forEach(el => {
                    if (el.classList.contains('color-option')) {
                        el.classList.remove('active');
                    }
                });
                this.classList.add('active');
                
                // Make sure checkbox is checked
                const checkbox = contentContainer.querySelector(`.sensor-checkbox[data-chart="${chartIdx}"][data-sensor="${sensorId}"]`);
                if (checkbox) checkbox.checked = true;
            });
        });
    }

    async function applyChartConfig() {
        if (currentConfigChartIndex === null) return;
        
        const i = currentConfigChartIndex;
        
        // Update Name
        const nameInput = document.getElementById(`chartName${i}`);
        if (nameInput) {
            chartConfig.names[i] = nameInput.value.trim() || `Biểu đồ ${i + 1}`;
        }

        // Initialize perChartConfig if not exists
        if (!chartConfig.perChartConfig) {
            chartConfig.perChartConfig = {};
        }

        const existing = chartConfig.perChartConfig[i] || createDefaultPerChartConfig();
        
        const xMinInput = document.getElementById(`axisXMin${i}`)?.value;
        const xMaxInput = document.getElementById(`axisXMax${i}`)?.value;
        const yMinInput = document.getElementById(`axisYMin${i}`)?.value;
        const yMaxInput = document.getElementById(`axisYMax${i}`)?.value;
        const nameColorInput = document.getElementById(`chartNameColor${i}`)?.value;
        const avgValueInput = document.getElementById(`averageValue${i}`)?.value;
        const avgUnitInput = document.getElementById(`averageUnit${i}`)?.value;

        chartConfig.perChartConfig[i] = {
            ...existing,
            type: document.getElementById(`chartType${i}`)?.value || 'line',
            averageValue: parseInt(avgValueInput, 10) || 1,
            averageUnit: avgUnitInput || 'minute',
            showGridX: document.getElementById(`gridX${i}`)?.checked !== false,
            showGridY: document.getElementById(`gridY${i}`)?.checked !== false,
            axisXLabel: document.getElementById(`axisXLabel${i}`)?.value || 'Thời gian',
            axisYLabel: document.getElementById(`axisYLabel${i}`)?.value || 'Giá trị',
            axisRanges: {
                xMin: sanitizeDateTimeString(xMinInput),
                xMax: sanitizeDateTimeString(xMaxInput),
                yMin: sanitizeNumericString(yMinInput),
                yMax: sanitizeNumericString(yMaxInput)
            },
            nameColor: nameColorInput && nameColorInput.trim() ? nameColorInput.trim() : DEFAULT_NAME_COLOR,
            sensorConfig: existing.sensorConfig || {}
        };

        // Update selected sensors list for global tracking (optional, but good for consistency)
        // We iterate all charts to rebuild the global list
        const allSelected = new Set();
        Object.values(chartConfig.perChartConfig).forEach(cfg => {
            if (cfg.sensorConfig) {
                Object.keys(cfg.sensorConfig).forEach(sid => {
                    if (cfg.sensorConfig[sid].enabled) allSelected.add(sid);
                });
            }
        });
        chartConfig.selectedSensors = Array.from(allSelected);

        chartConfig = normalizeChartConfig(chartConfig);
        persistChartConfig();
        closeChartConfigModal();
        
        // Render charts
        await createMultipleSensorCharts();
    }

    function downloadChartImage(index) {
        const chart = chartInstances.get(index);
        if (!chart) return;
        
        // Get canvas from chart
        const canvas = chart.canvas;
        if (!canvas) {
            console.error('Canvas not found for chart', index);
            return;
        }
        
        // Convert canvas to blob
        canvas.toBlob(blob => {
            if (!blob) {
                console.error('Failed to create blob');
                return;
            }
            
            // Create URL from blob
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${chartConfig.names[index] || 'chart'}_${Date.now()}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }, 'image/png', 1.0);
    }

    function deleteChart(index) {
        // Check if it's the last chart
        if (chartConfig.count <= 1) {
            alert('Phải có ít nhất 1 biểu đồ. Không thể xoá biểu đồ cuối cùng.');
            return;
        }

        // Confirm deletion
        const chartName = chartConfig.names[index] || `Biểu đồ ${index + 1}`;
        if (!confirm(`Bạn có chắc muốn xoá "${chartName}" không?`)) {
            return;
        }

        // Remove from order array and reindex remaining entries
        chartConfig.order = chartConfig.order
            .filter(idx => idx !== index)
            .map(idx => (idx > index ? idx - 1 : idx));

        // Decrease count
        chartConfig.count -= 1;

        // Reindex stored names so they follow the new order
        if (!Array.isArray(chartConfig.names)) {
            chartConfig.names = [];
        }
        chartConfig.names.splice(index, 1);
        for (let i = chartConfig.names.length; i < chartConfig.count; i++) {
            chartConfig.names[i] = `Biểu đồ ${i + 1}`;
        }
        chartConfig.names = chartConfig.names.slice(0, chartConfig.count);
        if (chartConfig.count === 1) {
            chartConfig.names = [chartConfig.names[0] || 'Biểu đồ 1'];
        }

        // Reindex per-chart configs and dimensions
        chartConfig.perChartConfig = shiftIndexedObject(chartConfig.perChartConfig, index);
        for (let i = 0; i < chartConfig.count; i++) {
            if (!chartConfig.perChartConfig[i]) {
                chartConfig.perChartConfig[i] = createDefaultPerChartConfig();
            }
        }

        chartConfig.chartDimensions = shiftIndexedObject(chartConfig.chartDimensions, index);

        // Reindex stored heights
        const updatedHeights = new Map();
        chartHeights.forEach((value, key) => {
            if (key === index) {
                return;
            }
            const nextKey = key > index ? key - 1 : key;
            updatedHeights.set(nextKey, value);
        });
        chartHeights.clear();
        updatedHeights.forEach((value, key) => chartHeights.set(key, value));

        // Ensure order includes every chart index exactly once
        const orderSeen = new Set();
        chartConfig.order = chartConfig.order.filter(idx => {
            const isValid = Number.isInteger(idx) && idx >= 0 && idx < chartConfig.count && !orderSeen.has(idx);
            if (isValid) {
                orderSeen.add(idx);
            }
            return isValid;
        });
        for (let i = 0; i < chartConfig.count; i++) {
            if (!orderSeen.has(i)) {
                chartConfig.order.push(i);
                orderSeen.add(i);
            }
        }

        // Persist changes
        persistChartConfig();

        // Recreate charts
        createMultipleSensorCharts();
    }

    function createEmptyState(message) {
        const wrapper = document.createElement('div');
        wrapper.className = 'empty-state';

        const icon = document.createElement('span');
        icon.className = 'empty-state-icon';
        icon.textContent = 'ℹ️';

        const text = document.createElement('p');
        text.className = 'empty-state-text';
        text.textContent = message;

        wrapper.appendChild(icon);
        wrapper.appendChild(text);
        return wrapper;
    }

    function formatRelativeTime(timestamp) {
        if (!timestamp) return 'Không xác định';
        if (typeof getRelativeTime === 'function') {
            return getRelativeTime(timestamp);
        }
        const date = new Date(timestamp);
        if (Number.isNaN(date.getTime()) || date.getTime() === 0) {
            return 'Không xác định';
        }
        return date.toLocaleString('vi-VN');
    }

    function formatDateTimeLocal(date) {
        if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
            return '';
        }
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    function getDateValue(value) {
        if (!value) return null;
        const date = new Date(value);
        const time = date.getTime();
        return (Number.isNaN(time) || time === 0) ? null : time;
    }

    function getTimeRangeInMs(range) {
        const found = TIME_RANGES.find(r => r.value === range);
        return found ? found.ms : 24 * 60 * 60 * 1000;
    }

    function buildLatestSensorDataMap() {
        if (lastLatestSensorMap && lastLatestSensorMap.timestamp === allSensorData.length) {
            return lastLatestSensorMap.map;
        }
        
        const map = new Map();
        allSensorData.forEach(entry => {
            const id = String(entry.sensor_id);
            const timestamp = getDateValue(entry.timestamp);
            if (!map.has(id) || timestamp > map.get(id).timestamp) {
                map.set(id, { ...entry, timestamp });
            }
        });
        
        lastLatestSensorMap = { map, timestamp: allSensorData.length };
        return map;
    }

    function getColorForSensor(sensorId) {
        const id = String(sensorId);
        if (sensorColorMap.has(id)) {
            return sensorColorMap.get(id);
        }
        const color = SENSOR_COLORS[sensorColorMap.size % SENSOR_COLORS.length];
        sensorColorMap.set(id, color);
        return color;
    }

    function hexToRgba(hex, alpha) {
        const sanitized = hex.replace('#', '');
        const bigint = parseInt(sanitized, 16);
        const r = (bigint >> 16) & 255;
        const g = (bigint >> 8) & 255;
        const b = bigint & 255;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function updateLastUpdatedInfo() {
        // Removed
    }

    window.openChartConfigModal = openChartConfigModal;
    window.closeChartConfigModal = closeChartConfigModal;
    window.applyChartConfig = applyChartConfig;
    
    // Chart Resize Functions
    window.openChartResizeModal = function(index) {
        currentChartResizeIndex = index;
        const slider = document.getElementById('chartHeight');
        const widthRange = document.getElementById('chartWidthRange');
        const dims = (chartConfig.chartDimensions && chartConfig.chartDimensions[index]) || {};
        const storedHeight = chartHeights.get(index) || dims.height || DEFAULT_CHART_HEIGHT;
        slider.value = snapHeightToPreset(storedHeight);

        const widthSelect = document.getElementById('chartWidthPreset');
        if (widthSelect) {
            widthSelect.value = sanitizeWidthPreset(dims.width);
        }

        let resolvedWidth = sanitizeCanvasWidthPx(dims.canvasWidthPx);
        if (!resolvedWidth) {
            const chartCard = chartsContainer ? chartsContainer.querySelector(`[data-chart-index="${index}"]`) : null;
            const canvasWrapper = chartCard ? chartCard.querySelector('.chart-canvas-wrapper') : null;
            const measured = canvasWrapper
                ? Math.round(canvasWrapper.getBoundingClientRect().width)
                : Math.round(chartCard ? chartCard.getBoundingClientRect().width : DEFAULT_CANVAS_WIDTH);
            if (Number.isFinite(measured) && measured > 0) {
                resolvedWidth = clampNumber(measured, MIN_CANVAS_WIDTH, MAX_CANVAS_WIDTH);
            } else {
                resolvedWidth = DEFAULT_CANVAS_WIDTH;
            }
        }

        if (widthRange) {
            widthRange.value = resolvedWidth;
        }

        updateResizePreview();
        chartResizeModal.classList.add('active');
    };
    
    window.closeChartResizeModal = function() {
        chartResizeModal.classList.remove('active');
        currentChartResizeIndex = null;
    };
    
    window.updateResizePreview = function() {
        const slider = document.getElementById('chartHeight');
        const snappedHeight = snapHeightToPreset(slider.value);
        slider.value = snappedHeight;
        document.getElementById('heightDisplay').textContent = `${snappedHeight} px`;

        const widthRange = document.getElementById('chartWidthRange');
        if (widthRange) {
            const rawWidth = Number(widthRange.value);
            const sanitized = sanitizeCanvasWidthPx(rawWidth);
            const fallbackWidth = sanitizeCanvasWidthPx(Number.isFinite(rawWidth) ? rawWidth : DEFAULT_CANVAS_WIDTH) || DEFAULT_CANVAS_WIDTH;
            const finalWidth = sanitized || fallbackWidth;
            widthRange.value = finalWidth;
            const widthDisplay = document.getElementById('widthDisplay');
            if (widthDisplay) {
                widthDisplay.textContent = `${finalWidth} px`;
            }
        }
    };
    
    window.setChartHeight = function(height) {
        const slider = document.getElementById('chartHeight');
        slider.value = snapHeightToPreset(height);
        updateResizePreview();
    };
    
    window.setChartWidth = function(width) {
        const widthRange = document.getElementById('chartWidthRange');
        const sanitized = sanitizeCanvasWidthPx(width);
        widthRange.value = sanitized;
        updateResizePreview();
    };
    
    window.applyChartResize = function() {
        if (currentChartResizeIndex === null) return;
        
        const slider = document.getElementById('chartHeight');
        const snappedHeight = snapHeightToPreset(slider.value);
        slider.value = snappedHeight;
        if (snappedHeight === DEFAULT_CHART_HEIGHT) {
            chartHeights.delete(currentChartResizeIndex);
        } else {
            chartHeights.set(currentChartResizeIndex, snappedHeight);
        }

        const widthPreset = document.getElementById('chartWidthPreset');
        const widthKey = sanitizeWidthPreset(widthPreset ? widthPreset.value : 'auto');
        const widthRange = document.getElementById('chartWidthRange');
        const widthPx = sanitizeCanvasWidthPx(widthRange ? widthRange.value : null);
        if (widthRange && widthPx) {
            widthRange.value = widthPx;
        }

        if (!chartConfig.chartDimensions) {
            chartConfig.chartDimensions = {};
        }
        const updatedDims = {
            height: snappedHeight,
            width: widthKey
        };
        if (widthPx) {
            updatedDims.canvasWidthPx = widthPx;
        }
        chartConfig.chartDimensions[currentChartResizeIndex] = updatedDims;

        // Apply to DOM
        const chartCard = chartsContainer.querySelector(`[data-chart-index="${currentChartResizeIndex}"]`);
        if (chartCard) {
            chartCard.style.height = `${snappedHeight}px`;
            applyWidthPresetToCard(chartCard, widthKey);
            applyCanvasWidthToCard(chartCard, widthPx);
            scheduleMasonryLayout(chartCard);
        }
        
        // Trigger chart redraw
        const chart = chartInstances.get(currentChartResizeIndex);
        if (chart) {
            requestAnimationFrame(() => {
                chart.resize();
                scheduleMasonryLayout(chartCard);
            });
        }

        persistChartConfig();
        closeChartResizeModal();
    };

    document.addEventListener('realtimeSensorData', (e) => {
        const updates = e.detail.updates || [];
        
        // 1. Update Buffer
        updates.forEach(u => {
            // Ensure timestamp is valid
            if (!u.timestamp) u.timestamp = new Date().toISOString();
            sensorHistoryBuffer.push(u);
        });
        
        // Prune buffer
        if (sensorHistoryBuffer.length > MAX_BUFFER_SIZE) {
            sensorHistoryBuffer = sensorHistoryBuffer.slice(-MAX_BUFFER_SIZE);
        }

        refreshRealtimeCaches();
        updateSummaryCards();

        if (currentStatsView === 'devices') {
            displayDevicesTable();
        } else if (currentStatsView === 'sensors') {
            displaySensorsTable();
        }
        
        // 2. Efficient Chart Update
        updateChartsRealtime(updates);
    });

    document.addEventListener('realtimeStatusTick', () => {
        refreshRealtimeCaches();
        updateSummaryCards();

        if (currentStatsView === 'devices') {
            displayDevicesTable();
        }
    });
})();