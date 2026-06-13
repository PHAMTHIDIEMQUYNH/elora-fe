

const ADMIN_API = 'http://localhost:8081/api/admin';
const token = localStorage.getItem('token');


// State
let allOrders = [];
let filteredOrders = [];
let currentPage = 1;
const itemsPerPage = 8;
let currentStatusFilter = 'all';
let currentDateSort = 'newest';
let currentKeyword = '';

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
            showToast('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại!', 'error');
            setTimeout(() => {
                window.location.href = '../../auth/dang-nhap.html';
            }, 1500);
            throw new Error('Unauthorized');
        }
        
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

const fetchAllOrders = async () => {
    try {
        const result = await apiFetch(`${ADMIN_API}/orders/all`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy đơn hàng:', error);
        return [];
    }
};

const fetchOrderDetail = async (orderId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/orders/${orderId}`);
        return result.data;
    } catch (error) {
        console.error('Lỗi lấy chi tiết đơn hàng:', error);
        return null;
    }
};

const updateOrderStatusAPI = async (orderId, statusId, isAdmin = false) => {
    // URL phải là http://localhost:8081/api/orders/cancel/56?isAdmin=true
    const url = `http://localhost:8081/api/orders/cancel/${orderId}?isAdmin=${isAdmin}`;
    const result = await apiFetch(url, { method: 'PUT' });
    return result;
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

const getStatusClass = (statusId, statusName) => {
    const name = statusName || getStatusNameById(statusId);
    switch(name) {
        case 'Chờ xác nhận': return 'pending';
        case 'Đã xác nhận': return 'confirmed';
        case 'Đang giao': return 'shipped';
        case 'Đã giao': return 'delivered';
        case 'Đã hủy': return 'cancelled';
        default: return 'pending';
    }
};

const getStatusText = (statusId, statusName) => {
    const name = statusName || getStatusNameById(statusId);
    switch(name) {
        case 'Chờ xác nhận': return 'Chờ xác nhận';
        case 'Đã xác nhận': return 'Đã xác nhận';
        case 'Đang giao': return 'Đang giao';
        case 'Đã giao': return 'Đã giao';
        case 'Đã hủy': return 'Đã hủy';
        default: return name || 'Chờ xác nhận';
    }
};

const getStatusNameById = (statusId) => {
    const statusMap = {
        1: 'Chờ xác nhận',
        2: 'Đã xác nhận',
        3: 'Đang giao',
        4: 'Đã giao',
        5: 'Đã hủy'
    };
    return statusMap[statusId] || 'Chờ xác nhận';
};

const getStatusIdByName = (statusName) => {
    const statusMap = {
        'Chờ xác nhận': 1,
        'Đã xác nhận': 2,
        'Đang giao': 3,
        'Đã giao': 4,
        'Đã hủy': 5
    };
    return statusMap[statusName] || 1;
};

const formatDate = (dateString) => {
    if (!dateString) return '--/--/----';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
};

const formatDateTime = (dateString) => {
    if (!dateString) return '--/--/---- --:--';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN') + ' ' + date.toLocaleTimeString('vi-VN');
};

// HÀM LẤY ĐỊA CHỈ TỪ OBJECT
const getAddressText = (address) => {
    if (!address) return 'Chưa cập nhật';
    
    // Nếu address là object
    if (typeof address === 'object') {
        const parts = [];
        
        // Lấy detailedAddress
        if (address.detailedAddress) parts.push(address.detailedAddress);
        else if (address.address) parts.push(address.address);
        else if (address.street) parts.push(address.street);
        
        // Lấy ward (phường/xã)
        if (address.ward) parts.push(address.ward);
        
        // Lấy district (quận/huyện)
        if (address.district) parts.push(address.district);
        
        // Lấy province (tỉnh/thành phố)
        if (address.province) parts.push(address.province);
        
        if (parts.length > 0) {
            return parts.join(', ');
        }
        
        // Nếu không có field nào, thử lấy recipientName và recipientPhone
        if (address.recipientName) {
            return `${address.recipientName} - ${address.recipientPhone || ''}`;
        }
        
        return JSON.stringify(address);
    }
    
    // Nếu address là string
    if (typeof address === 'string') {
        return address;
    }
    
    return 'Chưa cập nhật';
};

// ============================================
// FILTER & SORT FUNCTIONS
// ============================================

const applyFilters = () => {
    let result = [...allOrders];
    
    if (currentStatusFilter !== 'all') {
        result = result.filter(o => {
            const statusName = o.status?.name || getStatusNameById(o.statusId);
            return statusName === currentStatusFilter;
        });
    }
    
    if (currentKeyword) {
        const keyword = currentKeyword.toLowerCase();
        result = result.filter(o => 
            o.id.toString().includes(keyword) || 
            o.orderNumber?.toLowerCase().includes(keyword) ||
            (o.user && o.user.fullName && o.user.fullName.toLowerCase().includes(keyword)) ||
            (o.user && o.user.username && o.user.username.toLowerCase().includes(keyword))
        );
    }
    
    if (currentDateSort === 'newest') {
        result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (currentDateSort === 'oldest') {
        result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }
    
    filteredOrders = result;
    currentPage = 1;
    renderOrders();
};

// ============================================
// RENDER FUNCTIONS
// ============================================

const renderOrders = () => {
    const tbody = document.getElementById('orderTableBody');
    if (!tbody) return;

    if (filteredOrders.length === 0) {
        tbody.innerHTML = '在美国<td colspan="7" class="text-center py-8 text-text-soft/60">Không có đơn hàng nào</div> </div>';
        renderPagination(0);
        return;
    }

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedOrders = filteredOrders.slice(start, end);

    tbody.innerHTML = paginatedOrders.map(order => {
        const customerName = order.user?.fullName || order.user?.username || 'Khách hàng';
        const productName = order.orderDetails && order.orderDetails.length > 0 
            ? order.orderDetails[0].productName || 'Sản phẩm'
            : 'Đơn hàng';
        const statusName = order.status?.name || getStatusNameById(order.statusId);
        
        return `
             <tr>
                 <td>${order.orderNumber || order.id}</td>
                 <td>${customerName}</td>
                 <td>${formatDate(order.createdAt)}</td>
                 <td>${productName}</td>
                 <td>${(order.totalAmount || 0).toLocaleString()}₫</td>
                 <td><span class="status-badge ${getStatusClass(order.statusId, statusName)}">${getStatusText(order.statusId, statusName)}</span></td>
                 <td>
                    <div class="action-buttons">
                        <button class="action-btn" onclick="viewOrder(${order.id})" title="Xem chi tiết">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn" onclick="editOrder(${order.id})" title="Cập nhật">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn" onclick="deleteOrder(${order.id})" title="Hủy đơn">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                  </td>
              </tr>
        `;
    }).join('');

    renderPagination(filteredOrders.length);
};

const renderPagination = (totalItems) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const pagination = document.getElementById('pagination');
    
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
    renderOrders();
};

// ============================================
// ORDER ACTIONS
// ============================================

window.viewOrder = async (orderId) => {
    try {
        const order = await fetchOrderDetail(orderId);
        if (order) {
            showOrderDetailModal(order);
        }
    } catch (error) {
        showToast('Không thể tải chi tiết đơn hàng!', 'error');
    }
};

const showOrderDetailModal = (order) => {
    const modal = document.createElement('div');
    modal.className = 'order-modal active';
    modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';
    
    const customerName = order.user?.fullName || order.user?.username || 'Khách hàng';
    const customerEmail = order.user?.email || 'Chưa có email';
    const customerPhone = order.user?.phone || 'Chưa có số điện thoại';
    
    // Lấy địa chỉ từ address object
    const addressText = getAddressText(order.address);
    
    const statusName = order.status?.name || getStatusNameById(order.statusId);
    const paymentMethod = order.paymentMethod || 'COD';
    const paymentStatus = order.paymentStatus || order.payment_status || 'pending';
    
    let productsHtml = '';
    if (order.orderDetails && order.orderDetails.length > 0) {
        productsHtml = order.orderDetails.map(item => {
            const itemTotal = item.total || (item.price * item.quantity);
            return `
                <div style="display:flex; justify-content:space-between; padding:12px 0; border-bottom:1px solid #f0f0f0;">
                    <div style="flex:1;">
                        <div style="font-weight:500; color:#5d4037;">${item.productName}</div>
                        <div style="font-size:12px; color:#999; margin-top:4px;">SL: ${item.quantity} x ${(item.price || 0).toLocaleString()}₫</div>
                        ${item.variantInfo ? `<div style="font-size:11px; color:#f8bbd0; margin-top:2px;">Phân loại: ${item.variantInfo}</div>` : ''}
                    </div>
                    <div style="font-weight:600; color:#f8bbd0; min-width:100px; text-align:right;">
                        ${itemTotal.toLocaleString()}₫
                    </div>
                </div>
            `;
        }).join('');
    } else {
        productsHtml = '<p class="text-center py-4 text-text-soft/60">Không có sản phẩm</p>';
    }
    
    // Xác định màu cho payment status
    const paymentStatusColor = paymentStatus === 'success' ? '#4caf50' : (paymentStatus === 'failed' ? '#f44336' : '#ff9800');
    const paymentStatusText = paymentStatus === 'success' ? 'Thành công' : (paymentStatus === 'failed' ? 'Thất bại' : 'Chờ thanh toán');
    
    modal.innerHTML = `
        <div class="order-modal-content" style="background:white;border-radius:2rem;max-width:650px;width:90%;max-height:85vh;overflow-y:auto;padding:2rem;box-shadow:0 20px 35px rgba(0,0,0,0.2);">
            <div class="modal-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;border-bottom:2px solid #f8bbd0;padding-bottom:1rem;">
                <h3 style="font-family:Cormorant Garamond,serif;font-size:1.8rem;color:#5d4037;">Chi tiết đơn hàng</h3>
                <button class="modal-close" onclick="this.closest('.order-modal').remove()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;color:#999;">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="modal-body">
                <div style="margin-bottom: 1.5rem; background:#faf5f0; padding:1rem; border-radius:1rem;">
                    <h4 style="color: #f8bbd0; margin-bottom: 0.8rem; font-weight: 600; display:flex; align-items:center; gap:0.5rem;">
                        <span class="material-symbols-outlined" style="font-size:1.2rem;">receipt</span> Thông tin đơn hàng
                    </h4>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                        <p><strong>Mã đơn:</strong> ${order.orderNumber || order.id}</p>
                        <p><strong>Ngày đặt:</strong> ${formatDateTime(order.createdAt)}</p>
                        <p><strong>Trạng thái:</strong> <span class="status-badge ${getStatusClass(order.statusId, statusName)}" style="display:inline-block;">${getStatusText(order.statusId, statusName)}</span></p>
                        <p><strong>Thanh toán:</strong> ${paymentMethod} - <span style="color:${paymentStatusColor};">${paymentStatusText}</span></p>
                    </div>
                </div>
                
                <div style="margin-bottom: 1.5rem; background:#faf5f0; padding:1rem; border-radius:1rem;">
                    <h4 style="color: #f8bbd0; margin-bottom: 0.8rem; font-weight: 600; display:flex; align-items:center; gap:0.5rem;">
                        <span class="material-symbols-outlined" style="font-size:1.2rem;">person</span> Thông tin khách hàng
                    </h4>
                    <p><strong>Họ tên:</strong> ${customerName}</p>
                    <p><strong>Email:</strong> ${customerEmail}</p>
                    <p><strong>Số điện thoại:</strong> ${customerPhone}</p>
                    <p><strong>Địa chỉ giao hàng:</strong> ${addressText}</p>
                </div>
                
                <div style="margin-bottom: 1.5rem;">
                    <h4 style="color: #f8bbd0; margin-bottom: 0.8rem; font-weight: 600; display:flex; align-items:center; gap:0.5rem;">
                        <span class="material-symbols-outlined" style="font-size:1.2rem;">shopping_bag</span> Sản phẩm
                    </h4>
                    <div style="background:#faf5f0; border-radius:1rem; padding:0.5rem 1rem;">
                        ${productsHtml}
                    </div>
                    <div style="margin-top: 1rem;">
                        <div style="display:flex; justify-content:space-between; padding:8px 0;">
                            <span>Tạm tính:</span>
                            <span>${(order.subtotal || 0).toLocaleString()}₫</span>
                        </div>
                        <div style="display:flex; justify-content:space-between; padding:8px 0;">
                            <span>Phí vận chuyển:</span>
                            <span>${(order.shippingFee || 0).toLocaleString()}₫</span>
                        </div>
                        <div style="display:flex; justify-content:space-between; padding:8px 0; color:#f8bbd0;">
                            <span>Giảm giá:</span>
                            <span>-${(order.discountAmount || 0).toLocaleString()}₫</span>
                        </div>
                        <div style="display:flex; justify-content:space-between; padding:12px 0; margin-top:8px; border-top:2px solid #f8bbd0; font-weight:bold; font-size:1.2rem;">
                            <span>Tổng cộng:</span>
                            <span style="color:#f8bbd0;">${(order.totalAmount || 0).toLocaleString()}₫</span>
                        </div>
                    </div>
                </div>
                ${order.notes ? `
                <div style="background:#faf5f0; padding:0.8rem; border-radius:1rem;">
                    <p><strong>Ghi chú:</strong> ${order.notes}</p>
                </div>
                ` : ''}
            </div>
            <div class="modal-footer" style="display:flex; gap:1rem; justify-content:flex-end; margin-top:1.5rem; padding-top:1rem; border-top:1px solid #f0f0f0;">
                <button class="filter-btn" style="background: transparent; color: #5d4037; border: 1px solid #f8bbd0; cursor:pointer; padding:0.6rem 1.2rem; border-radius:2rem;" onclick="this.closest('.order-modal').remove()">
                    Đóng
                </button>
                <button class="filter-btn" onclick="updateOrderStatusFromModal(${order.id})" style="background:#f8bbd0; color:white; border:none; cursor:pointer; padding:0.6rem 1.2rem; border-radius:2rem;">
                    Cập nhật trạng thái
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
};

const showStatusUpdateModal = (orderId, currentStatus) => {
    const modal = document.createElement('div');
    modal.className = 'status-modal';
    modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;';
    
    const statuses = [
        { id: 1, name: 'Chờ xác nhận', icon: 'pending' },
        { id: 2, name: 'Đã xác nhận', icon: 'check_circle' },
        { id: 3, name: 'Đang giao', icon: 'local_shipping' },
        { id: 4, name: 'Đã giao', icon: 'task_alt' },
        { id: 5, name: 'Đã hủy', icon: 'cancel' }
    ];
    
    modal.innerHTML = `
        <div class="status-modal-content" style="background:white;border-radius:2rem;max-width:400px;width:90%;padding:2rem;text-align:center;">
            <div style="width:70px;height:70px;border-radius:50%;background:#fce4ec;display:flex;align-items:center;justify-content:center;margin:0 auto 1rem;">
                <span class="material-symbols-outlined" style="font-size:36px;color:#f8bbd0;">edit_note</span>
            </div>
            <h3 style="font-family:Cormorant Garamond,serif;font-size:1.6rem;margin-bottom:1rem;color:#5d4037;">Cập nhật trạng thái</h3>
            <p style="color:rgba(93,64,55,0.6);margin-bottom:1.5rem;">Đơn hàng #${orderId}</p>
            <div style="display:flex;flex-direction:column;gap:0.75rem;margin-bottom:1.5rem;">
                ${statuses.map(s => `
                    <button class="status-option-btn" data-status-id="${s.id}" data-status-name="${s.name}" 
                            style="display:flex;align-items:center;gap:1rem;padding:0.8rem 1.5rem;border:none;border-radius:3rem;background:${currentStatus === s.name ? '#f8bbd0' : '#faf5f0'};color:${currentStatus === s.name ? 'white' : '#5d4037'};cursor:pointer;transition:all 0.3s ease;width:100%;justify-content:center;">
                        <span class="material-symbols-outlined">${s.icon}</span>
                        <span>${s.name}</span>
                    </button>
                `).join('')}
            </div>
            <div style="display:flex;gap:1rem;">
                <button class="modal-btn cancel-btn" style="flex:1;padding:0.8rem;border:1px solid #f8bbd0;border-radius:3rem;background:white;color:#5d4037;cursor:pointer;">Hủy</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelectorAll('.status-option-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const statusId = parseInt(btn.dataset.statusId);
            const statusName = btn.dataset.statusName;
            
            try {
                await updateOrderStatusAPI(orderId, statusId);
                showToast(`Đã cập nhật đơn hàng #${orderId} sang "${statusName}"`, 'success');
                modal.remove();
                await loadOrders();
            } catch (error) {
                showToast('Cập nhật thất bại!', 'error');
            }
        });
    });
    
    modal.querySelector('.cancel-btn').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
};

