/**
 * reports.js
 * Handles report generation, visualization, and statistics
 */

// Chart instances
let chartInstances = {};

// DOM Elements
const elements = {
    // Stats
    activeStat: document.getElementById('reportsActiveDevices'),
    totalDevicesStat: document.getElementById('reportsTotalDevices'),
    offlineStat: document.getElementById('reportsOfflineDevices'),
    sensorStat: document.getElementById('reportsTotalSensors'),
    dataStat: document.getElementById('reportsDataCount'),
    uptimeStat: document.getElementById('reportsUptime'),
    
    // Report Builder
    reportTypeSelect: document.getElementById('reportTypeSelect'),
    reportRangeSelect: document.getElementById('reportRangeSelect'),
    reportDeviceSelect: document.getElementById('reportDeviceSelect'),
    reportFormatSelect: document.getElementById('reportFormatSelect'),
    reportStartInput: document.getElementById('reportStartInput'),
    reportEndInput: document.getElementById('reportEndInput'),
    reportGenerateBtn: document.getElementById('reportGenerateBtn'),
    reportResetBtn: document.getElementById('reportResetBtn'),
    dateCustomGroup: document.querySelector('.form-group-dates'),
    
    // Preview
    reportPreviewCard: document.getElementById('reportPreviewCard'),
    reportPreviewTitle: document.getElementById('reportPreviewTitle'),
    reportPreviewMeta: document.getElementById('reportPreviewMeta'),
    reportPreviewContent: document.getElementById('reportPreviewContent'),
    reportCloseBtn: document.getElementById('reportCloseBtn'),
    reportDownloadBtn: document.getElementById('reportDownloadBtn'),
    reportPrintBtn: document.getElementById('reportPrintBtn'),
    
    // History
    reportsHistoryBody: document.getElementById('reportsHistoryBody')
};

/**
 * Initialize on page load
 */
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Reports page loaded');
    
    setupEventListeners();
    
    // Wait for Chart.js to load
    if (typeof Chart !== 'undefined') {
        await loadReportData();
        // Reload every 30 seconds
        setInterval(loadReportData, 30000);
    } else {
        console.warn('Chart.js not loaded yet');
        setTimeout(() => loadReportData(), 1000);
    }
    
    // Load devices for the select dropdown
    loadDevicesForSelect();
});

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Toggle custom date inputs
    if (elements.reportRangeSelect) {
        elements.reportRangeSelect.addEventListener('change', function() {
            if (this.value === 'custom') {
                elements.dateCustomGroup.classList.add('active');
            } else {
                elements.dateCustomGroup.classList.remove('active');
            }
        });
    }
    
    // Generate report button
    if (elements.reportGenerateBtn) {
        elements.reportGenerateBtn.addEventListener('click', generateReport);
    }
    
    // Reset button
    if (elements.reportResetBtn) {
        elements.reportResetBtn.addEventListener('click', resetReportForm);
    }
    
    // Close preview button
    if (elements.reportCloseBtn) {
        elements.reportCloseBtn.addEventListener('click', function() {
            elements.reportPreviewCard.hidden = true;
        });
    }
    
    // Print button
    if (elements.reportPrintBtn) {
        elements.reportPrintBtn.addEventListener('click', function() {
            window.print();
        });
    }
    
    // Download button (simulation)
    if (elements.reportDownloadBtn) {
        elements.reportDownloadBtn.addEventListener('click', function() {
            showNotification('Đang tải xuống báo cáo...', 'info');
            setTimeout(() => {
                showNotification('Tải xuống hoàn tất', 'success');
            }, 1500);
        });
    }
}

/**
 * Load devices into the select dropdown
 */
