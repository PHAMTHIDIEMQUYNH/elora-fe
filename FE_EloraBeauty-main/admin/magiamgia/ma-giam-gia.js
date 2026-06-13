// ===== ELORA - Quản lý mã giảm giá =====
// Đã xóa dữ liệu tĩnh, gọi API từ BE

const ADMIN_API = 'http://localhost:8081/api/admin';
const token = localStorage.getItem('token');

// State
let allCoupons = [];
let filteredCoupons = [];
let currentPage = 1;
const itemsPerPage = 8;
let currentStatusFilter = 'all';
let currentTypeFilter = 'all';
let currentKeyword = '';
let editingCouponId = null;

// ============================================
// CHECK AUTH
// ============================================
const checkAuth = () => {
    if (!token) {
        window.location.href = '../../auth/dang-nhap.html';
        return false;
    }
    return true;
};

// ============================================
// API CALLS
// ============================================

const apiFetch = async (url, options = {}) => {
    const token = localStorage.getItem('token');
    
    const defaultOptions = {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    };
    
    try {
        const response = await fetch(url, { ...defaultOptions, ...options });
        
        if (response.status === 403 || response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('userId');
            localStorage.removeItem('elora_user');
            showToastMessage('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại!', 'error');
            setTimeout(() => {
                window.location.href = '../../auth/dang-nhap.html';
            }, 1500);
            throw new Error('Unauthorized');
        }
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

const fetchAllCoupons = async () => {
    try {
        const result = await apiFetch(`${ADMIN_API}/coupons/all`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy mã giảm giá:', error);
        return [];
    }
};

const addCouponAPI = async (couponData) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/coupons/add`, {
            method: 'POST',
            body: JSON.stringify(couponData)
        });
        return result;
    } catch (error) {
        console.error('Lỗi thêm mã giảm giá:', error);
        throw error;
    }
};

const updateCouponAPI = async (couponId, couponData) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/coupons/update/${couponId}`, {
            method: 'PUT',
            body: JSON.stringify(couponData)
        });
        return result;
    } catch (error) {
        console.error('Lỗi cập nhật mã giảm giá:', error);
        throw error;
    }
};

const toggleCouponStatusAPI = async (couponId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/coupons/toggle/${couponId}`, {
            method: 'PATCH'
        });
        return result;
    } catch (error) {
        console.error('Lỗi cập nhật trạng thái:', error);
        throw error;
    }
};

const deleteCouponAPI = async (couponId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/coupons/delete/${couponId}`, {
            method: 'DELETE'
        });
        return result;
    } catch (error) {
        console.error('Lỗi xóa mã giảm giá:', error);
        throw error;
    }
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

// ============================================
// UTILITY FUNCTIONS
// ============================================

const formatDate = (dateString) => {
    if (!dateString) return '---';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
};

const getTypeText = (type) => {
    return type === 'PERCENT' ? 'Theo %' : (type === 'FIXED' ? 'Giảm tiền' : type);
};

const getStatusText = (isActive, endDate) => {
    if (!isActive) return 'Hết hạn';
    if (endDate && new Date(endDate) < new Date()) return 'Hết hạn';
    return 'Còn hạn';
};

const getStatusClass = (isActive, endDate) => {
    if (!isActive) return 'expired';
    if (endDate && new Date(endDate) < new Date()) return 'expired';
    return 'active';
};

// SỬA LẠI HÀM NÀY - chỉ hiển thị số, không có đơn vị phía sau
const formatValue = (type, value) => {
    if (!value && value !== 0) return '0';
    if (type === 'PERCENT') {
        return `${value}%`;
    }
    return value.toLocaleString() + '₫';
};

// ============================================
// FILTER & SEARCH
// ============================================

const applyFilters = () => {
    let result = [...allCoupons];
    
    if (currentStatusFilter !== 'all') {
        const isActiveFilter = currentStatusFilter === 'active';
        result = result.filter(c => c.isActive === isActiveFilter);
    }
    
    if (currentTypeFilter !== 'all') {
        result = result.filter(c => c.type === currentTypeFilter);
    }
    
    if (currentKeyword) {
        const keyword = currentKeyword.toLowerCase();
        result = result.filter(c => 
            c.code?.toLowerCase().includes(keyword) ||
            c.name?.toLowerCase().includes(keyword)
        );
    }
    
    filteredCoupons = result;
    currentPage = 1;
    renderCoupons();
};

// ============================================
// RENDER FUNCTIONS
// ============================================

