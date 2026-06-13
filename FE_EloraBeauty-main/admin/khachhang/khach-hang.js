// ===== ELORA - Quản lý khách hàng =====

const ADMIN_API = 'http://localhost:8081/api/admin';
const token = localStorage.getItem('token');

// State
let allCustomers = [];
let filteredCustomers = [];
let currentPage = 1;
const itemsPerPage = 8;
let currentStatusFilter = 'all';
let currentKeyword = '';
let editingCustomerId = null;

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
            alert('Phiên đăng nhập hết hạn!');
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

const fetchAllCustomers = async () => {
    try {
        const result = await apiFetch(`${ADMIN_API}/users/all`);
        console.log('📦 API Response:', result);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy khách hàng:', error);
        return [];
    }
};

const updateCustomerAPI = async (customerId, customerData) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/users/update/${customerId}`, {
            method: 'PUT',
            body: JSON.stringify(customerData)
        });
        return result;
    } catch (error) {
        console.error('Lỗi cập nhật khách hàng:', error);
        throw error;
    }
};

const toggleCustomerStatusAPI = async (customerId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/users/toggle/${customerId}`, {
            method: 'PATCH'
        });
        return result;
    } catch (error) {
        console.error('Lỗi cập nhật trạng thái:', error);
        throw error;
    }
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

const getStatusText = (isActive) => {
    return isActive ? 'Hoạt động' : 'Không hoạt động';
};

const getStatusClass = (isActive) => {
    return isActive ? 'active' : 'inactive';
};

const formatDate = (dateString) => {
    if (!dateString) return '---';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
};

const formatPrice = (price) => {
    if (!price && price !== 0) return '0₫';
    return price.toLocaleString() + '₫';
};

// ============================================
// FILTER & SEARCH
// ============================================

const applyFilters = () => {
    let result = [...allCustomers];
    
    if (currentStatusFilter !== 'all') {
        const isActive = currentStatusFilter === 'active';
        result = result.filter(c => c.isActive === isActive);
    }
    
    if (currentKeyword) {
        const keyword = currentKeyword.toLowerCase();
        result = result.filter(c => 
            (c.fullName?.toLowerCase().includes(keyword)) ||
            (c.username?.toLowerCase().includes(keyword)) ||
            (c.email?.toLowerCase().includes(keyword))
        );
    }
    
    filteredCustomers = result;
    currentPage = 1;
    renderCustomers();
};

// ============================================
// RENDER FUNCTIONS
// ============================================

const renderCustomers = () => {
    const tbody = document.getElementById('customerTableBody');
    if (!tbody) return;

    if (filteredCustomers.length === 0) {
        tbody.innerHTML = '在美国<td colspan="7" class="text-center py-8 text-text-soft/60">Không có khách hàng nào</td> </div>';
        renderPagination(0);
        return;
    }

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedCustomers = filteredCustomers.slice(start, end);

    let html = '';
    for (const customer of paginatedCustomers) {
        const name = customer.fullName || customer.username || 'Khách hàng';
        const initial = name.charAt(0).toUpperCase();
        const statusClass = getStatusClass(customer.isActive);
        const statusText = getStatusText(customer.isActive);
        
        // Lấy dữ liệu từ API
        const phone = customer.phone || '---';
        const totalSpent = customer.totalSpent || 0;
        const orderCount = customer.orderCount || 0;
        
        html += `
            <tr>
                <td>
                    <div class="customer-info">
                        <div class="customer-avatar">${initial}</div>
                        <span class="customer-name">${name}</span>
                    </div>
                 </div>
                <td>${customer.email || '---'} </div>
                <td>${phone} </div>
                <td>${formatPrice(totalSpent)}</td>
                <td>${orderCount}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span> </div>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn" onclick="viewCustomer(${customer.id})" title="Xem chi tiết">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn" onclick="openEditModal(${customer.id})" title="Chỉnh sửa">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn" onclick="toggleCustomerStatus(${customer.id})" title="${customer.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}">
                            <i class="fas ${customer.isActive ? 'fa-ban' : 'fa-check-circle'}"></i>
                        </button>
                    </div>
                 </div>
             </div>
        `;
    }
    
    tbody.innerHTML = html;
    renderPagination(filteredCustomers.length);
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
    renderCustomers();
};

// ============================================
// CUSTOMER ACTIONS
// ============================================

window.viewCustomer = (id) => {
    const customer = allCustomers.find(c => c.id === id);
    if (!customer) return;
    
    const name = customer.fullName || customer.username || 'Khách hàng';
    const statusText = getStatusText(customer.isActive);
    const statusClass = getStatusClass(customer.isActive);
    const initial = name.charAt(0).toUpperCase();
    const totalSpent = customer.totalSpent || 0;
    const orderCount = customer.orderCount || 0;
    
    const modalBody = document.getElementById('viewCustomerBody');
    modalBody.innerHTML = `
        <div style="text-align: center; margin-bottom: 2rem;">
            <div style="width: 80px; height: 80px; background: #f8bbd0; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem;">
                <span style="font-size: 2rem; color: white;">${initial}</span>
            </div>
            <h4 style="font-size: 1.3rem; margin-bottom: 0.5rem;">${name}</h4>
            <span class="status-badge ${statusClass}">${statusText}</span>
        </div>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
            <div><strong>Tên đăng nhập:</strong><p>${customer.username || '---'}</p></div>
            <div><strong>Email:</strong><p>${customer.email || '---'}</p></div>
            <div><strong>Số điện thoại:</strong><p>${customer.phone || '---'}</p></div>
            <div><strong>Vai trò:</strong><p>${customer.role || 'CUSTOMER'}</p></div>
            <div><strong>Tổng chi tiêu:</strong><p style="color:#f8bbd0; font-weight:bold;">${formatPrice(totalSpent)}</p></div>
            <div><strong>Số đơn hàng:</strong><p>${orderCount}</p></div>
        </div>
        
        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #f0e0d8;">
            <span style="color: #999;">Ngày tham gia:</span>
            <p>${formatDate(customer.createdAt)}</p>
        </div>
    `;
    
    document.getElementById('viewCustomerModal').classList.remove('hidden');
    
    document.getElementById('editFromViewBtn').onclick = () => {
        document.getElementById('viewCustomerModal').classList.add('hidden');
        openEditModal(id);
    };
};