async function loadDevicesForSelect() {
    if (!elements.reportDeviceSelect) return;
    
    try {
        const devices = await fetchDevices();
        
        // Keep the first option (All devices)
        elements.reportDeviceSelect.innerHTML = '<option value="">Tất cả thiết bị</option>';
        
        devices.forEach(device => {
            const option = document.createElement('option');
            option.value = device.id;
            option.textContent = device.name || device.id;
            elements.reportDeviceSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading devices for select:', error);
    }
}

/**
 * Load and display report data (Stats & Charts)
 */
async function loadReportData() {
    try {
        console.log('🔄 Loading report data...');
        
        const devices = await fetchDevices();
        const sensors = await fetchSensors();
        const sensorData = await fetchSensorData();

        // Update statistics
        updateStatistics(devices, sensors, sensorData);

        // Create charts
        createSensorChart(sensorData, sensors);
        createDeviceChart(devices);

        console.log('✅ Report data loaded successfully');
    } catch (error) {
        console.error('❌ Error loading report data:', error);
    }
}

/**
 * Update statistics cards
 */
function updateStatistics(devices, sensors, sensorData) {
    const activeDevices = devices.filter(d => d.status === 'online').length;
    const offlineDevices = devices.filter(d => d.status === 'offline').length;
    
    // Calculate uptime (mock calculation based on online/total)
    const totalDevices = devices.length;
    const uptime = totalDevices > 0 ? Math.round((activeDevices / totalDevices) * 100) : 0;
    
    if (elements.activeStat) elements.activeStat.textContent = activeDevices;
    if (elements.totalDevicesStat) elements.totalDevicesStat.textContent = totalDevices;
    if (elements.offlineStat) elements.offlineStat.textContent = offlineDevices;
    if (elements.sensorStat) elements.sensorStat.textContent = sensors.length;
    if (elements.dataStat) elements.dataStat.textContent = sensorData.length;
    if (elements.uptimeStat) elements.uptimeStat.textContent = `${uptime}%`;
}

/**
 * Create sensor data trend chart
 */
function createSensorChart(data, sensors) {
    const ctx = document.getElementById('reportSensorChart');
    if (!ctx) return;
    
    if (!data || data.length === 0) {
        console.warn('No sensor data available');
        return;
    }

    // Group data by sensor type
    const sensorTypeData = {};
    const sensorMap = {};

    sensors.forEach(sensor => {
        sensorMap[sensor.id] = sensor;
    });

    data.forEach(record => {
        const sensor = sensorMap[record.sensor_id];
        if (!sensor) return;

        const type = sensor.sensor_type;
        if (!sensorTypeData[type]) {
            sensorTypeData[type] = [];
        }
        sensorTypeData[type].push(record.value);
    });

    // Calculate averages
    const labels = Object.keys(sensorTypeData);
    const avgData = labels.map(type => {
        const values = sensorTypeData[type];
        return (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2);
    });

    // Destroy old chart if exists
    if (chartInstances.sensorChart) {
        chartInstances.sensorChart.destroy();
    }

    // Create new chart
    chartInstances.sensorChart = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Giá Trị Trung Bình',
                data: avgData,
                backgroundColor: [
                    '#3498db',
                    '#2ecc71',
                    '#f39c12',
                    '#e74c3c',
                    '#9b59b6',
                    '#1abc9c'
                ].slice(0, labels.length),
                borderRadius: 5,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

/**
 * Create device status chart
 */
function createDeviceChart(devices) {
    const ctx = document.getElementById('reportDeviceChart');
    if (!ctx) return;

    const onlineCount = devices.filter(d => d.status === 'online').length;
    const offlineCount = devices.filter(d => d.status === 'offline').length;

    // Destroy old chart if exists
    if (chartInstances.deviceChart) {
        chartInstances.deviceChart.destroy();
    }

    // Create new chart
    chartInstances.deviceChart = new Chart(ctx.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: ['Online', 'Offline'],
            datasets: [{
                data: [onlineCount, offlineCount],
                backgroundColor: [
                    '#2ecc71',
                    '#e74c3c'
                ],
                borderColor: ['white', 'white'],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom'
                }
            }
        }
    });
}

/**
 * Generate Report Logic
 */
async function generateReport() {
    const type = elements.reportTypeSelect.value;
    const range = elements.reportRangeSelect.value;
    const deviceId = elements.reportDeviceSelect.value;
    const format = elements.reportFormatSelect.value;
    
    // Show loading
    elements.reportGenerateBtn.disabled = true;
    elements.reportGenerateBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Đang tạo...';
    
    try {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Generate content based on type
        let title = '';
        let content = '';
        const date = new Date().toLocaleDateString('vi-VN');
        
        switch(type) {
            case 'device-status':
                title = 'Báo cáo Trạng thái Thiết bị';
                content = await generateDeviceStatusReport(deviceId);
                break;
            case 'sensor-data':
                title = 'Báo cáo Dữ liệu Cảm biến';
                content = await generateSensorDataReport(deviceId, range);
                break;
            case 'performance':
                title = 'Báo cáo Hiệu suất Hệ thống';
                content = '<p>Hệ thống hoạt động ổn định. CPU load: 12%. Memory usage: 45%.</p>';
                break;
            case 'alerts':
                title = 'Báo cáo Cảnh báo & Sự cố';
                content = '<p>Không có sự cố nghiêm trọng nào được ghi nhận trong khoảng thời gian này.</p>';
                break;
            default:
                title = 'Báo cáo Tổng hợp';
                content = '<p>Nội dung báo cáo tổng hợp...</p>';
        }
        
        // Show preview
        elements.reportPreviewTitle.textContent = title;
        elements.reportPreviewMeta.textContent = `Được tạo ngày ${date} • Định dạng: ${format.toUpperCase()}`;
        elements.reportPreviewContent.innerHTML = content;
        elements.reportPreviewCard.hidden = false;
        
        // Scroll to preview
        elements.reportPreviewCard.scrollIntoView({ behavior: 'smooth' });
        
        // Add to history
        addToHistory(title, range, deviceId);
        
        showNotification('Báo cáo đã được tạo thành công', 'success');
        
    } catch (error) {
        console.error('Error generating report:', error);
        showNotification('Lỗi khi tạo báo cáo', 'error');
    } finally {
        elements.reportGenerateBtn.disabled = false;
        elements.reportGenerateBtn.innerHTML = '<img src="icons/create_white.svg" alt="Generate" class="btn-icon">Tạo báo cáo';
    }
}

/**
 * Generate Device Status Report Content
 */
async function generateDeviceStatusReport(deviceId) {
    const devices = await fetchDevices();
    let filteredDevices = devices;
    
    if (deviceId) {
        filteredDevices = devices.filter(d => d.id == deviceId);
    }
    
    if (filteredDevices.length === 0) return '<p>Không tìm thấy dữ liệu thiết bị.</p>';
    
    let html = `
        <table class="reports-table">
            <thead>
                <tr>
                    <th>Tên thiết bị</th>
                    <th>Loại</th>
                    <th>Vị trí</th>
                    <th>Trạng thái</th>
                    <th>Cập nhật cuối</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    filteredDevices.forEach(d => {
        const statusClass = d.status === 'online' ? 'success' : 'danger';
        const statusText = d.status === 'online' ? 'Online' : 'Offline';
        html += `
            <tr>
                <td><strong>${d.name}</strong></td>
                <td>${d.type}</td>
                <td>${d.location || 'N/A'}</td>
                <td><span class="badge badge-${statusClass}">${statusText}</span></td>
                <td>${new Date(d.last_active || Date.now()).toLocaleString('vi-VN')}</td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    return html;
}

/**
 * Generate Sensor Data Report Content
 */
async function generateSensorDataReport(deviceId, range) {
    // Fetch all data
    let data = await fetchSensorData();
    const sensors = await fetchSensors();
    const sensorMap = Object.fromEntries(sensors.map(s => [s.id, s]));

    // Filter by Device
    if (deviceId) {
        // Find sensors belonging to this device
        const deviceSensorIds = sensors.filter(s => s.device_id == deviceId).map(s => s.id);
        data = data.filter(d => deviceSensorIds.includes(d.sensor_id));
    }

    // Filter by Date Range
    const now = new Date();
    if (range === 'today') {
        const startOfDay = new Date(now.setHours(0,0,0,0));
        data = data.filter(d => new Date(d.timestamp) >= startOfDay);
    } else if (range === 'week') {
        const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        data = data.filter(d => new Date(d.timestamp) >= lastWeek);
    } else if (range === 'month') {
        const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        data = data.filter(d => new Date(d.timestamp) >= lastMonth);
    }
    
    if (data.length === 0) return '<p>Không có dữ liệu cảm biến phù hợp với điều kiện lọc.</p>';
    
    let html = `
        <div class="summary-card info" style="margin-bottom: 16px;">
            <span class="summary-label">Tổng số bản ghi tìm thấy</span>
            <span class="summary-value">${data.length}</span>
        </div>
        <table class="reports-table">
            <thead>
                <tr>
                    <th>Thời gian</th>
                    <th>Cảm biến</th>
                    <th>Giá trị</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    // Sort by timestamp descending and show first 50 records
    data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    data.slice(0, 50).forEach(d => {
        const sensorName = sensorMap[d.sensor_id] ? sensorMap[d.sensor_id].name : d.sensor_id;
        html += `
            <tr>
                <td>${new Date(d.timestamp).toLocaleString('vi-VN')}</td>
                <td>${sensorName}</td>
                <td><strong>${d.value}</strong></td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    if (data.length > 50) {
        html += `<p style="text-align: center; margin-top: 10px; color: #666;">...và ${data.length - 50} bản ghi khác</p>`;
    }
    
    return html;
}

/**
 * Add report to history table
 */
function addToHistory(title, range, deviceId) {
    const tbody = elements.reportsHistoryBody;
    const emptyRow = tbody.querySelector('.empty-row');
    if (emptyRow) emptyRow.remove();
    
    const row = document.createElement('tr');
    const date = new Date().toLocaleString('vi-VN');
    const deviceText = deviceId ? `ID: ${deviceId}` : 'Tất cả';
    
    const rangeMap = {
        'today': 'Hôm nay',
        'week': '7 ngày qua',
        'month': '30 ngày qua',
        'custom': 'Tùy chọn'
    };
    
    row.innerHTML = `
        <td>${title}</td>
        <td>${rangeMap[range] || range}</td>
        <td>${deviceText}</td>
        <td>${date}</td>
        <td>
            <button class="btn-action" title="Xem lại" onclick="showNotification('Tính năng đang phát triển', 'info')">
                <img src="icons/search.svg" alt="View" class="action-icon" style="width: 16px; height: 16px;">
            </button>
        </td>
    `;
    
    tbody.insertBefore(row, tbody.firstChild);
}

/**
 * Reset form
 */
function resetReportForm() {
    elements.reportTypeSelect.value = 'device-status';
    elements.reportRangeSelect.value = 'today';
    elements.reportDeviceSelect.value = '';
    elements.reportFormatSelect.value = 'view';
    elements.dateCustomGroup.classList.remove('active');
    elements.reportPreviewCard.hidden = true;
}

/**
 * Listen for real-time updates
 */
if (typeof socket !== 'undefined' && socket) {
    socket.on('deviceUpdated', () => {
        console.log('🔔 Device updated, refreshing charts');
        loadReportData();
    });

    socket.on('dataAdded', () => {
        console.log('🔔 Data updated, refreshing charts');
        loadReportData();
    });
}