const renderCoupons = () => {
    const tbody = document.getElementById('couponTableBody');
    if (!tbody) return;

    if (filteredCoupons.length === 0) {
        tbody.innerHTML = '在美国<td colspan="8" class="text-center py-8 text-text-soft/60">Không có mã giảm giá nào</td><tr>';
        renderPagination(0);
        return;
    }

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedCoupons = filteredCoupons.slice(start, end);

    tbody.innerHTML = paginatedCoupons.map(coupon => {
        const statusClass = getStatusClass(coupon.isActive, coupon.endDate);
        const statusText = getStatusText(coupon.isActive, coupon.endDate);
        const typeText = getTypeText(coupon.type);
        const formattedExpiry = formatDate(coupon.endDate);
        const valueHtml = formatValue(coupon.type, coupon.value);
        const quantity = coupon.usageLimit || 0;

        return `
            <tr>
                <td><strong style="color: #f8bbd0;">${coupon.code}</strong></td>
                <td>${coupon.name}</td>
                <td>${typeText}</td>
                <td>${valueHtml}</td>
                <td>${quantity}</td>
                <td>${formattedExpiry}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn" onclick="viewCoupon(${coupon.id})" title="Xem chi tiết">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn" onclick="openEditModal(${coupon.id})" title="Chỉnh sửa">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn" onclick="toggleCouponStatus(${coupon.id})" title="${coupon.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}">
                            <i class="fas ${coupon.isActive ? 'fa-ban' : 'fa-check-circle'}"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    renderPagination(filteredCoupons.length);
};

const renderPagination = (totalItems) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const pagination = document.getElementById('pagination');
    
    if (!pagination) return;
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }

    let html = '';
    html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="changePage(${currentPage - 1})">
        <i class="fas fa-chevron-left"></i>
    </button>`;

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            html += `<span class="page-btn" style="border: none; background: transparent;">...</span>`;
        }
    }

    html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="changePage(${currentPage + 1})">
        <i class="fas fa-chevron-right"></i>
    </button>`;

    pagination.innerHTML = html;
};

window.changePage = (page) => {
    currentPage = page;
    renderCoupons();
};

// ============================================
// COUPON ACTIONS
// ============================================

window.viewCoupon = (id) => {
    const coupon = allCoupons.find(c => c.id === id);
    if (!coupon) return;
    
    const statusText = getStatusText(coupon.isActive, coupon.endDate);
    const statusClass = getStatusClass(coupon.isActive, coupon.endDate);
    const typeText = getTypeText(coupon.type);
    const formattedExpiry = formatDate(coupon.endDate);
    const formattedValue = coupon.type === 'percent' ? coupon.value + '%' : coupon.value?.toLocaleString() + '₫';
    
    const modal = document.createElement('div');
    modal.className = 'coupon-modal';
    modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.4);backdrop-filter:blur(4px);z-index:10000;display:flex;align-items:center;justify-content:center;';
    
    modal.innerHTML = `
        <div class="coupon-modal-content" style="background:white;border-radius:2rem;max-width:550px;width:90%;max-height:85vh;overflow-y:auto;padding:2rem;">
            <div class="modal-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;border-bottom:2px solid #f8bbd0;padding-bottom:1rem;">
                <h3 style="font-family:Cormorant Garamond,serif;font-size:1.6rem;color:#5d4037;">Chi tiết mã giảm giá</h3>
                <button class="modal-close" onclick="this.closest('.coupon-modal').remove()" style="background:none;border:none;cursor:pointer;color:#999;">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="modal-body">
                <div style="text-align: center; margin-bottom: 2rem;">
                    <div style="width: 100px; height: 100px; background: #fce4ec; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem;">
                        <span style="font-size: 2rem; color: #f8bbd0; font-weight: bold;">🎁</span>
                    </div>
                    <h4 style="font-size: 2rem; color: #f8bbd0; margin-bottom: 0.5rem;">${coupon.code}</h4>
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 1rem;">
                    <div><strong>Tên chương trình:</strong><p style="margin-top:0.25rem;">${coupon.name}</p></div>
                    <div><strong>Loại giảm giá:</strong><p style="margin-top:0.25rem;">${typeText}</p></div>
                    <div><strong>Giá trị:</strong><p style="margin-top:0.25rem; color:#f8bbd0; font-weight:bold;">${formattedValue}</p></div>
                    <div><strong>Số lượng:</strong><p style="margin-top:0.25rem;">${coupon.usageLimit || coupon.usedCount || 0}</p></div>
                    <div><strong>Đã sử dụng:</strong><p style="margin-top:0.25rem;">${coupon.usedCount || 0}</p></div>
                    <div><strong>Ngày hết hạn:</strong><p style="margin-top:0.25rem;">${formattedExpiry}</p></div>
                    <div><strong>Đơn tối thiểu:</strong><p style="margin-top:0.25rem;">${coupon.minOrderValue ? coupon.minOrderValue.toLocaleString() + '₫' : 'Không yêu cầu'}</p></div>
                </div>
                
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #f0e0d8;">
                    <strong>Mô tả:</strong>
                    <p style="margin-top:0.5rem; color:#666;">${coupon.description || 'Chưa có mô tả'}</p>
                </div>
            </div>
            <div class="modal-footer" style="display:flex; gap:1rem; justify-content:flex-end; margin-top:1.5rem; padding-top:1rem; border-top:1px solid #f0e0d8;">
                <button class="btn-cancel" style="padding:0.6rem 1.5rem; border:1px solid #f8bbd0; border-radius:2rem; background:white; color:#5d4037; cursor:pointer;" onclick="this.closest('.coupon-modal').remove()">Đóng</button>
                <button class="btn-save" style="padding:0.6rem 1.5rem; border:none; border-radius:2rem; background:#f8bbd0; color:white; cursor:pointer;" onclick="closeAndEdit(${coupon.id})">Chỉnh sửa</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
};

