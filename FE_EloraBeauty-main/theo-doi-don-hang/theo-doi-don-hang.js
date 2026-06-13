const BASE_URL = 'http://localhost:8081/api';
const token = localStorage.getItem('token');
const userId = localStorage.getItem('userId');

let orders = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', () => {
    if (!token || !userId) {
        window.location.href = '../auth/dang-nhap.html';
        return;
    }
    fetchUserOrders();
    setupFilterEvents();
});

// Hàm hiển thị thông báo - Tông hồng
function showNotification(message, type = 'success') {
    const oldPopup = document.querySelector('.notification-popup');
    if (oldPopup) oldPopup.remove();
    
    const popup = document.createElement('div');
    popup.className = 'notification-popup fixed top-5 right-5 z-[9999] animate-fadeIn';
    
    const colors = {
        success: { bg: '#f8bbd0', icon: 'check_circle', border: 'border-[#f8bbd0]' },
        error: { bg: '#ef4444', icon: 'error', border: 'border-red-500' },
        warning: { bg: '#f59e0b', icon: 'warning', border: 'border-yellow-500' }
    };
    
    const color = colors[type] || colors.success;
    
    popup.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl border-l-4 ${color.border} p-4 min-w-[300px] flex items-start gap-3">
            <div class="rounded-full p-2" style="background: ${color.bg}20;">
                <span class="material-symbols-outlined" style="color: ${color.bg}">${color.icon}</span>
            </div>
            <div class="flex-1">
                <p class="text-sm font-medium text-text-soft">${message}</p>
            </div>
            <button onclick="this.closest('.notification-popup').remove()" class="text-text-soft/20 hover:text-text-soft">
                <span class="material-symbols-outlined text-sm">close</span>
            </button>
        </div>
    `;
    
    document.body.appendChild(popup);
    
    setTimeout(() => {
        if (popup && popup.parentNode) popup.remove();
    }, 3000);
}

// Hàm hiển thị popup xác nhận - Tông hồng
function showConfirmPopup(title, message, onConfirm) {
    const oldPopup = document.querySelector('.confirm-popup-overlay');
    if (oldPopup) oldPopup.remove();
    
    const overlay = document.createElement('div');
    overlay.className = 'confirm-popup-overlay fixed inset-0 bg-black/50 backdrop-blur-sm z-[10000] flex items-center justify-center p-4';
    
    const popup = document.createElement('div');
    popup.className = 'bg-white rounded-[2rem] max-w-md w-full p-8 animate-fadeIn relative shadow-2xl border border-[#f8bbd0]/20';
    
    popup.innerHTML = `
        <button class="absolute top-4 right-4 text-gray-300 hover:text-[#f8bbd0]" id="closeConfirmPopup">
            <span class="material-symbols-outlined">close</span>
        </button>
        
        <div class="w-16 h-16 bg-[#fce4ec] rounded-full flex items-center justify-center mx-auto mb-4">
            <span class="material-symbols-outlined text-[#f8bbd0] text-3xl">warning</span>
        </div>
        
        <h3 class="font-display text-2xl text-center mb-2 text-[#2D2124]">${title}</h3>
        <p class="text-sm text-text-soft/60 text-center mb-8">${message}</p>
        
        <div class="flex gap-3">
            <button class="flex-1 px-6 py-3 border border-gray-200 rounded-full text-[10px] font-bold uppercase tracking-widest text-gray-400 hover:border-[#f8bbd0] hover:text-[#f8bbd0] transition-all" id="cancelConfirmBtn">
                KHÔNG
            </button>
            <button class="flex-1 px-6 py-3 bg-[#f8bbd0] text-white rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-[#e5b9b6] transition-all shadow-lg" id="okConfirmBtn">
                CÓ, HỦY ĐƠN
            </button>
        </div>
    `;
    
    overlay.appendChild(popup);
    document.body.appendChild(overlay);
    
    document.getElementById('closeConfirmPopup').addEventListener('click', () => overlay.remove());
    document.getElementById('cancelConfirmBtn').addEventListener('click', () => overlay.remove());
    document.getElementById('okConfirmBtn').addEventListener('click', () => {
        overlay.remove();
        onConfirm();
    });
    
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.remove();
    });
}

// Format tiền
function formatCurrency(price) {
    if (!price) return '0₫';
    return price.toLocaleString() + '₫';
}

// Format ngày tháng
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}
// Tính thời gian còn lại (đơn vị giây)
function getRemainingTime(expiredAt) {
    const now = new Date();
    const expired = new Date(expiredAt);
    const diff = expired - now;
    
    if (diff <= 0) return null;
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (3600000)) / (1000 * 60));
    const seconds = Math.floor((diff % 60000) / 1000);
    
    return { hours, minutes, seconds };
}

// Cập nhật đồng hồ đếm ngược
function updateCountdown(orderId, expiredAt) {
    const remaining = getRemainingTime(expiredAt);
    const countdownElement = document.getElementById(`countdown-${orderId}`);
    
    if (!countdownElement) return;
    
    if (!remaining) {
        countdownElement.innerHTML = '<span class="text-red-500 text-[10px]">Đã hết hạn</span>';
        return;
    }
    
    countdownElement.innerHTML = `${remaining.hours}h ${remaining.minutes}m ${remaining.seconds}s`;
    
    // Cập nhật mỗi giây
    const interval = setTimeout(() => updateCountdown(orderId, expiredAt), 1000);
    countdownIntervals.push(interval);
}

// 1. Lấy danh sách đơn hàng
async function fetchUserOrders() {
    const loader = document.getElementById('loadingState');
    if (loader) loader.classList.remove('hidden');
    
    try {
        const response = await fetch(`${BASE_URL}/orders/user/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.status === 403) {
            showNotification("Phiên đăng nhập hết hạn!", "error");
            setTimeout(() => {
                window.location.href = '../auth/dang-nhap.html';
            }, 1500);
            return;
        }
        
        const result = await response.json();
        
        orders = result.data ? result.data.sort((a, b) => b.id - a.id) : [];

        renderOrders();
    } catch (e) {
        console.error("Lỗi tải đơn hàng:", e);
        showNotification("Không thể tải danh sách đơn hàng!", "error");
    } finally {
        if (loader) loader.classList.add('hidden');
    }
}