window.openEditModal = (id) => {
    const customer = allCustomers.find(c => c.id === id);
    if (!customer) return;
    
    editingCustomerId = id;
    
    document.getElementById('editCustomerName').value = customer.fullName || '';
    document.getElementById('editCustomerEmail').value = customer.email || '';
    document.getElementById('editCustomerPhone').value = customer.phone || '';
    document.getElementById('editCustomerStatus').value = customer.isActive ? 'active' : 'inactive';
    
    document.getElementById('editCustomerModal').classList.remove('hidden');
};

window.openAddModal = () => {
    document.getElementById('addCustomerForm').reset();
    document.getElementById('addCustomerStatus').value = 'active';
    document.getElementById('addCustomerPassword').value = 'customer123';
    document.getElementById('addCustomerModal').classList.remove('hidden');
};

const closeEditModal = () => {
    document.getElementById('editCustomerModal').classList.add('hidden');
};

const closeAddModal = () => {
    document.getElementById('addCustomerModal').classList.add('hidden');
};

const closeViewModal = () => {
    document.getElementById('viewCustomerModal').classList.add('hidden');
};

const saveEditCustomer = async () => {
    const fullName = document.getElementById('editCustomerName').value.trim();
    const email = document.getElementById('editCustomerEmail').value.trim();
    const phone = document.getElementById('editCustomerPhone').value.trim();
    const isActive = document.getElementById('editCustomerStatus').value === 'active';
    
    if (!fullName || !email) {
        alert('Vui lòng điền đầy đủ thông tin bắt buộc!');
        return;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('Email không hợp lệ!');
        return;
    }
    
    const customerData = { fullName, email, phone, isActive };
    
    try {
        await updateCustomerAPI(editingCustomerId, customerData);
        alert('Cập nhật khách hàng thành công!');
        closeEditModal();
        await loadCustomers();
    } catch (error) {
        alert('Cập nhật thất bại!');
    }
};

const saveAddCustomer = async () => {
    alert('Tính năng đang phát triển!');
    closeAddModal();
};

window.toggleCustomerStatus = async (id) => {
    try {
        await toggleCustomerStatusAPI(id);
        alert('Cập nhật trạng thái thành công!');
        await loadCustomers();
    } catch (error) {
        alert('Cập nhật trạng thái thất bại!');
    }
};

// ============================================
// LOAD DATA
// ============================================

const loadCustomers = async () => {
    try {
        allCustomers = await fetchAllCustomers();
        console.log('✅ Đã tải', allCustomers.length, 'khách hàng');
        if (allCustomers.length > 0) {
            console.log('📋 Mẫu khách hàng:', allCustomers[0]);
        }
        applyFilters();
    } catch (error) {
        console.error('❌ Lỗi tải khách hàng:', error);
        alert('Không thể tải danh sách khách hàng');
    }
};

// ============================================
// SEARCH & FILTER EVENTS
// ============================================

const initSearch = () => {
    const searchInput = document.getElementById('searchCustomer');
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
        alert('Đã đăng xuất thành công!');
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
                alert('Đăng ký nhận tin thành công!');
                emailInput.value = '';
            } else {
                alert('Vui lòng nhập email hợp lệ');
            }
        });
    }
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Quản lý khách hàng khởi động...');
    
    if (!checkAuth()) return;
    
    initAdminDropdown();
    initLogout();
    initNewsletter();
    initSearch();
    initFilters();
    
    document.getElementById('addCustomerBtn')?.addEventListener('click', openAddModal);
    document.getElementById('closeEditModalBtn')?.addEventListener('click', closeEditModal);
    document.getElementById('cancelEditBtn')?.addEventListener('click', closeEditModal);
    document.getElementById('saveEditBtn')?.addEventListener('click', saveEditCustomer);
    document.getElementById('closeAddModalBtn')?.addEventListener('click', closeAddModal);
    document.getElementById('cancelAddBtn')?.addEventListener('click', closeAddModal);
    document.getElementById('saveAddBtn')?.addEventListener('click', saveAddCustomer);
    document.getElementById('closeViewModalBtn')?.addEventListener('click', closeViewModal);
    document.getElementById('closeViewBtn')?.addEventListener('click', closeViewModal);
    
    document.getElementById('editCustomerModal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('editCustomerModal')) closeEditModal();
    });
    document.getElementById('addCustomerModal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('addCustomerModal')) closeAddModal();
    });
    document.getElementById('viewCustomerModal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('viewCustomerModal')) closeViewModal();
    });
    
    await loadCustomers();
    
    console.log('✅ Quản lý khách hàng sẵn sàng');
});