window.closeAndEdit = (id) => {
    document.querySelector('.coupon-modal')?.remove();
    openEditModal(id);
};

window.openEditModal = (id) => {
    const coupon = allCoupons.find(c => c.id === id);
    if (!coupon) return;
    
    editingCouponId = id;
    
    document.getElementById('couponCode').value = coupon.code || '';
    document.getElementById('couponName').value = coupon.name || '';
    document.getElementById('couponType').value = coupon.type || '';
    document.getElementById('couponValue').value = coupon.value || '';
    document.getElementById('couponQuantity').value = coupon.usageLimit || 100;
    document.getElementById('couponExpiry').value = coupon.endDate ? coupon.endDate.split('T')[0] : '';
    document.getElementById('couponMinOrder').value = coupon.minOrderValue || '';
    document.getElementById('couponStatus').value = coupon.isActive ? 'active' : 'expired';
    
    document.getElementById('modalTitle').textContent = 'Chỉnh sửa mã giảm giá';
    document.getElementById('couponModal').classList.remove('hidden');
};

window.openAddModal = () => {
    document.getElementById('couponForm').reset();
    const today = new Date();
    const nextYear = new Date(today);
    nextYear.setFullYear(today.getFullYear() + 1);
    document.getElementById('couponExpiry').value = nextYear.toISOString().split('T')[0];
    document.getElementById('couponStatus').value = 'active';
    document.getElementById('couponQuantity').value = '100';
    document.getElementById('modalTitle').textContent = 'Thêm mã giảm giá mới';
    editingCouponId = null;
    document.getElementById('couponModal').classList.remove('hidden');
};

const closeModal = () => {
    document.getElementById('couponModal').classList.add('hidden');
};

const saveCoupon = async () => {
    const code = document.getElementById('couponCode').value.trim().toUpperCase();
    const name = document.getElementById('couponName').value.trim();
    const type = document.getElementById('couponType').value;
    const value = parseFloat(document.getElementById('couponValue').value);
    const usageLimit = parseInt(document.getElementById('couponQuantity').value);
    const endDate = document.getElementById('couponExpiry').value;
    const minOrderValue = document.getElementById('couponMinOrder').value.trim();
    const isActive = document.getElementById('couponStatus').value === 'active';
    
    if (!code || !name || !type || !value || !usageLimit || !endDate) {
        showToastMessage('Vui lòng điền đầy đủ thông tin bắt buộc!', 'error');
        return;
    }
    
    // Chuyển type sang uppercase để khớp database
    const couponType = type === 'percent' ? 'PERCENT' : 'FIXED';
    
    // Lấy ngày hiện tại làm start_date
    const today = new Date();
    const startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    
    // Tạo object đúng với entity Coupon
    const couponData = {
        code: code,
        name: name,
        type: couponType,
        value: value,
        usageLimit: usageLimit,
        startDate: startDate.toISOString(),
        endDate: endDate + 'T23:59:59',
        minOrderValue: minOrderValue ? parseFloat(minOrderValue.replace(/[^0-9]/g, '')) : 0,
        isActive: isActive,
        usedCount: 0,
        description: ''
    };
    
    console.log('📦 Dữ liệu gửi lên BE:', couponData);
    
    try {
        if (editingCouponId) {
            await updateCouponAPI(editingCouponId, couponData);
            showToastMessage('Cập nhật mã giảm giá thành công!', 'success');
        } else {
            await addCouponAPI(couponData);
            showToastMessage('Thêm mã giảm giá thành công!', 'success');
        }
        closeModal();
        await loadCoupons();
    } catch (error) {
        console.error('Lỗi khi lưu:', error);
        showToastMessage(editingCouponId ? 'Cập nhật thất bại!' : 'Thêm mã giảm giá thất bại!', 'error');
    }
};

