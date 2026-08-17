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
    
    // Format change listener to update download button label
    if (elements.reportFormatSelect) {
        elements.reportFormatSelect.addEventListener('change', updateDownloadButtonLabel);
    }
    
    // Download button: Real CSV / Excel / PDF file exporter
    if (elements.reportDownloadBtn) {
        elements.reportDownloadBtn.addEventListener('click', downloadCurrentReport);
    }
}

/**
 * Update Download Button Label based on selected format
 */
function updateDownloadButtonLabel() {
    const btnText = document.getElementById('reportDownloadBtnText');
    if (!btnText || !elements.reportFormatSelect) return;
    
    const format = elements.reportFormatSelect.value;
    if (format === 'csv') {
        btnText.textContent = 'Tải CSV (.csv)';
    } else if (format === 'excel') {
        btnText.textContent = 'Tải Excel (.xls)';
    } else if (format === 'pdf') {
        btnText.textContent = 'Xuất PDF / In';
    } else {
        btnText.textContent = 'Tải xuống';
    }
}

/**
 * Download currently previewed report as CSV, Excel (.xls), or PDF
 */
function downloadCurrentReport() {
    const contentDiv = elements.reportPreviewContent;
    if (!contentDiv || !contentDiv.innerHTML.trim()) {
        showNotification('Vui lòng tạo báo cáo trước khi tải xuống!', 'warning');
        return;
    }
    
    const format = elements.reportFormatSelect ? elements.reportFormatSelect.value : 'csv';
    const titleText = elements.reportPreviewTitle ? elements.reportPreviewTitle.textContent.trim() : 'Bao_cao_IoT';
    const sanitizedTitle = titleText.replace(/[^a-zA-Z0-9_\u00C0-\u1EF9]/g, '_').replace(/_+/g, '_');
    const nowStr = new Date().toISOString().split('T')[0];
    const filenameBase = `${sanitizedTitle}_${nowStr}`;
    
    if (format === 'csv') {
        exportContentToCSV(contentDiv, `${filenameBase}.csv`);
    } else if (format === 'excel') {
        exportContentToExcel(contentDiv, `${filenameBase}.xls`, titleText);
    } else if (format === 'pdf') {
        window.print();
    } else {
        exportContentToCSV(contentDiv, `${filenameBase}.csv`);
    }
}

/**
 * Convert HTML Table / Content to UTF-8 CSV with BOM for Vietnamese Excel support
 */
