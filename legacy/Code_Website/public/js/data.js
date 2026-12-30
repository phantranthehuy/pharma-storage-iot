(function() {
    let allData = [];
    let allDevices = [];
    let allSensors = [];
    let dataSearchQuery = '';

    // --- UI Helpers ---
    function toggleSidebar() {
        document.querySelector('.sidebar').classList.toggle('collapsed');
    }
    window.toggleSidebar = toggleSidebar;

    function logout() {
        if (confirm('Bạn chắc chắn muốn đăng xuất?')) {
            localStorage.removeItem('userEmail');
            window.location.href = 'login.html';
        }
    }
    window.logout = logout;

    // --- DOM Elements ---
    const elements = {
        filterDevice: document.getElementById('filterDevice'),
        filterSensor: document.getElementById('filterSensor'),
        filterDate: document.getElementById('filterDate'),
        dataTableBody: document.getElementById('dataTableBody')
    };

    // --- Data Loading & Filtering ---

    /**
     * Populate filter dropdowns with available devices and sensor types
     */
    function loadFilters() {
        try {
            // Reset device dropdown
            elements.filterDevice.innerHTML = '<option value="">Tất Cả Thiết Bị</option>';
            allDevices.forEach(device => {
                const option = document.createElement('option');
                option.value = device.id;
                option.textContent = device.name;
                elements.filterDevice.appendChild(option);
            });

            // Reset sensor type dropdown
            elements.filterSensor.innerHTML = '<option value="">Tất Cả Cảm Biến</option>';
            const sensorTypes = new Set(allSensors.map(s => s.sensor_type));
            sensorTypes.forEach(type => {
                const option = document.createElement('option');
                option.value = type;
                option.textContent = type;
                elements.filterSensor.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading filters:', error);
        }
    }

    /**
     * Check if a record matches the current filters
     */
    function isRecordMatch(record, filters, deviceMap, sensorMap) {
        const sensor = sensorMap[record.sensor_id];
        if (!sensor) return false;

        const device = deviceMap[sensor.device_id];

        // 1. Device Filter
        if (filters.deviceId && sensor.device_id != filters.deviceId) return false;

        // 2. Sensor Type Filter
        if (filters.sensorType && sensor.sensor_type !== filters.sensorType) return false;

        // 3. Date Filter
        if (filters.selectedDate) {
            const recordDate = new Date(record.timestamp).toISOString().split('T')[0];
            if (recordDate !== filters.selectedDate) return false;
        }

        // 4. Search Query Filter
        if (filters.normalizedQuery) {
            const valueNumber = Number(record.value);
            let statusKeyword = '✓ OK';
            if (sensor.min_value && valueNumber < sensor.min_value) statusKeyword = '⚠ Dưới mức';
            else if (sensor.max_value && valueNumber > sensor.max_value) statusKeyword = '❌ Vượt quá';

            const searchSource = [
                device ? device.name : '',
                sensor.name,
                sensor.sensor_type,
                sensor.unit,
                String(record.value),
                new Date(record.timestamp).toLocaleString('vi-VN'),
                statusKeyword
            ].filter(Boolean).join(' ').toLowerCase();

            if (!searchSource.includes(filters.normalizedQuery)) return false;
        }

        return true;
    }

    /**
     * Main function to filter and render data
     */
    function applyFiltersAndDisplay() {
        const filters = {
            deviceId: elements.filterDevice.value,
            sensorType: elements.filterSensor.value,
            selectedDate: elements.filterDate.value,
            normalizedQuery: (dataSearchQuery || '').trim().toLowerCase()
        };

        // Create lookup maps
        const deviceMap = Object.fromEntries(allDevices.map(d => [d.id, d]));
        const sensorMap = Object.fromEntries(allSensors.map(s => [s.id, s]));

        // Filter data
        const filteredData = allData.filter(record => isRecordMatch(record, filters, deviceMap, sensorMap));

        const filtersActive = Object.values(filters).some(val => val);
        displaySensorData(filteredData, deviceMap, sensorMap, { isFiltered: filtersActive });

        return filteredData.length > 0;
    }

    /**
     * Fetch all required data from backend
     */
    async function loadSensorData() {
        try {
            console.log('🔄 Loading sensor data...');
            [allData, allDevices, allSensors] = await Promise.all([
                fetchSensorData(),
                fetchDevices(),
                fetchSensors()
            ]);

            loadFilters();
            applyFiltersAndDisplay();
            console.log('✅ Sensor data loaded successfully');
        } catch (error) {
            console.error('❌ Error loading sensor data:', error);
        }
    }

    // --- Rendering ---

    function getStatusInfo(value, min, max) {
        if (min != null && value < min) return { class: 'status-warning', text: '⚠ Dưới mức' };
        if (max != null && value > max) return { class: 'status-error', text: '❌ Vượt quá' };
        return { class: 'status-ok', text: '✓ OK' };
    }

    function createTableRow(record, deviceMap, sensorMap) {
        const sensor = sensorMap[record.sensor_id];
        if (!sensor) return null;

        const device = deviceMap[sensor.device_id];
        const deviceName = device ? device.name : 'Unknown';
        const timestamp = new Date(record.timestamp).toLocaleString('vi-VN');
        const valueDisplay = `${record.value}${sensor.unit ? ' ' + sensor.unit : ''}`;
        const status = getStatusInfo(record.value, sensor.min_value, sensor.max_value);

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${timestamp}</td>
            <td>${deviceName}</td>
            <td>${sensor.name}</td>
            <td>${valueDisplay}</td>
            <td><span class="${status.class}">${status.text}</span></td>
        `;
        return row;
    }

    function displaySensorData(data, deviceMap, sensorMap, options = {}) {
        elements.dataTableBody.innerHTML = '';
        const tableHeader = document.querySelector('.data-table thead');

        if (!data || data.length === 0) {
            const message = options.isFiltered ? 'Không tìm thấy dữ liệu phù hợp' : 'Chưa có dữ liệu';
            elements.dataTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 40px; color: #666;">
                <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                    <img src="icons/data.svg" style="width: 48px; height: 48px; opacity: 0.5;">
                    <span>${message}</span>
                </div>
            </td></tr>`;
            if (tableHeader) tableHeader.style.display = 'none';
            return;
        }

        if (tableHeader) tableHeader.style.display = '';

        // Sort by timestamp descending
        const sortedData = [...data].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        // Render first 100 rows
        const fragment = document.createDocumentFragment();
        sortedData.slice(0, 100).forEach(record => {
            const row = createTableRow(record, deviceMap, sensorMap);
            if (row) fragment.appendChild(row);
        });
        elements.dataTableBody.appendChild(fragment);
    }

    // --- Initialization ---

    function setupFilterListeners() {
        ['change', 'input'].forEach(evt => {
            elements.filterDevice.addEventListener(evt, applyFiltersAndDisplay);
            elements.filterSensor.addEventListener(evt, applyFiltersAndDisplay);
            elements.filterDate.addEventListener(evt, applyFiltersAndDisplay);
        });
    }

    document.addEventListener('DOMContentLoaded', async function() {
        console.log('Data page loaded');

        if (typeof registerSearchHandler === 'function') {
            registerSearchHandler('data.html', (query) => {
                dataSearchQuery = query;
                return applyFiltersAndDisplay();
            });
        }

        await loadSensorData();
        setupFilterListeners();

        // Auto-refresh
        setInterval(loadSensorData, 10000);
    });

    if (typeof socket !== 'undefined' && socket) {
        socket.on('data_updated', () => {
            console.log('🔔 Data updated, refreshing table');
            loadSensorData();
        });
    }
})();
