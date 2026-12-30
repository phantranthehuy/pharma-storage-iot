function togglePassword() {
    const passwordField = document.getElementById('password');
    const toggleIcon = document.getElementById('toggleIcon');
    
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
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const rememberMe = document.getElementById('rememberMe').checked;

            // Validation
            let valid = true;
            const emailError = document.getElementById('emailError');
            const passwordError = document.getElementById('passwordError');

            if (!email) {
                if (emailError) emailError.textContent = 'Vui lòng nhập email hoặc username';
                valid = false;
            } else {
                if (emailError) emailError.textContent = '';
            }

            if (!password) {
                if (passwordError) passwordError.textContent = 'Vui lòng nhập mật khẩu';
                valid = false;
            } else {
                if (passwordError) passwordError.textContent = '';
            }

            if (valid) {
                // Demo login
                if (email === 'admin@example.com' && password === '123456') {
                    // Always save session to localStorage
                    localStorage.setItem('userEmail', email);
                    
                    alert('Đăng nhập thành công!');
                    window.location.href = 'dashboard.html';
                } else {
                    alert('Email hoặc mật khẩu không chính xác!');
                }
            }
        });
    }
});