// 2. Render danh sách đơn hàng - Tông hồng
// 2. Render danh sách đơn hàng - Tông hồng
function renderOrders() {
    const container = document.getElementById('ordersContainer');
    const empty = document.getElementById('emptyState');
    
    if (!container) return;
    
    const filterMap = {
        'all': 'all',
        'PENDING': 'Chờ xác nhận',
        'CONFIRMED': 'Đã xác nhận',
        'SHIPPING': 'Đang giao',
        'DELIVERED': 'Đã giao hàng',
        'CANCELLED': 'Đã hủy'
    };
    
    const filterValue = filterMap[currentFilter];
    
    const filtered = currentFilter === 'all' 
        ? orders 
        : orders.filter(o => o.status && o.status.name === filterValue);

    if (filtered.length === 0) {
        container.innerHTML = '';
        if (empty) empty.classList.remove('hidden');
        return;
    }
    if (empty) empty.classList.add('hidden');

    container.innerHTML = filtered.map(order => {
        const status = order.status || { name: 'Chờ xác nhận' };
        const statusConfig = getStatusConfig(status.name);
        
        const canCancel = status.name === 'Chờ xác nhận' || status.name === 'Đã xác nhận';

        // ========== THÊM KIỂM TRA HẾT HẠN ==========
        const isExpired = order.expiredAt && new Date(order.expiredAt) < new Date();
        
        const showRetryButton = (order.paymentStatus === 'pending' || order.paymentStatus === 'failed') && 
            (order.paymentMethod === 'VNPAY' || order.paymentMethod === 'MOMO') &&
            status.name !== 'Đã hủy' &&
            !isExpired;  // Ẩn nút nếu đã hết hạn
        // ==========================================
        
        const orderDate = order.createdAt ? new Date(order.createdAt).toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }) : '';

        return `
        <div class="bg-white/60 backdrop-blur-sm rounded-[2rem] border border-[#f8bbd0]/20 overflow-hidden shadow-sm mb-6 animate-fadeIn hover:shadow-[0_15px_30px_rgba(248,187,208,0.15)] hover:-translate-y-1 transition-all">
            <div class="p-8 flex flex-col md:flex-row justify-between gap-6 bg-gradient-to-br from-white to-[#fff5f8]">
                <div class="space-y-2">
                    <div class="flex items-center gap-3 flex-wrap">
                        <span class="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2D2124]">Mã đơn: ${order.orderNumber || `ELORA${order.id}`}</span>
                        <span class="px-4 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-widest border" 
                              style="background: ${statusConfig.bg}; color: ${statusConfig.color}; border-color: ${statusConfig.border}">
                            ${status.name}
                        </span>
                        ${isExpired ? '<span class="px-4 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-widest bg-red-100 text-red-500 border-red-200">HẾT HẠN</span>' : ''}
                    </div>
                    <p class="text-xs text-text-soft/40">${orderDate}</p>
                    ${showRetryButton && order.expiredAt ? `
                    <div class="mt-2">
                        <p class="text-[9px] text-text-soft/40">Thời gian còn lại để thanh toán:</p>
                        <p id="countdown-${order.id}" class="text-sm font-mono font-bold text-accent"></p>
                    </div>
                    ` : ''}
                </div>
                <div class="text-right">
                    <p class="text-[10px] uppercase font-bold text-text-soft/30 tracking-widest mb-1">Tổng thanh toán</p>
                    <p class="text-2xl font-display text-[#f8bbd0]">${(order.totalAmount || 0).toLocaleString()}₫</p>
                </div>
            </div>

            <div class="px-8 pb-8 flex justify-end gap-3 bg-white">
                ${showRetryButton ? `
                <button onclick="retryPayment(${order.id})" 
                        class="px-6 py-3 rounded-full bg-[#f8bbd0] text-[#2D2124] text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-[#f9a8d4] transition-all shadow-md">
                    Thanh toán 
                </button>
                ` : ''}
                ${canCancel && !isExpired ? `
                <button onclick="cancelOrder(${order.id})" 
                        class="px-6 py-3 rounded-full bg-white text-red-500 text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-red-50 transition-all border border-red-200">
                    Hủy đơn
                </button>
                ` : ''}
                <button onclick="viewDetail(${order.id})" 
                        class="px-6 py-3 rounded-full bg-[#f8bbd0] text-white text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-[#e5b9b6] transition-all shadow-lg">
                    Xem chi tiết
                </button>
                <button onclick="showElectronicInvoice(${order.id})" 
                        class="px-6 py-3 rounded-full bg-white text-[#f8bbd0] text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-[#fce4ec] transition-all border border-[#f8bbd0]/30">
                    <span class="material-symbols-outlined text-sm mr-1">receipt</span> Hóa đơn
                </button>
            </div>
        </div>`;
    }).join('');
    
    // Khởi tạo đồng hồ đếm ngược
    filtered.forEach(order => {
        const isExpired = order.expiredAt && new Date(order.expiredAt) < new Date();
        const showRetryButton = (order.paymentStatus === 'pending' || order.paymentStatus === 'failed') && 
            (order.paymentMethod === 'VNPAY' || order.paymentMethod === 'MOMO') &&
            order.status?.name !== 'Đã hủy' &&
            !isExpired;
        
        if (showRetryButton && order.expiredAt) {
            setTimeout(() => updateCountdown(order.id, order.expiredAt), 100);
        }
    });
}
// ========== THÊM HÀM NÀY - THANH TOÁN LẠI ==========
window.retryPayment = async (orderId) => {
    try {
        showNotification("Đang tạo lại link thanh toán...", "success");
        
        const response = await fetch(`${BASE_URL}/orders/${orderId}/payment-url`, {
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        const result = await response.json();
        
        console.log("DEBUG: retryPayment response:", result);
        
        if (result.status === 200 && result.data) {
            // Kiểm tra URL có hợp lệ không
            if (result.data.startsWith('http')) {
                window.location.href = result.data;
            } else {
                showNotification("Link thanh toán không hợp lệ!", "error");
            }
        } else {
            showNotification(result.message || "Không thể tạo lại link thanh toán!", "error");
        }
    } catch (error) {
        console.error("Lỗi retry payment:", error);
        showNotification("Lỗi kết nối đến server!", "error");
    }
};
// 3. Cấu hình trạng thái - Tông hồng
function getStatusConfig(status) {
    const map = {
        'Chờ xác nhận': { bg: '#fff5f8', color: '#f59e0b', border: '#fcd34d' },
        'Đã xác nhận': { bg: '#e8f0fe', color: '#3b82f6', border: '#93c5fd' },
        'Đang giao': { bg: '#f3e8ff', color: '#8b5cf6', border: '#c4b5fd' },
        'Đã giao hàng': { bg: '#e8f5e9', color: '#10b981', border: '#a7f3d0' },
        'Đã hủy': { bg: '#fee8e8', color: '#ef4444', border: '#fecaca' }
    };
    return map[status] || map['Chờ xác nhận'];
}

// 4. HÀM HỦY ĐƠN HÀNG (ĐÃ SỬA - THÊM MOMO)
// 4. HÀM HỦY ĐƠN HÀNG - ĐÃ SỬA CHO PHÉP HỦY ĐƠN ĐÃ THANH TOÁN Ở TRẠNG THÁI CHỜ XÁC NHẬN VÀ ĐÃ XÁC NHẬN
window.cancelOrder = async (orderId) => {
    const order = orders.find(o => o.id === orderId);
    
    if (order.status?.name !== 'Chờ xác nhận' && order.status?.name !== 'Đã xác nhận') {
        showNotification("Chỉ có thể hủy đơn ở trạng thái chờ xác nhận hoặc đã xác nhận!", "error");
        return;
    }
    
    showConfirmPopup(
        "Xác nhận hủy đơn",
        "Bạn có chắc muốn hủy đơn hàng này?",
        async () => {
            try {
                const btn = document.querySelector(`button[onclick="cancelOrder(${orderId})"]`);
                if (btn) {
                    btn.innerText = 'ĐANG XỬ LÝ...';
                    btn.disabled = true;
                }
                
                const response = await fetch(`${BASE_URL}/orders/cancel/${orderId}`, {
                    method: 'PUT',
                    headers: { 
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                const result = await response.json();
                
                if (result.status === 200) {
                    showNotification("Hủy đơn hàng thành công!", "success");
                    
                    const orderIndex = orders.findIndex(o => o.id === orderId);
                    if (orderIndex !== -1) {
                        orders[orderIndex].status = { name: 'Đã hủy' };
                    }
                    
                    renderOrders();
                } else {
                    showNotification(result.message || "Không thể hủy đơn!", "error");
                }
            } catch (e) {
                console.error("Lỗi hủy đơn:", e);
                showNotification("Lỗi kết nối!", "error");
            } finally {
                const btn = document.querySelector(`button[onclick="cancelOrder(${orderId})"]`);
                if (btn) {
                    btn.innerText = 'Hủy đơn';
                    btn.disabled = false;
                }
            }
        }
    );
};
// 5. XEM CHI TIẾT ĐƠN HÀNG (ĐÃ SỬA - THÊM MOMO)
window.viewDetail = (id) => {
    const modal = document.getElementById('orderDetailModal');
    const content = document.getElementById('orderDetailContent');
    const order = orders.find(o => o.id === id);
    
    if (!order) {
        showNotification("Không tìm thấy đơn hàng!", "error");
        return;
    }

    const items = order.orderDetails || [];
    const statusName = order.status?.name || 'Chờ xác nhận';
    const statusConfig = getStatusConfig(statusName);
    
    // ĐÃ SỬA: Xác định phương thức thanh toán
    const paymentMethod = order.paymentMethod === 'VNPAY' ? 'VNPAY' : 
                         (order.paymentMethod === 'MOMO' ? 'MOMO' : 'COD');

    // ĐÃ SỬA: Xử lý trạng thái thanh toán cho cả VNPAY và MOMO
    let paymentStatusText = 'CHỜ THANH TOÁN';
    let paymentBgColor = '#fff5f8';
    let paymentTextColor = '#f59e0b';

    if (paymentMethod === 'VNPAY' || paymentMethod === 'MOMO') {
        // Kiểm tra thanh toán thành công
        if (order.paymentStatus === 'success' || 
            order.paymentStatus === 'Đã thanh toán' ||
            order.vnpResponseCode === '00' ||
            order.momoResultCode === 0) {
            paymentStatusText = 'ĐÃ THANH TOÁN';
            paymentBgColor = '#e8f5e9';
            paymentTextColor = '#10b981';
        } 
        // Kiểm tra thanh toán thất bại
        else if (order.paymentStatus === 'failed' || 
                 (order.vnpResponseCode && order.vnpResponseCode !== '00') ||
                 (order.momoResultCode && order.momoResultCode !== 0)) {
            paymentStatusText = 'THẤT BẠI';
            paymentBgColor = '#fee8e8';
            paymentTextColor = '#ef4444';
        }
    }
    
    const orderDate = order.createdAt ? new Date(order.createdAt).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }) : '';

    let productsHtml = '';
    if (items.length > 0) {
        productsHtml = items.map(d => {
            const productName = d.productName || d.product?.name || 'Sản phẩm';
            const variantInfo = d.variantInfo || (d.variant ? d.variant.variantValue : 'Mặc định');
            const quantity = d.quantity || 1;
            const price = d.price || d.product?.price || 0;
            const total = d.total || (price * quantity);
            
            return `
                <div class="flex justify-between items-start py-3 border-b border-[#f8bbd0]/10 last:border-0">
                    <div class="flex-1 pr-3">
                        <p class="text-xs font-medium text-[#2D2124] leading-tight">${productName}</p>
                        <p class="text-[9px] text-text-soft/40 mt-0.5">${variantInfo} x ${quantity}</p>
                    </div>
                    <span class="text-xs font-medium text-[#f8bbd0] whitespace-nowrap">${total.toLocaleString()}₫</span>
                </div>
            `;
        }).join('');
    } else {
        productsHtml = '<p class="text-xs italic opacity-50 py-3 text-center">Đang cập nhật danh sách...</p>';
    }

    content.innerHTML = `
        <div class="p-6 animate-fadeIn relative bg-white rounded-[2rem] border border-[#f8bbd0]/20">
            <button onclick="closeModal()" 
                    class="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full bg-white shadow-md hover:bg-[#fce4ec] transition-all z-10 cursor-pointer border border-[#f8bbd0]/30"
                    style="border: none; outline: none;">
                <span class="material-symbols-outlined text-gray-500 hover:text-[#f8bbd0] text-xl">close</span>
            </button>
            
            <h3 class="font-display text-2xl text-[#2D2124] text-center mb-4 border-b border-[#f8bbd0]/20 pb-3">Chi tiết đơn hàng</h3>
            
            <div class="mb-4 pb-4 border-b border-[#f8bbd0]/20 bg-gradient-to-r from-[#fff5f8] to-transparent p-3 rounded-xl">
                <div class="flex justify-between items-center mb-2">
                    <span class="text-[9px] uppercase font-bold text-[#f8bbd0]">MÃ ĐƠN HÀNG</span>
                    <span class="text-xs font-medium text-[#2D2124]">${order.orderNumber || `ELORA${order.id}`}</span>
                </div>
                <div class="flex justify-between items-center mb-2">
                    <span class="text-[9px] uppercase font-bold text-[#f8bbd0]">NGÀY ĐẶT</span>
                    <span class="text-xs">${orderDate}</span>
                </div>
                <div class="flex justify-between items-center mb-2">
                    <span class="text-[9px] uppercase font-bold text-[#f8bbd0]">TRẠNG THÁI ĐƠN</span>
                    <span class="px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest border" 
                          style="background: ${statusConfig.bg}; color: ${statusConfig.color}; border-color: ${statusConfig.border}">
                        ${statusName}
                    </span>
                </div>
                <div class="flex justify-between items-center">
                    <span class="text-[9px] uppercase font-bold text-[#f8bbd0]">THANH TOÁN</span>
                    <div class="flex items-center gap-2">
                        <span class="text-[10px] font-medium">${paymentMethod}</span>
                        <span class="px-2 py-0.5 rounded-full text-[7px] font-bold uppercase tracking-widest border" 
                              style="background: ${paymentBgColor}; color: ${paymentTextColor}; border-color: ${paymentBgColor}">
                            ${paymentStatusText}
                        </span>
                    </div>
                </div>
            </div>
            
            <div class="mb-4">
                <p class="text-[9px] uppercase tracking-widest font-bold text-[#f8bbd0] mb-2">SẢN PHẨM ĐÃ MUA:</p>
                <div class="max-h-[250px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-[#f8bbd0] scrollbar-track-[#fce4ec]">
                    ${productsHtml}
                </div>
            </div>

            <div class="bg-gradient-to-br from-[#fff5f8] to-white rounded-xl p-4 space-y-2 border border-[#f8bbd0]/20">
                <div class="flex justify-between text-xs">
                    <span class="text-text-soft/60">Tạm tính</span>
                    <span class="font-medium">${(order.subtotal || 0).toLocaleString()}₫</span>
                </div>
                <div class="flex justify-between text-xs">
                    <span class="text-text-soft/60">Phí vận chuyển</span>
                    <span class="font-medium">${(order.shippingFee || 30000).toLocaleString()}₫</span>
                </div>
                ${order.discountAmount ? `
                <div class="flex justify-between text-xs text-[#f8bbd0]">
                    <span>Giảm giá</span>
                    <span>-${order.discountAmount.toLocaleString()}₫</span>
                </div>
                ` : ''}
                <div class="flex justify-between text-base font-display border-t border-[#f8bbd0]/20 pt-3 mt-1">
                    <span class="text-[#2D2124] font-bold">Tổng thanh toán</span>
                    <span class="text-[#f8bbd0] text-lg font-bold">${(order.totalAmount || 0).toLocaleString()}₫</span>
                </div>
            </div>
            
            <div class="text-center mt-4">
                <button onclick="closeModal()" 
                        class="px-6 py-2 bg-[#fce4ec] hover:bg-[#f8bbd0] hover:text-white rounded-full text-[9px] font-bold uppercase tracking-[0.2em] text-[#2D2124] transition-all">
                    Đóng cửa sổ
                </button>
            </div>
        </div>
    `;
    
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
};

// 6. HIỂN THỊ HÓA ĐƠN ĐIỆN TỬ (ĐÃ SỬA - THÊM MOMO)
window.showElectronicInvoice = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) {
        showNotification("Không tìm thấy đơn hàng!", "error");
        return;
    }

    const content = document.getElementById('invoiceContent');
    if (!content) { 
        showNotification('Lỗi hiển thị hóa đơn!', 'error'); 
        return; 
    }

    // ĐÃ SỬA: Thêm MOMO vào paymentLabel
    const paymentLabel = { 
        'COD': 'COD - Thanh toán khi nhận hàng', 
        'VNPAY': 'VNPAY - Chuyển khoản trực tuyến',
        'MOMO': 'Ví MoMo - Chuyển khoản trực tuyến'
    };
    
    const shippingLabel = { 
        'standard': 'Giao hàng tiêu chuẩn', 
        'express': 'Giao hàng nhanh', 
        'pickup': 'Nhận tại cửa hàng' 
    };

    // Format dữ liệu từ order
    const orderData = {
        orderNumber: order.orderNumber || `ELORA${order.id}`,
        date: order.createdAt || new Date().toISOString(),
        customer: {
            fullName: order.user?.fullName || order.customerName || 'Khách hàng',
            phone: order.user?.phone || order.phone || '',
            email: order.user?.email || order.email || '',
            address: order.address?.detailedAddress || order.shippingAddress || ''
        },
        paymentMethod: order.paymentMethod || 'COD',
        shippingMethod: order.shippingMethod || 'standard',
        items: order.orderDetails || [],
        subtotal: order.subtotal || 0,
        shippingFee: order.shippingFee || 30000,
        discount: order.discountAmount || 0,
        total: order.totalAmount || 0
    };

    content.innerHTML = `
        <div id="electronicInvoice" style="position:relative;padding:2.5rem;font-family:'Montserrat',sans-serif;background:#fff;">
            <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-15deg);opacity:.04;font-size:100px;font-family:'Great Vibes',cursive;color:#f8bbd0;white-space:nowrap;pointer-events:none;">ELORA</div>

            <div style="text-align:center;border-bottom:2px solid #fce4ec;padding-bottom:1.5rem;margin-bottom:1.5rem;">
                <div style="display:flex;align-items:center;justify-content:center;gap:.5rem;margin-bottom:.5rem;">
                    <span class="material-symbols-outlined" style="color:#f8bbd0;font-size:2rem;">local_florist</span>
                    <span style="font-family:'Cormorant Garamond',serif;font-size:2rem;letter-spacing:.15em;">ELORA</span>
                </div>
                <p style="font-size:.75rem;color:#aaa;letter-spacing:.1em;text-transform:uppercase;">Đơn vị phân phối mỹ phẩm chính hãng</p>
                <h2 style="font-size:1.1rem;color:#f8bbd0;margin-top:.75rem;letter-spacing:.1em;">HÓA ĐƠN ĐIỆN TỬ</h2>
                <p style="font-size:.875rem;color:#5d4037;margin-top:.25rem;">Mã đơn: <strong>${orderData.orderNumber}</strong></p>
                <p style="font-size:.75rem;color:#aaa;">${formatDate(orderData.date)}</p>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;background:#fdf2f8;border-radius:.75rem;padding:1rem;margin-bottom:1.5rem;font-size:.875rem;">
                <div>
                    <p style="color:#f8bbd0;font-size:.7rem;text-transform:uppercase;letter-spacing:.1em;margin-bottom:.5rem;">Người nhận</p>
                    <p><strong>${orderData.customer.fullName}</strong></p>
                    <p style="color:#666;">${orderData.customer.phone}</p>
                    ${orderData.customer.email ? `<p style="color:#666;">${orderData.customer.email}</p>` : ''}
                    <p style="color:#666;">${orderData.customer.address}</p>
                </div>
                <div>
                    <p style="color:#f8bbd0;font-size:.7rem;text-transform:uppercase;letter-spacing:.1em;margin-bottom:.5rem;">Thanh toán & Vận chuyển</p>
                    <p style="font-size:.8rem;">${paymentLabel[orderData.paymentMethod] || orderData.paymentMethod}</p>
                    <p style="font-size:.8rem;color:#666;margin-top:.25rem;">${shippingLabel[orderData.shippingMethod] || orderData.shippingMethod}</p>
                </div>
            </div>

            <table style="width:100%;border-collapse:collapse;font-size:.875rem;margin-bottom:1.5rem;">
                <thead>
                    <tr style="border-bottom:2px solid #fce4ec;">
                        <th style="text-align:left;padding:.75rem 0;color:#f8bbd0;font-size:.7rem;text-transform:uppercase;letter-spacing:.1em;font-weight:500;">Sản phẩm</th>
                        <th style="text-align:center;padding:.75rem 0;color:#f8bbd0;font-size:.7rem;text-transform:uppercase;font-weight:500;">SL</th>
                        <th style="text-align:right;padding:.75rem 0;color:#f8bbd0;font-size:.7rem;text-transform:uppercase;font-weight:500;">Đơn giá</th>
                        <th style="text-align:right;padding:.75rem 0;color:#f8bbd0;font-size:.7rem;text-transform:uppercase;font-weight:500;">Thành tiền</th>
                    </tr>
                </thead>
                <tbody>
                    ${orderData.items.map(item => `
                        <tr style="border-bottom:1px solid #fce4ec;">
                            <td style="padding:.75rem 0;"><strong>${item.productName || item.name}</strong><br><small style="color:#aaa;">${item.variantInfo || item.volume || 'Mặc định'}</small></td>
                            <td style="text-align:center;padding:.75rem 0;">${item.quantity}</td>
                            <td style="text-align:right;padding:.75rem 0;">${formatCurrency(item.price)}</td>
                            <td style="text-align:right;padding:.75rem 0;font-weight:600;">${formatCurrency(item.price * item.quantity)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            <div style="display:flex;justify-content:flex-end;margin-bottom:1.5rem;">
                <div style="width:16rem;font-size:.875rem;">
                    <div style="display:flex;justify-content:space-between;padding:.375rem 0;color:#666;">
                        <span>Tạm tính</span><span>${formatCurrency(orderData.subtotal)}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:.375rem 0;color:#666;">
                        <span>Phí vận chuyển</span><span>${orderData.shippingFee === 0 ? 'Miễn phí' : formatCurrency(orderData.shippingFee)}</span>
                    </div>
                    ${orderData.discount > 0 ? `
                    <div style="display:flex;justify-content:space-between;padding:.375rem 0;color:#f8bbd0;">
                        <span>Giảm giá</span><span>-${formatCurrency(orderData.discount)}</span>
                    </div>` : ''}
                    <div style="display:flex;justify-content:space-between;padding:.75rem 0;border-top:2px solid #fce4ec;font-family:'Cormorant Garamond',serif;font-size:1.1rem;">
                        <span>Tổng cộng</span>
                        <span style="color:#f8bbd0;font-weight:700;">${formatCurrency(orderData.total)}</span>
                    </div>
                </div>
            </div>

            <div style="text-align:center;border-top:1px solid #fce4ec;padding-top:1.5rem;">
                <p style="font-family:'Great Vibes',cursive;font-size:1.5rem;color:#f8bbd0;">Cảm ơn quý khách!</p>
                <p style="font-size:.8rem;color:#999;margin-top:.5rem;line-height:1.6;">
                    <strong>${orderData.customer.fullName}</strong> thân mến, cảm ơn bạn đã tin yêu ELORA. Chúc bạn luôn tỏa sáng! ✿
                </p>
                <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:1rem;margin-top:1rem;font-size:.75rem;color:#bbb;">
                    <span>🌐 www.elora.vn</span>
                    <span>✉ hello@elora.vn</span>
                    <span>📍 123 Văn Quán, Hà Đông, Hà Nội</span>
                </div>
            </div>
        </div>

        <!-- Nút chức năng -->
        <div style="display:flex;gap:.75rem;padding:1rem 2rem 1.5rem;justify-content:center;">
            <button onclick="downloadInvoicePDF()"
                style="background:#f5f5f5;color:#555;border:none;border-radius:2rem;padding:.75rem 1.5rem;cursor:pointer;display:flex;align-items:center;gap:.5rem;font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;font-family:inherit;">
                <span class="material-symbols-outlined" style="font-size:1rem;">download</span> Tải PDF
            </button>
            <button onclick="printInvoice()"
                style="background:#f5f5f5;color:#555;border:none;border-radius:2rem;padding:.75rem 1.5rem;cursor:pointer;display:flex;align-items:center;gap:.5rem;font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;font-family:inherit;">
                <span class="material-symbols-outlined" style="font-size:1rem;">print</span> In
            </button>
            <button onclick="closeInvoiceModal()"
                style="background:#f8bbd0;color:#fff;border:none;border-radius:2rem;padding:.75rem 1.5rem;cursor:pointer;display:flex;align-items:center;gap:.5rem;font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;font-family:inherit;">
                <span class="material-symbols-outlined" style="font-size:1rem;">close</span> Đóng
            </button>
        </div>
    `;

    showModal('invoiceModal');
};

// Hàm hiển thị modal
function showModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    }
}

// Đóng modal hóa đơn
window.closeInvoiceModal = () => {
    const modal = document.getElementById('invoiceModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
};

// Tải PDF
window.downloadInvoicePDF = async () => {
    const element = document.getElementById('electronicInvoice');
    if (!element) return;

    if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
        showNotification('Thư viện PDF chưa tải xong!', 'error');
        return;
    }

    showNotification('Đang tạo PDF...', 'success');
    try {
        const canvas = await html2canvas(element, { 
            scale: 2, 
            backgroundColor: '#ffffff', 
            useCORS: true, 
            logging: false 
        });
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ 
            orientation: 'portrait', 
            unit: 'px', 
            format: [canvas.width * 0.75, canvas.height * 0.75] 
        });
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, canvas.width * 0.75, canvas.height * 0.75);
        pdf.save(`ELORA_HoaDon_${Date.now()}.pdf`);
        showNotification('Tải PDF thành công!', 'success');
    } catch (err) {
        console.error(err);
        showNotification('Có lỗi khi tạo PDF!', 'error');
    }
};

// In hóa đơn
window.printInvoice = () => {
    const element = document.getElementById('electronicInvoice');
    if (!element) return;
    
    const win = window.open('', '_blank');
    win.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>ELORA - Hóa đơn</title>
            <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600;700&family=Montserrat:wght@300;400;500;600&family=Great+Vibes&display=swap" rel="stylesheet">
            <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined" rel="stylesheet">
            <style>
                body { margin: 20px; background: #fff; font-family: 'Montserrat', sans-serif; }
            </style>
        </head>
        <body>${element.outerHTML}</body>
        </html>
    `);
    win.document.close();
    setTimeout(() => { win.print(); }, 500);
};

// Đóng modal
window.closeModal = () => {
    const modal = document.getElementById('orderDetailModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
};

// Xử lý Filter Tabs - Tông hồng
function setupFilterEvents() {
    const tabs = document.querySelectorAll('.filter-tab');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            tabs.forEach(t => {
                t.classList.remove('active');
                t.style.backgroundColor = '';
                t.style.color = '#5d4037';
                t.style.borderColor = 'rgba(248, 187, 208, 0.3)';
            });
            
            this.classList.add('active');
            this.style.backgroundColor = '#f8bbd0';
            this.style.color = 'white';
            this.style.borderColor = '#f8bbd0';
            
            currentFilter = this.dataset.filter;
            renderOrders();
        });
    });
    
    if (tabs.length > 0) {
        tabs[0].classList.add('active');
        tabs[0].style.backgroundColor = '#f8bbd0';
        tabs[0].style.color = 'white';
        tabs[0].style.borderColor = '#f8bbd0';
    }
}

// Đóng modal khi click ra ngoài
document.addEventListener('click', (e) => {
    const modals = ['orderDetailModal', 'invoiceModal'];
    modals.forEach(id => {
        const modal = document.getElementById(id);
        if (modal && !modal.classList.contains('hidden') && e.target === modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    });
});

// Thêm CSS cho scrollbar
const style = document.createElement('style');
style.textContent = `
    .scrollbar-thin::-webkit-scrollbar {
        width: 4px;
    }
    .scrollbar-thin::-webkit-scrollbar-track {
        background: #fce4ec;
        border-radius: 10px;
    }
    .scrollbar-thin::-webkit-scrollbar-thumb {
        background: #f8bbd0;
        border-radius: 10px;
    }
    .scrollbar-thin::-webkit-scrollbar-thumb:hover {
        background: #e5b9b6;
    }
`;
document.head.appendChild(style);