window.editOrder = async (orderId) => {
    const order = allOrders.find(o => o.id === orderId);
    const currentStatus = order?.status?.name || getStatusNameById(order?.statusId);
    showStatusUpdateModal(orderId, currentStatus);
};

window.deleteOrder = async (orderId) => {
    if (confirm(`Bạn có chắc muốn hủy đơn hàng #${orderId}?`)) {
        try {
            console.log(" DEBUG: Admin đang hủy đơn #" + orderId);
            console.log("DEBUG: isAdmin = true");
            
            await updateOrderStatusAPI(orderId, 5, true);
            
            console.log(" DEBUG: Đã gọi API hủy đơn thành công");
            showToast(`Đã hủy đơn hàng #${orderId}`, 'success');
            await loadOrders();
        } catch (error) {
            console.error(" DEBUG: Lỗi khi hủy đơn:", error);
            showToast('Hủy đơn thất bại!', 'error');
        }
    }
};

window.updateOrderStatusFromModal = (orderId) => {
    const modal = document.querySelector('.order-modal');
    if (modal) modal.remove();
    editOrder(orderId);
};

// ============================================
// EXPORT EXCEL
// ============================================

const exportToExcel = () => {
    if (filteredOrders.length === 0) {
        showToast('Không có dữ liệu để xuất!', 'warning');
        return;
    }
    
    showToast('Đang xuất file Excel...', 'info');
    
    setTimeout(() => {
        const headers = ['Mã đơn', 'Khách hàng', 'Ngày đặt', 'Sản phẩm', 'Tổng tiền', 'Trạng thái', 'Thanh toán'];
        const csvContent = [
            headers.join(','),
            ...filteredOrders.map(order => {
                const customerName = order.user?.fullName || order.user?.username || 'Khách hàng';
                const productName = order.orderDetails && order.orderDetails.length > 0 
                    ? order.orderDetails[0].productName || 'Sản phẩm'
                    : 'Đơn hàng';
                const statusName = order.status?.name || getStatusNameById(order.statusId);
                const paymentStatus = order.paymentStatus || order.payment_status || 'pending';
                return `"${order.orderNumber || order.id}","${customerName}","${formatDate(order.createdAt)}","${productName}","${(order.totalAmount || 0).toLocaleString()}₫","${getStatusText(order.statusId, statusName)}","${paymentStatus === 'success' ? 'Đã thanh toán' : 'Chưa thanh toán'}"`;
            })
        ].join('\n');
        
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `don-hang-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        
        showToast('Xuất file thành công!', 'success');
    }, 500);
};

// ============================================
// LOAD DATA
// ============================================

const loadOrders = async () => {
    try {
        allOrders = await fetchAllOrders();
        applyFilters();
        console.log('✅ Đã tải', allOrders.length, 'đơn hàng');
    } catch (error) {
        console.error('❌ Lỗi tải đơn hàng:', error);
        showToast('Không thể tải danh sách đơn hàng', 'error');
    }
};

// ============================================
// INITIALIZATION
// ============================================

const initSearch = () => {
    const searchInput = document.getElementById('searchOrder');
    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
        currentKeyword = e.target.value.toLowerCase().trim();
        applyFilters();
    });
};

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
        showToast('Đã đăng xuất thành công!', 'success');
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
            if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showToast('Đăng ký nhận tin thành công!', 'success');
                emailInput.value = '';
            } else {
                showToast('Vui lòng nhập email hợp lệ', 'error');
            }
        });
    }
};

const showToast = (message, type = 'success') => {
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
    requestAnimationFrame(() => toast.style.transform = 'translateX(0)');
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Quản lý đơn hàng khởi động...');
    
    if (!checkAuth()) return;
    
    initAdminDropdown();
    initLogout();
    initNewsletter();
    initSearch();
    
    document.getElementById('statusFilter')?.addEventListener('change', (e) => {
        currentStatusFilter = e.target.value;
        applyFilters();
    });
    
    document.getElementById('dateFilter')?.addEventListener('change', (e) => {
        currentDateSort = e.target.value;
        applyFilters();
    });
    
    document.getElementById('exportBtn')?.addEventListener('click', exportToExcel);
    
    await loadOrders();
    
    console.log('✅ Quản lý đơn hàng sẵn sàng');
});

window.showToast = showToast;