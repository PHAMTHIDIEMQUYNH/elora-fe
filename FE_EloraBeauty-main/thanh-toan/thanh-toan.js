const BASE_URL = 'http://localhost:8081/api';
const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('elora_user') || '{}');

let checkoutItems = [];
let appliedCoupon = null;
let currentSubtotal = 0;
let selectedAddressId = null;
let userAddresses = [];

// Hàm hiển thị popup thông báo (tông hồng)
function showNotification(message, type = 'success') {
    const oldPopup = document.querySelector('.notification-popup');
    if (oldPopup) oldPopup.remove();
    
    const popup = document.createElement('div');
    popup.className = 'notification-popup animate-slideInRight';
    
    const colors = {
        success: { bg: '#f8bbd0', icon: 'check_circle', border: 'border-[#f8bbd0]' },
        error: { bg: '#ef4444', icon: 'error', border: 'border-red-500' },
        warning: { bg: '#f59e0b', icon: 'warning', border: 'border-yellow-500' }
    };
    
    const color = colors[type] || colors.success;
    
    popup.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl border-l-4 ${color.border} p-4 min-w-[320px] flex items-start gap-3">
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

document.addEventListener('DOMContentLoaded', () => {
    if (!token || !user || !user.id) {
        showNotification("Vui lòng đăng nhập để thanh toán!", "error");
        setTimeout(() => {
            window.location.href = '../auth/dang-nhap.html';
        }, 1500);
        return;
    }
    
    if (user.name) {
        document.getElementById('userNameDisplay').innerText = user.name;
    }
    
    setupVoucherDropdown();
    fetchUserAddresses();
    initCheckout();
});

// Xử lý toggle dropdown voucher
function setupVoucherDropdown() {
    const toggleBtn = document.getElementById('toggleVoucherBtn');
    const dropdown = document.getElementById('voucherDropdown');
    const arrow = document.getElementById('voucherArrow');
    
    if (toggleBtn && dropdown && arrow) {
        toggleBtn.addEventListener('click', () => {
            dropdown.classList.toggle('hidden');
            arrow.style.transform = dropdown.classList.contains('hidden') ? 'rotate(0deg)' : 'rotate(180deg)';
        });
    }
}

// Hàm mở/đóng modal địa chỉ
window.toggleAddressModal = (show) => {
    const modal = document.getElementById('addressModal');
    if (modal) {
        if (show) {
            modal.classList.remove('hidden');
            renderAddressList();
        } else {
            modal.classList.add('hidden');
        }
    }
};

window.openAddressModal = () => {
    toggleAddressModal(true);
};

// 1. LẤY DANH SÁCH ĐỊA CHỈ TỪ BACKEND
async function fetchUserAddresses() {
    try {
        const res = await fetch(`${BASE_URL}/users/addresses/${user.id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        userAddresses = result.data || [];

        const defaultAddr = userAddresses.find(a => a.isDefault) || userAddresses[0];
        if (defaultAddr) {
            updateSelectedAddress(defaultAddr);
        } else {
            document.getElementById('shippingSummary').innerHTML = `
                <span class="font-medium">${user.name || 'customer01'}</span> · Chưa có địa chỉ
            `;
        }
    } catch (e) { 
        console.error("Lỗi lấy địa chỉ:", e);
        showNotification("Không thể tải địa chỉ!", "error");
    }
}

// 2. VẼ DANH SÁCH ĐỊA CHỈ TRONG MODAL (tông hồng)
function renderAddressList() {
    const container = document.getElementById('addressListContainer');
    if (!container) return;
    
    if (userAddresses.length === 0) {
        container.innerHTML = `<p class="text-xs italic opacity-40 text-center py-4">Bạn chưa có địa chỉ nào lưu sẵn.</p>`;
    } else {
        container.innerHTML = userAddresses.map(addr => `
            <div class="p-4 rounded-2xl border ${selectedAddressId == addr.id ? 'border-accent bg-pink-50/30' : 'border-primary/10'} cursor-pointer hover:border-accent transition-all" 
                 onclick="selectExistingAddress(${addr.id})">
                <div class="flex justify-between items-center">
                    <span class="text-xs font-bold text-[#2D2124]">${addr.recipientName || addr.user?.fullName || 'Khách hàng'}</span>
                    <span class="text-[10px] opacity-40">${addr.recipientPhone || ''}</span>
                </div>
                <p class="text-[11px] text-text-soft/60 mt-1">
                    ${addr.detailedAddress || ''}, 
                    ${addr.ward || ''}, 
                    ${addr.district || ''}, 
                    ${addr.province || ''}
                </p>
                ${addr.isDefault ? '<span class="text-[8px] bg-accent/10 text-accent px-2 py-0.5 rounded-full mt-1 inline-block">Mặc định</span>' : ''}
                ${selectedAddressId == addr.id ? '<p class="text-accent text-[9px] mt-2">✓ Đang chọn</p>' : ''}
            </div>
        `).join('');
    }
}

// 3. CHỌN ĐỊA CHỈ CÓ SẴN
window.selectExistingAddress = (id) => {
    const addr = userAddresses.find(a => a.id === id);
    if (addr) {
        updateSelectedAddress(addr);
        toggleAddressModal(false);
    }
};

// 4. CẬP NHẬT GIAO DIỆN CHÍNH
function updateSelectedAddress(addr) {
    selectedAddressId = addr.id;
    document.getElementById('shippingSummary').innerHTML = `
        <span class="font-medium">${addr.recipientName || user.name}</span> · 
        ${addr.recipientPhone || ''} · 
        ${addr.detailedAddress || ''}, ${addr.ward || ''}
        ${addr.isDefault ? '<span class="ml-2 text-[8px] bg-accent/10 text-accent px-2 py-0.5 rounded-full">Mặc định</span>' : ''}
    `;
}

// 5. THÊM ĐỊA CHỈ MỚI
window.addNewAddress = async () => {
    const name = document.getElementById('newAddressName').value.trim();
    const phone = document.getElementById('newAddressPhone').value.trim();
    const detail = document.getElementById('newAddressDetail').value.trim();

    if (!name || !phone || !detail) {
        showNotification("Vui lòng điền đủ thông tin!", "warning");
        return;
    }

    const body = {
        user: { id: user.id },
        recipientName: name,
        recipientPhone: phone,
        province: "Hà Nội",
        district: "Thanh Xuân",
        ward: "Thanh Xuân Bắc",
        detailedAddress: detail,
        isDefault: false
    };

    try {
        const res = await fetch(`${BASE_URL}/users/addresses/add`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(body)
        });
        
        if (res.ok) {
            showNotification("Đã thêm địa chỉ mới!", "success");
            await fetchUserAddresses();
            
            document.getElementById('newAddressName').value = '';
            document.getElementById('newAddressPhone').value = '';
            document.getElementById('newAddressDetail').value = '';
            
            renderAddressList();
        } else {
            showNotification("Thêm địa chỉ thất bại!", "error");
        }
    } catch (e) { 
        console.error(e);
        showNotification("Lỗi kết nối!", "error");
    }
};

// Khởi tạo checkout
async function initCheckout() {
    try {
        const selectedIds = JSON.parse(sessionStorage.getItem('selectedCartIds')) || [];
        
        if (selectedIds.length === 0) {
            showNotification("Bạn chưa chọn sản phẩm nào để thanh toán!", "warning");
            setTimeout(() => {
                window.location.href = '../gio-hang/gio-hang.html';
            }, 1500);
            return;
        }
        
        const res = await fetch(`${BASE_URL}/cart/my-cart/${user.id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        
        checkoutItems = result.data.filter(item => selectedIds.includes(item.id.toString()));
        
        if (checkoutItems.length === 0) {
            showNotification("Không tìm thấy sản phẩm đã chọn trong giỏ hàng!", "error");
            setTimeout(() => {
                window.location.href = '../gio-hang/gio-hang.html';
            }, 1500);
            return;
        }

        renderSummary();
        fetchAvailableCoupons();
    } catch (e) { 
        console.error(e);
        showNotification("Lỗi kết nối đến server!", "error");
    }
}

// Lấy danh sách voucher
async function fetchAvailableCoupons() {
    const listContainer = document.getElementById('availableCouponsList');
    const voucherCount = document.getElementById('voucherCount');
    
    if (!listContainer) return;
    
    try {
        const res = await fetch(`${BASE_URL}/coupons/available?totalAmount=${currentSubtotal}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        const coupons = result.data;

        if (!coupons || coupons.length === 0) {
            listContainer.innerHTML = `<p class="text-[11px] text-gray-400 italic py-2 text-center">Không có voucher khả dụng</p>`;
            if (voucherCount) voucherCount.innerText = '0 mã';
            return;
        }

        if (voucherCount) voucherCount.innerText = `${coupons.length} mã`;

        listContainer.innerHTML = coupons.map(c => {
            const isDisabled = currentSubtotal < (c.minOrderValue || 0);
            
            let discountText = '';
            if (c.type === 'PERCENT') {
                discountText = `Giảm ${c.value}%`;
                if (c.maxDiscountValue) {
                    discountText += ` (tối đa ${c.maxDiscountValue.toLocaleString()}₫)`;
                }
            } else {
                discountText = `Giảm ${c.value.toLocaleString()}₫`;
            }
            
            let conditionText = '';
            if (c.minOrderValue > 0) {
                conditionText = `Đơn tối thiểu ${c.minOrderValue.toLocaleString()}₫`;
            }

            return `
                <div class="coupon-item p-3 rounded-xl ${isDisabled ? 'opacity-40' : 'cursor-pointer'} ${appliedCoupon?.code === c.code ? 'selected' : ''}" 
                     onclick="${!isDisabled ? `selectCoupon('${c.code}')` : ''}">
                    <div class="flex justify-between items-center mb-1">
                        <span class="text-xs font-bold text-accent">${c.code}</span>
                        <span class="text-[10px] font-medium">${discountText}</span>
                    </div>
                    <p class="text-[9px] text-gray-400">${c.name || ''}</p>
                    ${conditionText ? `<p class="text-[8px] text-red-300 mt-1">${conditionText}</p>` : ''}
                    ${appliedCoupon?.code === c.code ? '<p class="text-[8px] text-accent mt-1">✓ Đã áp dụng</p>' : ''}
                </div>
            `;
        }).join('');
        
    } catch (e) {
        console.error(e);
        listContainer.innerHTML = `<p class="text-[11px] text-red-400 italic py-2 text-center">Lỗi tải voucher</p>`;
    }
}

// Chọn voucher từ danh sách
window.selectCoupon = async function(code) {
    document.getElementById('couponInput').value = code;
    await applyCouponManual();
};

// Áp dụng mã nhập tay
window.applyCouponManual = async function() {
    const code = document.getElementById('couponInput').value.trim();
    if (!code) {
        showNotification("Vui lòng nhập mã voucher!", "warning");
        return;
    }

    try {
        const res = await fetch(`${BASE_URL}/coupons/validate?code=${code}&totalAmount=${currentSubtotal}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();

        if (result.status === 200) {
            appliedCoupon = result.data;
            showNotification(`Đã áp dụng mã ${code}`, 'success');
            renderSummary();
            fetchAvailableCoupons();
        } else {
            showNotification(result.message || "Mã không hợp lệ!", 'error');
            appliedCoupon = null;
            renderSummary();
        }
    } catch (e) { 
        console.error(e);
        showNotification("Lỗi kết nối!", "error");
    }
};

// Render danh sách sản phẩm và tính tổng
function renderSummary() {
    const container = document.getElementById('checkoutProductList');
    currentSubtotal = 0;

    if (!container) return;

    container.innerHTML = checkoutItems.map(item => {
        const price = item.variant ? item.variant.price : item.product.price;
        currentSubtotal += price * item.quantity;
        
        let imgUrl = '../Ảnh sp/Ảnh sp/default.png';
        if (item.product.productImages && item.product.productImages.length > 0) {
            imgUrl = item.product.productImages[0].imageUrl;
        } else {
            if (item.product.id <= 50) {
                imgUrl = `../Ảnh sp/Ảnh sp/${item.product.id}-1.png`;
            } else {
                imgUrl = `../Ảnh sp/Ảnh sp/${item.product.id}.png`;
            }
        }

        return `
            <div class="flex items-center gap-3">
                <div class="w-12 h-16 rounded-lg overflow-hidden flex-shrink-0 border border-primary/10">
                    <img src="${imgUrl}" class="w-full h-full object-cover" onerror="this.src='../Ảnh sp/Ảnh sp/default.png'">
                </div>
                <div class="flex-1 min-w-0">
                    <h4 class="text-xs font-medium truncate">${item.product.name}</h4>
                    <p class="text-[9px] text-text-soft/40">SL: ${item.quantity}</p>
                </div>
                <div class="text-xs font-bold text-accent whitespace-nowrap">${(price * item.quantity).toLocaleString()}₫</div>
            </div>
        `;
    }).join('');

    let discount = 0;
    if (appliedCoupon) {
        discount = appliedCoupon.type === 'PERCENT' 
            ? (currentSubtotal * appliedCoupon.value / 100) 
            : appliedCoupon.value;
            
        if (appliedCoupon.maxDiscountValue && discount > appliedCoupon.maxDiscountValue) {
            discount = appliedCoupon.maxDiscountValue;
        }
        discount = Math.min(discount, currentSubtotal);
    }

    const total = currentSubtotal - discount + 30000;

    document.getElementById('subtotal').innerText = currentSubtotal.toLocaleString() + "₫";
    document.getElementById('totalAmount').innerText = total.toLocaleString() + "₫";
    
    if (discount > 0) {
        document.getElementById('discount').innerText = "-" + discount.toLocaleString() + "₫";
        document.getElementById('discountRow').classList.remove('hidden');
    } else {
        document.getElementById('discountRow').classList.add('hidden');
    }
}

// Xác nhận đặt hàng
document.getElementById('btnPlaceOrder').onclick = async () => {
    const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked');
    if (!selectedMethod) {
        showNotification("Vui lòng chọn phương thức thanh toán!", "error");
        return;
    }
    
    if (!selectedAddressId) {
        showNotification("Vui lòng chọn địa chỉ giao hàng!", "error");
        return;
    }
    
    const method = selectedMethod.value;
    
    const body = {
        userId: user.id,
        addressId: selectedAddressId,
        paymentMethod: method,
        couponCode: appliedCoupon ? appliedCoupon.code : null,
        notes: "Khách đặt từ Web"
    };

    try {
        const btn = document.getElementById('btnPlaceOrder');
        const originalText = btn.innerText;
        btn.innerText = "ĐANG XỬ LÝ...";
        btn.disabled = true;
        
        const response = await fetch(`${BASE_URL}/orders/checkout`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(body)
        });
        const result = await response.json();

        if (result.status === 200) {
            if (method === 'VNPAY' || method === 'MOMO') {
                const paymentMethodName = method === 'VNPAY' ? 'VNPAY' : 'MoMo';
                showNotification(`Đang chuyển đến cổng thanh toán ${paymentMethodName}...`, "success");
                
                setTimeout(() => {
                    window.location.href = result.data.paymentUrl;
                }, 1000);
            } else {
                showNotification("Đặt hàng thành công! Cảm ơn bạn đã mua sắm tại ELORA.", "success");
                sessionStorage.removeItem('selectedCartIds');
                setTimeout(() => {
                    window.location.href = '../trang-chu/trang-chu.html';
                }, 1500);
            }
        } else {
            showNotification(result.message || "Đặt hàng thất bại!", "error");
            btn.innerText = originalText;
            btn.disabled = false;
        }
    } catch (e) { 
        console.error(e);
        showNotification("Lỗi kết nối!", "error");
        const btn = document.getElementById('btnPlaceOrder');
        btn.innerText = "Xác nhận đặt hàng";
        btn.disabled = false;
    }
};