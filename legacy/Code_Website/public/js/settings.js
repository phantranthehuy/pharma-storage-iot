/**
 * settings.js
 * Handles system settings, configuration, and preferences
 */

/**
 * Initialize on page load
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('Settings page loaded');
    setupEventListeners();
    loadSystemInfo();
    
    // Refresh uptime every 10 seconds
    setInterval(loadSystemInfo, 10000);
});

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Reset System Data Button
    const resetSystemDataBtn = document.getElementById('resetSystemDataBtn');
    if (resetSystemDataBtn) {
        console.log('Reset System Data button found, attaching listener');
        resetSystemDataBtn.addEventListener('click', confirmResetSystemData);
    } else {
        console.error('Reset System Data button NOT found');
    }
}

/**
 * Load System Info from API
 */
async function loadSystemInfo() {
    try {
        const response = await fetch('/api/system/info');
        if (!response.ok) return;
        
        const result = await response.json();
        if (result.success && result.data) {
            const data = result.data;
            
            const elVersion = document.getElementById('sysVersion');
            const elNode = document.getElementById('sysNodeVersion');
            const elPlatform = document.getElementById('sysPlatform');
            const elUptime = document.getElementById('sysUptime');
            
            if (elVersion) elVersion.textContent = data.version;
            if (elNode) elNode.textContent = data.nodeVersion;
            if (elPlatform) elPlatform.textContent = data.platform;
            if (elUptime) elUptime.textContent = formatUptime(data.uptime);
        }
    } catch (error) {
        console.error('Error loading system info:', error);
    }
}

function formatUptime(seconds) {
    const d = Math.floor(seconds / (3600*24));
    const h = Math.floor(seconds % (3600*24) / 3600);
    const m = Math.floor(seconds % 3600 / 60);
    const s = Math.floor(seconds % 60);
    
    const parts = [];
    if (d > 0) parts.push(`${d} ngày`);
    if (h > 0) parts.push(`${h} giờ`);
    if (m > 0) parts.push(`${m} phút`);
    if (parts.length === 0 || (d===0 && h===0 && m===0)) parts.push(`${s} giây`);
    
    return parts.join(' ');
}

/**
 * Confirm and reset ALL system data (Database)
 * Exposed globally for direct onclick access
 */
window.confirmResetSystemData = async function() {
    console.log('Reset button clicked (Global Handler)');
    if (confirm('CẢNH BÁO: Hành động này sẽ XOÁ TOÀN BỘ dữ liệu thiết bị, cảm biến và lịch sử đo đạc trong cơ sở dữ liệu.\n\nBạn có chắc chắn muốn tiếp tục không?')) {
        if (confirm('Xác nhận lần cuối: Dữ liệu sẽ bị mất vĩnh viễn và không thể khôi phục.\n\nNhấn OK để xoá ngay.')) {
            try {
                console.log('Sending reset request to /api/reset-data');
                const response = await fetch('/api/reset-data', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                });
                
                console.log('Response status:', response.status);
                
                if (!response.ok) {
                    let errorMessage = 'Lỗi không xác định';
                    try {
                        const errorData = await response.json();
                        errorMessage = errorData.error || 'Không thể xoá dữ liệu.';
                    } catch (e) {
                        console.error('Failed to parse error JSON:', e);
                        if (response.status === 404) {
                            errorMessage = 'API chưa được cập nhật. Vui lòng KHỞI ĐỘNG LẠI SERVER (Tắt terminal node và chạy lại).';
                        } else {
                            errorMessage = `Lỗi server (${response.status}).`;
                        }
                    }
                    console.error('API error:', errorMessage);
                    alert('Lỗi: ' + errorMessage);
                    return;
                }
                
                let result;
                try {
                    result = await response.json();
                } catch (e) {
                    console.error('Failed to parse success JSON:', e);
                    const text = await response.text();
                    console.log('Received text:', text);
                    alert('Lỗi: Server trả về dữ liệu không hợp lệ. Vui lòng khởi động lại server.');
                    return;
                }

                console.log('Reset result:', result);
                
                if (result.success) {
                    alert('Đã xoá toàn bộ dữ liệu hệ thống thành công.');
                    // Clear local storage related to dashboard
                    localStorage.removeItem('dashboardChartConfig');
                    localStorage.removeItem('dashboardSensors');
                    // Reload page to refresh all data
                    location.reload();
                } else {
                    alert('Lỗi: ' + (result.error || result.message || 'Không thể xoá dữ liệu.'));
                }
            } catch (error) {
                console.error('Error resetting data:', error);
                alert('Đã xảy ra lỗi khi kết nối tới server: ' + error.message);
            }
        }
    }
};

async function confirmResetSystemData() {
    return window.confirmResetSystemData();
}