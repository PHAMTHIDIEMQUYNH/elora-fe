// ===== ELORA - Cài đặt hệ thống =====

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('✅ Cài đặt hệ thống initialized');
    
    // Khởi tạo các sự kiện
    initSearch();
    initAdminDropdown();
    initLogout();
    initNewsletter();
    initSaveButton();
    initDarkModeToggle();
    
    // Cập nhật active menu
    setActiveMenu();
});

// ============================================
// SEARCH FUNCTIONALITY
// ============================================

const initSearch = () => {
    const searchInput = document.getElementById('searchSettings');
    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
        const keyword = e.target.value.toLowerCase().trim();
        const cards = document.querySelectorAll('.setting-card');
        
        cards.forEach(card => {
            const headerText = card.querySelector('.setting-header h3')?.innerText.toLowerCase() || '';
            if (keyword === '' || headerText.includes(keyword)) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    });
};

// ============================================
// SAVE SETTINGS
// ============================================

const initSaveButton = () => {
    const saveBtn = document.getElementById('saveSettingsBtn');
    if (!saveBtn) return;

    saveBtn.addEventListener('click', () => {
        // Thu thập dữ liệu từ form
        const settings = collectSettings();
        
        // Validate
        if (!validateSettings(settings)) return;
        
        // Hiển thị loading
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span class="loading-spinner"></span> ĐANG LƯU...';
        
        // Giả lập API call
        setTimeout(() => {
            // Lưu vào localStorage (demo)
            localStorage.setItem('elora_settings', JSON.stringify(settings));
            
            // Hiển thị modal thành công
            showSuccessModal();
            
            // Khôi phục nút
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<span class="material-symbols-outlined">save</span> Lưu thay đổi';
        }, 1000);
    });
};

/**
 * Thu thập dữ liệu từ các form
 */
const collectSettings = () => {
    return {
        // Thông tin cửa hàng
        storeName: document.querySelector('input[value*="ELORA"]')?.value || '',
        storeEmail: document.querySelector('input[type="email"][value*="hello@elora.vn"]')?.value || '',
        storePhone: document.querySelector('input[value*="1900"]')?.value || '',
        storeAddress: document.querySelector('input[value*="Văn Quán"]')?.value || '',
        
        // Giao diện
        darkMode: document.getElementById('darkMode')?.checked || false,
        notifications: document.getElementById('notifications')?.checked || true,
        language: document.querySelector('select:has(option[value="vi"])')?.value || 'vi',
        timezone: document.querySelector('select:has(option[value="+7"])')?.value || '+7',
        
        // Bảo mật
        adminEmail: document.querySelector('input[value*="admin@elora.vn"]')?.value || '',
        
        // Vận chuyển
        shippingFee: document.querySelector('input[value*="30.000đ"]')?.value || '',
        freeShip: document.getElementById('freeShip')?.checked || false,
        freeShipThreshold: document.querySelector('input[value*="500.000đ"]')?.value || '',
        
        // Email
        noreplyEmail: document.querySelector('input[value*="noreply@elora.vn"]')?.value || '',
        senderName: document.querySelector('input[value*="ELORA Shop"]')?.value || '',
        smtpServer: document.querySelector('input[value*="smtp.gmail.com"]')?.value || '',
        smtpPort: document.querySelector('input[value*="587"]')?.value || '',
        orderEmail: document.querySelector('input[value*="orders@elora.vn"]')?.value || '',
    };
};

/**
 * Validate dữ liệu
 */
const validateSettings = (settings) => {
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (settings.storeEmail && !emailRegex.test(settings.storeEmail)) {
        showToast('Email cửa hàng không hợp lệ', 'error');
        return false;
    }
    
    if (settings.adminEmail && !emailRegex.test(settings.adminEmail)) {
        showToast('Email quản trị không hợp lệ', 'error');
        return false;
    }
    
    if (settings.noreplyEmail && !emailRegex.test(settings.noreplyEmail)) {
        showToast('Email gửi thông báo không hợp lệ', 'error');
        return false;
    }
    
    if (settings.orderEmail && !emailRegex.test(settings.orderEmail)) {
        showToast('Email nhận đơn hàng không hợp lệ', 'error');
        return false;
    }
    
    return true;
};

// ============================================
// DARK MODE TOGGLE (DEMO)
// ============================================

const initDarkModeToggle = () => {
    const darkModeToggle = document.getElementById('darkMode');
    if (!darkModeToggle) return;
    
    darkModeToggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            showToast('Chế độ tối sẽ được áp dụng sau khi lưu', 'info');
        }
    });
};

// ============================================
// MODAL
// ============================================

const showSuccessModal = () => {
    const modal = document.getElementById('successModal');
    if (modal) {
        modal.classList.add('active');
    }
};

window.closeSuccessModal = () => {
    const modal = document.getElementById('successModal');
    if (modal) {
        modal.classList.remove('active');
    }
};

// ============================================
// ADMIN DROPDOWN & LOGOUT
// ============================================

const initAdminDropdown = () => {
    const avatarBtn = document.getElementById('adminAvatarBtn');
    const dropdown = document.getElementById('adminDropdown');
    
    if (!avatarBtn || !dropdown) return;
    
    avatarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('hidden');
    });
    
    document.addEventListener('click', (e) => {
        if (!avatarBtn.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.add('hidden');
        }
    });
    
    dropdown.addEventListener('click', (e) => {
        e.stopPropagation();
    });
};

const initLogout = () => {
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (!logoutBtn) return;
    
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('Đã đăng xuất thành công!', 'success');
        document.getElementById('adminDropdown')?.classList.add('hidden');
    });
};

// ============================================
// NEWSLETTER
// ============================================

const initNewsletter = () => {
    const newsletterBtn = document.getElementById('newsletterBtn');
    const emailInput = document.getElementById('newsletterEmail');

    if (newsletterBtn && emailInput) {
        newsletterBtn.addEventListener('click', () => {
            const email = emailInput.value.trim();
            if (email && isValidEmail(email)) {
                showToast('Đăng ký nhận tin thành công!', 'success');
                emailInput.value = '';
            } else {
                showToast('Vui lòng nhập email hợp lệ', 'error');
            }
        });
    }
};

const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// ============================================
// ACTIVE MENU
// ============================================

const setActiveMenu = () => {
    const sidebarLinks = document.querySelectorAll('.admin-nav li');
    const currentPage = window.location.pathname.split('/').pop();

    sidebarLinks.forEach(link => {
        const linkHref = link.querySelector('a').getAttribute('href');
        if (linkHref === currentPage) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
};

// ============================================
// TOAST
// ============================================

const showToast = (message, type = 'success') => {
    const oldToast = document.querySelector('.admin-toast');
    if (oldToast) oldToast.remove();

    const colors = {
        success: 'bg-green-50 border-green-200 text-green-700',
        error: 'bg-red-50 border-red-200 text-red-700',
        info: 'bg-blue-50 border-blue-200 text-blue-700'
    };

    const icons = {
        success: 'check_circle',
        error: 'error',
        info: 'info'
    };

    const toast = document.createElement('div');
    toast.className = `admin-toast fixed top-24 right-6 z-[9999] flex items-center gap-3 px-5 py-4 rounded-2xl border shadow-xl backdrop-blur-xl transition-all duration-500 ${colors[type]}`;
    toast.style.transform = 'translateX(120%)';
    toast.innerHTML = `
        <span class="material-symbols-outlined">${icons[type]}</span>
        <span class="text-sm font-medium">${message}</span>
    `;

    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
};