function exportContentToCSV(container, filename) {
    const table = container.querySelector('table');
    let csvRows = [];
    
    if (table) {
        const rows = table.querySelectorAll('tr');
        for (let i = 0; i < rows.length; i++) {
            let rowData = [];
            const cols = rows[i].querySelectorAll('td, th');
            for (let j = 0; j < cols.length; j++) {
                let text = cols[j].innerText.replace(/(\r\n|\n|\r)/gm, ' ').replace(/\s+/g, ' ').trim();
                text = text.replace(/"/g, '""');
                rowData.push('"' + text + '"');
            }
            if (rowData.length > 0) {
                csvRows.push(rowData.join(','));
            }
        }
    } else {
        // Fallback for key-value cards / summary panels
        csvRows.push('"Thuộc tính","Giá trị"');
        const cards = container.querySelectorAll('.panel-card, .stat-item, p');
        cards.forEach(card => {
            let text = card.innerText.replace(/(\r\n|\n|\r)/gm, ' | ').replace(/\s+/g, ' ').trim();
            csvRows.push('"' + text.replace(/"/g, '""') + '"');
        });
    }
    
    if (csvRows.length === 0) {
        showNotification('Không tìm thấy dữ liệu để xuất file CSV!', 'error');
        return;
    }
    
    // Add UTF-8 BOM (\uFEFF) so Excel opens Vietnamese characters correctly
    const csvContent = '\uFEFF' + csvRows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, filename);
    showNotification(`Đã tải xuống tệp CSV: ${filename}`, 'success');
}

/**
 * Convert HTML Table / Content to Excel (.xls/.xlsx compatible HTML format)
 */
function exportContentToExcel(container, filename, sheetName = 'Báo Cáo') {
    const title = elements.reportPreviewTitle ? elements.reportPreviewTitle.textContent : 'Báo cáo Hệ thống IoT';
    const meta = elements.reportPreviewMeta ? elements.reportPreviewMeta.textContent : '';
    
    const table = container.querySelector('table');
    let tableHtml = table ? table.outerHTML : `<div style="padding:10px;">${container.innerHTML}</div>`;
    
    const excelTemplate = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" 
              xmlns:x="urn:schemas-microsoft-com:office:excel" 
              xmlns="http://www.w3.org/TR/REC-html40">
        <head>
            <!--[if gte mso 9]>
            <xml>
                <x:ExcelWorkbook>
                    <x:ExcelWorksheets>
                        <x:ExcelWorksheet>
                            <x:Name>${sheetName.substring(0, 31)}</x:Name>
                            <x:WorksheetOptions>
                                <x:DisplayGridlines/>
                            </x:WorksheetOptions>
                        </x:ExcelWorksheet>
                    </x:ExcelWorksheets>
                </x:ExcelWorkbook>
            </xml>
            <![endif]-->
            <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8"/>
            <style>
                body { font-family: 'Times New Roman', Arial, sans-serif; }
                h2 { color: #1a5276; margin-bottom: 4px; }
                .meta { color: #555; font-size: 12px; margin-bottom: 15px; }
                table { border-collapse: collapse; width: 100%; margin-top: 10px; }
                th { background-color: #2980b9; color: #ffffff; font-weight: bold; border: 1px solid #7f8c8d; padding: 10px; text-align: left; }
                td { border: 1px solid #bdc3c7; padding: 8px; text-align: left; font-size: 13px; }
                .badge-success, .status-ok { color: #27ae60; font-weight: bold; }
                .badge-danger, .status-error { color: #c0392b; font-weight: bold; }
                .badge-warning, .status-warning { color: #d35400; font-weight: bold; }
            </style>
        </head>
        <body>
            <h2>${title}</h2>
            <div class="meta">${meta}</div>
            ${tableHtml}
        </body>
        </html>
    `;
    
    const blob = new Blob([excelTemplate], { type: 'application/vnd.ms-excel;charset=utf-8' });
    triggerBlobDownload(blob, filename);
    showNotification(`Đã tải xuống tệp Excel: ${filename}`, 'success');
}

/**
 * Trigger file download from Blob object
 */
function triggerBlobDownload(blob, filename) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
            case 'esp32-summary':
                title = 'Báo cáo Tổng quan Cảm biến ESP32';
                content = await generateEsp32SummaryReport(deviceId, range);
                break;
            case 'device-status':
                title = 'Báo cáo Trạng thái Thiết bị ESP32';
                content = await generateDeviceStatusReport(deviceId);
                break;
            case 'sensor-data':
                title = 'Báo cáo Dữ liệu Cảm biến Chi tiết';
                content = await generateSensorDataReport(deviceId, range);
                break;
            case 'performance':
                title = 'Báo cáo Hiệu suất Hệ thống & MQTT Broker';
                content = await generatePerformanceReport();
                break;
            case 'alerts':
                title = 'Báo cáo Cảnh báo & Vượt ngưỡng';
                content = await generateAlertsReport(deviceId, range);
                break;
            default:
                title = 'Báo cáo Tổng hợp ESP32';
                content = await generateEsp32SummaryReport(deviceId, range);
        }
        
        // Show preview
        elements.reportPreviewTitle.textContent = title;
        elements.reportPreviewMeta.textContent = `Được tạo ngày ${date} • Định dạng: ${format.toUpperCase()}`;
        elements.reportPreviewContent.innerHTML = content;
        elements.reportPreviewCard.hidden = false;
        
        // Update download button label
        updateDownloadButtonLabel();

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
 * Generate ESP32 Summary Report Content (Temperature, Humidity, Water Level)
 */
async function generateEsp32SummaryReport(deviceId, range) {
    let data = await fetchSensorData();
    const sensors = await fetchSensors();
    const sensorMap = Object.fromEntries(sensors.map(s => [s.id, s]));

    if (deviceId) {
        const deviceSensorIds = sensors.filter(s => s.device_id == deviceId).map(s => s.id);
        data = data.filter(d => deviceSensorIds.includes(d.sensor_id));
    }

    const tempData = [];
    const humData = [];
    const waterData = [];

    data.forEach(d => {
        const sensor = sensorMap[d.sensor_id];
        if (!sensor) return;
        const type = (sensor.sensor_type || '').toUpperCase();
        if (type === 'TEMP' || type === 'TEM') tempData.push(d.value);
        else if (type === 'HUM') humData.push(d.value);
        else if (type === 'WATER') waterData.push(d.value);
    });

    const calcStats = (arr) => {
        if (arr.length === 0) return { avg: 'N/A', min: 'N/A', max: 'N/A', count: 0 };
        const sum = arr.reduce((a, b) => a + b, 0);
        const avg = (sum / arr.length).toFixed(1);
        const min = Math.min(...arr).toFixed(1);
        const max = Math.max(...arr).toFixed(1);
        return { avg, min, max, count: arr.length };
    };

    const tempStats = calcStats(tempData);
    const humStats = calcStats(humData);
    const waterAlerts = waterData.filter(v => v > 0).length;

    let html = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 20px;">
            <div class="panel-card" style="padding: 16px; text-align: center; border-left: 4px solid #e74c3c;">
                <h4 style="margin: 0; color: #666;">🌡️ Nhiệt Độ (ESP32)</h4>
                <p style="font-size: 24px; font-weight: bold; margin: 8px 0; color: #e74c3c;">${tempStats.avg} °C</p>
                <small>Min: ${tempStats.min}°C | Max: ${tempStats.max}°C (${tempStats.count} lần đo)</small>
            </div>
            <div class="panel-card" style="padding: 16px; text-align: center; border-left: 4px solid #3498db;">
                <h4 style="margin: 0; color: #666;">💧 Độ Ẩm (ESP32)</h4>
                <p style="font-size: 24px; font-weight: bold; margin: 8px 0; color: #3498db;">${humStats.avg} %</p>
                <small>Min: ${humStats.min}% | Max: ${humStats.max}% (${humStats.count} lần đo)</small>
            </div>
            <div class="panel-card" style="padding: 16px; text-align: center; border-left: 4px solid #2ecc71;">
                <h4 style="margin: 0; color: #666;">🌊 Mực Nước (Water Level)</h4>
                <p style="font-size: 24px; font-weight: bold; margin: 8px 0; color: ${waterAlerts > 0 ? '#e74c3c' : '#2ecc71'};">
                    ${waterAlerts > 0 ? `${waterAlerts} Cảnh Báo` : 'Bình Thường'}
                </p>
                <small>Tổng số lần đo: ${waterData.length}</small>
            </div>
        </div>
        <p><strong>Cấu hình ESP32 Telemetry Topic:</strong> <code>v1/devices/me/telemetry</code> (Gửi JSON: <code>{"tem": X, "hum": Y, "water": Z}</code>)</p>
    `;

    return html;
}

/**
 * Generate Alerts Report Content
 */
async function generateAlertsReport(deviceId, range) {
    const data = await fetchSensorData();
    const sensors = await fetchSensors();
    const sensorMap = Object.fromEntries(sensors.map(s => [s.id, s]));

    const alerts = [];
    data.forEach(d => {
        const sensor = sensorMap[d.sensor_id];
        if (!sensor) return;
        const type = (sensor.sensor_type || '').toUpperCase();
        
        if ((type === 'TEMP' || type === 'TEM') && d.value > 35) {
            alerts.push({ ...d, type: 'Nhiệt độ cao vượt ngưỡng (>35°C)', severity: 'Cao', sensorName: sensor.name });
        } else if ((type === 'HUM') && d.value > 85) {
            alerts.push({ ...d, type: 'Độ ẩm quá cao (>85%)', severity: 'Trung bình', sensorName: sensor.name });
        } else if (type === 'WATER' && d.value > 0) {
            alerts.push({ ...d, type: 'Cảnh báo mực nước vượt ngưỡng (Báo động)', severity: 'Khẩn cấp', sensorName: sensor.name });
        }
    });

    if (alerts.length === 0) {
        return `<div class="summary-card success" style="padding: 16px; margin-bottom: 16px;">
            ✅ Không có sự cố hoặc cảnh báo vượt ngưỡng nào trong khoảng thời gian này. Hệ thống ESP32 hoạt động an toàn.
        </div>`;
    }

    let html = `
        <div class="summary-card warning" style="margin-bottom: 16px; padding: 12px 16px;">
            ⚠️ Phát hiện <strong>${alerts.length}</strong> sự cố / cảnh báo vượt ngưỡng từ ESP32
        </div>
        <table class="reports-table">
            <thead>
                <tr>
                    <th>Thời gian</th>
                    <th>Cảm biến</th>
                    <th>Giá trị đo</th>
                    <th>Nội dung Cảnh báo</th>
                    <th>Mức độ</th>
                </tr>
            </thead>
            <tbody>
    `;

    alerts.slice(0, 30).forEach(a => {
        const badgeColor = a.severity === 'Khẩn cấp' ? 'danger' : (a.severity === 'Cao' ? 'warning' : 'info');
        html += `
            <tr>
                <td>${new Date(a.timestamp).toLocaleString('vi-VN')}</td>
                <td>${a.sensorName}</td>
                <td><strong>${a.value}</strong></td>
                <td>${a.type}</td>
                <td><span class="badge badge-${badgeColor}">${a.severity}</span></td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    return html;
}

/**
 * Generate System & MQTT Performance Report Content
 */
async function generatePerformanceReport() {
    const devices = await fetchDevices();
    const sensorData = await fetchSensorData();

    return `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 20px;">
            <div class="panel-card" style="padding: 16px;">
                <h4 style="margin: 0; color: #666;">🔌 Giao thức MQTT Broker</h4>
                <p style="font-size: 20px; font-weight: bold; margin: 8px 0; color: #2ecc71;">Cổng 1883 (Đang chạy)</p>
                <small>Dịch vụ Aedes MQTT Broker</small>
            </div>
            <div class="panel-card" style="padding: 16px;">
                <h4 style="margin: 0; color: #666;">📡 TCP Server</h4>
                <p style="font-size: 20px; font-weight: bold; margin: 8px 0; color: #3498db;">Cổng 9000 (Sẵn sàng)</p>
                <small>Nhận gói tin TCP thô</small>
            </div>
            <div class="panel-card" style="padding: 16px;">
                <h4 style="margin: 0; color: #666;">💾 SQLite Database</h4>
                <p style="font-size: 20px; font-weight: bold; margin: 8px 0; color: #9b59b6;">${sensorData.length} bản ghi</p>
                <small>Max Limit: 10,000 (Sliding Window)</small>
            </div>
            <div class="panel-card" style="padding: 16px;">
                <h4 style="margin: 0; color: #666;">⚡ RAM In-Memory Cache</h4>
                <p style="font-size: 20px; font-weight: bold; margin: 8px 0; color: #f39c12;">Đang hoạt động</p>
                <small>Cache ID thiết bị & Cảm biến</small>
            </div>
        </div>
        <p><strong>Trạng thái kết nối nút nhúng ESP32:</strong> Có ${devices.filter(d => d.status === 'online').length} / ${devices.length} thiết bị đang Online.</p>
    `;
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
