function togglePassword(fieldId) {
    const passwordField = document.getElementById(fieldId);
    const toggleIcon = fieldId === 'password' ? 
        document.getElementById('toggleIcon1') : 
        document.getElementById('toggleIcon2');
    
    if (passwordField.type === 'password') {
        passwordField.type = 'text';
        toggleIcon.src = 'icons/visibility_off.svg';
        toggleIcon.alt = 'Hide';
    } else {
        passwordField.type = 'password';
        toggleIcon.src = 'icons/visibility.svg';
        toggleIcon.alt = 'Show';
    }
}

document.addEventListener('DOMContentLoaded', function() {
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const fullName = document.getElementById('fullName').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const agreeTerms = document.getElementById('agreeTerms').checked;

            let valid = true;

            // Validation
            const fullNameError = document.getElementById('fullNameError');
            const emailError = document.getElementById('emailError');
            const passwordError = document.getElementById('passwordError');
            const confirmPasswordError = document.getElementById('confirmPasswordError');

            if (!fullName) {
                if (fullNameError) fullNameError.textContent = 'Vui lòng nhập họ và tên';
                valid = false;
            } else {
                if (fullNameError) fullNameError.textContent = '';
            }

            if (!email || !isValidEmail(email)) {
                if (emailError) emailError.textContent = 'Vui lòng nhập email hợp lệ';
                valid = false;
            } else {
                if (emailError) emailError.textContent = '';
            }

            if (!password || password.length < 6) {
                if (passwordError) passwordError.textContent = 'Mật khẩu phải có ít nhất 6 ký tự';
                valid = false;
            } else {
                if (passwordError) passwordError.textContent = '';
            }

            if (password !== confirmPassword) {
                if (confirmPasswordError) confirmPasswordError.textContent = 'Mật khẩu xác nhận không khớp';
                valid = false;
            } else {
                if (confirmPasswordError) confirmPasswordError.textContent = '';
            }

            if (!agreeTerms) {
                alert('Vui lòng đồng ý với Điều khoản sử dụng');
                valid = false;
            }

            if (valid) {
                // Simulate registration
                alert('Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.');
                window.location.href = 'login.html';
            }
        });
    }
});