window.toggleCouponStatus = async (id) => {
    try {
        await toggleCouponStatusAPI(id);
        showToastMessage('Cập nhật trạng thái thành công!', 'success');
        await loadCoupons();
    } catch (error) {
        showToastMessage('Cập nhật trạng thái thất bại!', 'error');
    }
};

window.deleteCoupon = async (id) => {
    const coupon = allCoupons.find(c => c.id === id);
    if (!coupon) return;
    
    if (confirm(`Bạn có chắc muốn xóa mã giảm giá "${coupon.code}"?`)) {
        try {
            await deleteCouponAPI(id);
            showToastMessage('Xóa mã giảm giá thành công!', 'success');
            await loadCoupons();
        } catch (error) {
            showToastMessage('Xóa mã giảm giá thất bại!', 'error');
        }
    }
};

// ============================================
// LOAD DATA
// ============================================

const loadCoupons = async () => {
    try {
        allCoupons = await fetchAllCoupons();
        applyFilters();
        console.log('✅ Đã tải', allCoupons.length, 'mã giảm giá');
    } catch (error) {
        console.error('❌ Lỗi tải mã giảm giá:', error);
        showToastMessage('Không thể tải danh sách mã giảm giá', 'error');
    }
};

// ============================================
// SEARCH & FILTER EVENTS
// ============================================

const initSearch = () => {
    const searchInput = document.getElementById('searchCoupon');
    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
        currentKeyword = e.target.value.toLowerCase().trim();
        applyFilters();
    });
};

const initFilters = () => {
    document.getElementById('statusFilter')?.addEventListener('change', (e) => {
        currentStatusFilter = e.target.value;
        applyFilters();
    });
    
    document.getElementById('typeFilter')?.addEventListener('change', (e) => {
        currentTypeFilter = e.target.value;
        applyFilters();
    });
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
};

const initLogout = () => {
    const logoutBtn = document.getElementById('logoutBtn');
    if (!logoutBtn) return;
    
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('elora_user');
        showToastMessage('Đã đăng xuất thành công!', 'success');
        setTimeout(() => {
            window.location.href = '../../auth/dang-nhap.html';
        }, 1000);
    });
};

const initNewsletter = () => {
    const newsletterBtn = document.getElementById('newsletterBtn');
    const emailInput = document.getElementById('newsletterEmail');

    if (newsletterBtn && emailInput) {
        newsletterBtn.addEventListener('click', () => {
            const email = emailInput.value.trim();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (email && emailRegex.test(email)) {
                showToastMessage('Đăng ký nhận tin thành công!', 'success');
                emailInput.value = '';
            } else {
                showToastMessage('Vui lòng nhập email hợp lệ', 'error');
            }
        });
    }
};

// ============================================
// SHOW TOAST
// ============================================

const showToastMessage = (message, type = 'success') => {
    const oldToast = document.querySelector('.admin-toast');
    if (oldToast) oldToast.remove();

    const colors = {
        success: 'bg-green-50 border-green-200 text-green-700',
        error: 'bg-red-50 border-red-200 text-red-700',
        info: 'bg-blue-50 border-blue-200 text-blue-700',
        warning: 'bg-yellow-50 border-yellow-200 text-yellow-700'
    };

    const icons = {
        success: 'check_circle',
        error: 'error',
        info: 'info',
        warning: 'warning'
    };

    const toast = document.createElement('div');
    toast.className = `admin-toast fixed top-24 right-6 z-[9999] flex items-center gap-3 px-5 py-4 rounded-2xl border shadow-xl backdrop-blur-xl transition-all duration-500 ${colors[type] || colors.success}`;
    toast.style.transform = 'translateX(120%)';
    toast.innerHTML = `
        <span class="material-symbols-outlined">${icons[type] || icons.success}</span>
        <span class="text-sm font-medium">${message}</span>
    `;

    document.body.appendChild(toast);
    setTimeout(() => toast.style.transform = 'translateX(0)', 10);
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Quản lý mã giảm giá khởi động...');
    
    if (!checkAuth()) return;
    
    initAdminDropdown();
    initLogout();
    initNewsletter();
    initSearch();
    initFilters();
    
    document.getElementById('addCouponBtn')?.addEventListener('click', openAddModal);
    document.getElementById('closeModalBtn')?.addEventListener('click', closeModal);
    document.getElementById('cancelModalBtn')?.addEventListener('click', closeModal);
    document.getElementById('saveCouponBtn')?.addEventListener('click', saveCoupon);
    
    document.getElementById('couponModal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('couponModal')) closeModal();
    });
    
    await loadCoupons();
    
    console.log('✅ Quản lý mã giảm giá sẵn sàng');
});

window.showToast = showToastMessage;