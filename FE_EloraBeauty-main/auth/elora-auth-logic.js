const API_URL = 'http://localhost:8081/api/auth';

window.showAuthPopup = (title, message, isSuccess = true, callback = null) => {
    const popup = document.getElementById('authPopup');
    if (!popup) return;
    
    const icon = document.getElementById('popupIcon');
    const titleEl = document.getElementById('popupTitle');
    const messageEl = document.getElementById('popupMessage');
    
    if (icon) {
        icon.textContent = isSuccess ? 'check_circle' : 'error';
        icon.style.color = isSuccess ? '#10b981' : '#ef4444';
    }
    
    if (titleEl) titleEl.textContent = title;
    if (messageEl) messageEl.textContent = message;
    
    popup.classList.remove('hidden');
    window.authPopupCallback = callback;
};

window.closeAuthPopup = () => {
    const popup = document.getElementById('authPopup');
    if (popup) popup.classList.add('hidden');
    if (typeof window.authPopupCallback === 'function') {
        window.authPopupCallback();
        window.authPopupCallback = null;
    }
};

window.handleLogin = async (event) => {
    event.preventDefault();
    
    const username = document.getElementById('username')?.value;
    const password = document.getElementById('password')?.value;
    
    if (!username || !password) {
        showAuthPopup('Thông báo', 'Vui lòng nhập tài khoản và mật khẩu!', false);
        return;
    }
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'ĐANG XỬ LÝ...';
    
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const result = await response.json();

        if (result.status === 200) {
            const userData = {
                id: result.data.id,
                name: result.data.username,
                role: result.data.role,
                token: result.data.token
            };
            
            localStorage.setItem('token', result.data.token);
            localStorage.setItem('userId', result.data.id);
            localStorage.setItem('elora_user', JSON.stringify(userData));

            showAuthPopup('Đăng nhập thành công!', 'Chào mừng bạn đã trở lại với ELORA!', true, () => {
                if (result.data.role === 'ADMIN') {
                    window.location.href = '../admin/dashboard/dashboard.html';
                } else {
                    window.location.href = '../trang-chu/trang-chu.html';
                }
            });
        } else {
            showAuthPopup('Đăng nhập thất bại', result.message || 'Sai tài khoản hoặc mật khẩu!', false);
        }
    } catch (error) {
        console.error('Login error:', error);
        showAuthPopup('Lỗi kết nối', 'Không thể kết nối đến máy chủ!', false);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
};

window.handleRegister = async (event) => {
    event.preventDefault();
    
    const fullName = document.getElementById('reg_fullName')?.value;
    const email = document.getElementById('reg_email')?.value;
    const username = document.getElementById('reg_username')?.value;
    const password = document.getElementById('reg_password')?.value;
    
    if (!fullName || !email || !username || !password) {
        showAuthPopup('Thông báo', 'Vui lòng điền đầy đủ thông tin!', false);
        return;
    }
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'ĐANG XỬ LÝ...';
    
    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, username, password })
        });

        const result = await response.json();
        
        if (result.status === 200) {
            showAuthPopup('Đăng ký thành công!', 'Tài khoản của bạn đã được tạo. Vui lòng đăng nhập!', true, () => {
                window.location.href = 'dang-nhap.html';
            });
        } else {
            showAuthPopup('Đăng ký thất bại', result.message || 'Email hoặc tên đăng nhập đã tồn tại!', false);
        }
    } catch (error) {
        console.error('Register error:', error);
        showAuthPopup('Lỗi kết nối', 'Không thể kết nối đến máy chủ!', false);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
};

window.submitForgotPassword = async () => {
    const email = document.getElementById('forgotEmail')?.value;
    
    if (!email) {
        showAuthPopup('Thông báo', 'Vui lòng nhập email!', false);
        return;
    }

    try {
        const response = await fetch(`${API_URL}/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        
        if (response.ok) {
            showAuthPopup('Yêu cầu thành công', 'Vui lòng kiểm tra email để đặt lại mật khẩu!', true, () => {
                window.toggleForgotModal(false);
            });
        } else {
            showAuthPopup('Thất bại', 'Email chưa được đăng ký!', false);
        }
    } catch (error) {
        console.error('Forgot password error:', error);
        showAuthPopup('Lỗi kết nối', 'Hệ thống đang bận!', false);
    }
};

window.toggleForgotModal = (show) => {
    const modal = document.getElementById('forgotModal');
    if (modal) {
        modal.classList.toggle('hidden', !show);
        if (!show) {
            const emailInput = document.getElementById('forgotEmail');
            if (emailInput) emailInput.value = '';
        }
    }
};