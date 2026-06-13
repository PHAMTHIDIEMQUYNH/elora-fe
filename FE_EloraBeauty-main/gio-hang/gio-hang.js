const BASE_URL = 'http://localhost:8081/api';
const userId = localStorage.getItem('userId');
const token = localStorage.getItem('token');

let cartData = []; // Lưu trữ dữ liệu giỏ hàng cục bộ
let selectedIds = new Set(); // Lưu danh sách ID các món được chọn

document.addEventListener('DOMContentLoaded', () => {
    if (!token || !userId) {
        window.location.href = '../auth/dang-nhap.html';
        return;
    }
    fetchCartData();
});

// 1. Lấy dữ liệu giỏ hàng
async function fetchCartData() {
    try {
        const res = await fetch(`${BASE_URL}/cart/my-cart/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        cartData = result.data || [];
        
        // Mặc định chọn tất cả khi mới load
        cartData.forEach(item => selectedIds.add(item.id.toString()));
        
        renderCartItems(cartData);
        updateTotals();
    } catch (e) { 
        console.error("Lỗi kết nối:", e);
        document.getElementById('loadingState').classList.add('hidden');
        document.getElementById('emptyCartState').classList.remove('hidden');
    }
}

// 2. Vẽ sản phẩm - Có ô nhập số lượng bằng tay
function renderCartItems(items) {
    const container = document.getElementById('cartItemsContainer');
    const loading = document.getElementById('loadingState');
    const cartWithItems = document.getElementById('cartWithItems');
    const emptyState = document.getElementById('emptyCartState');

    loading.classList.add('hidden');
    
    if (!items || items.length === 0) {
        emptyState.classList.remove('hidden');
        cartWithItems.classList.add('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    cartWithItems.classList.remove('hidden');

    container.innerHTML = items.map(item => {
        const prod = item.product;
        const variant = item.variant;
        const price = variant ? variant.price : prod.price;
        const info = variant ? `${variant.variantValue}` : 'Mặc định';
        const quantity = item.quantity; // Lấy số lượng từ item hiện tại

        // XỬ LÝ ẢNH
        let imgUrl = '../Ảnh sp/Ảnh sp/default.png';
        if (prod.productImages && prod.productImages.length > 0) {
            imgUrl = prod.productImages[0].imageUrl;
        } else {
            if (prod.id <= 50) {
                imgUrl = `../Ảnh sp/Ảnh sp/${prod.id}-1.png`;
            } else {
                imgUrl = `../Ảnh sp/Ảnh sp/${prod.id}.png`;
            }
        }

        return `
            <div class="flex items-center gap-4 py-8 animate-fadeIn border-b border-primary/5">
                <input type="checkbox" 
                       class="item-checkbox w-4 h-4 text-accent rounded border-gray-300" 
                       value="${item.id}" 
                       ${selectedIds.has(item.id.toString()) ? 'checked' : ''}
                       onchange="toggleItem(this)">
                
                <div class="w-24 h-32 rounded-2xl overflow-hidden bg-gray-50 shadow-sm flex-shrink-0">
                    <img src="${imgUrl}" class="w-full h-full object-cover" onerror="this.src='../Ảnh sp/Ảnh sp/default.png'">
                </div>

                <div class="flex-1">
                    <div class="flex justify-between">
                        <div>
                            <h4 class="font-display text-xl">${prod.name}</h4>
                            <p class="text-[10px] uppercase tracking-widest text-text-soft/40 font-bold mt-1">Phân loại: ${info}</p>
                        </div>
                        <button onclick="deleteCartItem(${item.id})" class="text-text-soft/20 hover:text-accent">
                            <span class="material-symbols-outlined text-sm">close</span>
                        </button>
                    </div>
                    
                    <div class="flex justify-between items-center mt-6">
                        <div class="flex items-center border border-primary/10 rounded-full bg-white px-2">
                            <button onclick="updateQty(${item.id}, ${quantity - 1})" class="w-8 h-8 text-xs hover:text-accent">−</button>
                            
                            <input type="number" 
                                   id="qty-${item.id}"
                                   value="${quantity}" 
                                   min="1"
                                   onchange="updateQtyInput(${item.id}, this.value)"
                                   onkeypress="return (event.charCode >= 48 && event.charCode <= 57)"
                                   class="w-16 text-center text-xs font-bold border-none focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none">
                            
                            <button onclick="updateQty(${item.id}, ${quantity + 1})" class="w-8 h-8 text-xs hover:text-accent">+</button>
                        </div>
                        <p class="font-display text-lg text-accent" id="price-${item.id}">${(price * quantity).toLocaleString()}₫</p>
                    </div>
                </div>
            </div>`;
    }).join('');
    
    updateSelectAllCheckbox();
}

// HÀM MỚI: Xử lý khi nhập số lượng bằng tay
// HÀM XỬ LÝ KHI NHẬP SỐ LƯỢNG BẰNG TAY
window.updateQtyInput = async function(cartId, newQty) {
    // Chuyển sang số nguyên
    newQty = parseInt(newQty);
    
    // Kiểm tra hợp lệ
    if (isNaN(newQty) || newQty < 1) {
        const item = cartData.find(i => i.id === cartId);
        if (item) {
            document.getElementById(`qty-${cartId}`).value = item.quantity;
            showCustomNotification("Số lượng phải lớn hơn 0!", "warning");
        }
        return;
    }
    
    // Kiểm tra số lượng tồn kho
    const item = cartData.find(i => i.id === cartId);
    const maxStock = item.variant?.stock || item.product?.stock || 100;
    
    if (newQty > maxStock) {
        document.getElementById(`qty-${cartId}`).value = item.quantity;
        showCustomNotification(`Rất tiếc, kho chỉ còn ${maxStock} sản phẩm.`, "warning");
        return;
    }
    
    // Gọi API cập nhật
    await updateQty(cartId, newQty);
};

// 3. Cập nhật số lượng (giữ nguyên)
// 3. Cập nhật số lượng
window.updateQty = async function(cartId, newQty) {
    if (newQty < 1) {
        await deleteCartItem(cartId);
        return;
    }
    
    const item = cartData.find(i => i.id === cartId);
    const maxStock = item.variant?.stock || item.product?.stock || 100;
    
    if (newQty > maxStock) {
        showCustomNotification(`Rất tiếc, kho chỉ còn ${maxStock} sản phẩm.`, "warning");
        document.getElementById(`qty-${cartId}`).value = item.quantity;
        return;
    }
    
    try {
        const res = await fetch(`${BASE_URL}/cart/update-quantity/${cartId}?quantity=${newQty}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        
        if (result.status === 200) {
            // Cập nhật lại cartData
            await fetchCartData();
            
            // Cập nhật trực tiếp giá của dòng đó (không cần reload cả trang)
            const price = item.variant ? item.variant.price : item.product.price;
            const newTotal = price * newQty;
            const priceElement = document.getElementById(`price-${item.id}`);
            if (priceElement) {
                priceElement.innerText = newTotal.toLocaleString() + "₫";
            }
        } else {
            showCustomNotification(result.message || "Cập nhật thất bại", "error");
            document.getElementById(`qty-${cartId}`).value = item.quantity;
        }
    } catch (e) { 
        console.error(e);
        showCustomNotification("Lỗi kết nối!", "error");
    }
};
window.deleteCartItem = async function(cartId) {
    try {
        const res = await fetch(`${BASE_URL}/cart/remove/${cartId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            // Xóa khỏi selectedIds
            selectedIds.delete(cartId.toString());
            
            // Hiển thị thông báo nhỏ
            showCustomNotification("Đã xóa sản phẩm khỏi giỏ hàng", "success");
            
            // Tải lại giỏ hàng
            fetchCartData();
        } else {
            // Thử đọc message lỗi
            try {
                const result = await res.json();
                showCustomNotification(result.message || "Xóa thất bại", "error");
            } catch {
                showCustomNotification("Xóa thất bại! Mã lỗi: " + res.status, "error");
            }
        }
    } catch (e) { 
        console.error("Lỗi xóa sản phẩm:", e);
        showCustomNotification("Lỗi kết nối đến server!", "error");
    }
};

// --- LOGIC CHỌN HÀNG ---

// Chọn/Bỏ chọn 1 món
window.toggleItem = function(checkbox) {
    if (checkbox.checked) {
        selectedIds.add(checkbox.value);
    } else {
        selectedIds.delete(checkbox.value);
    }
    updateTotals();
    updateSelectAllCheckbox();
};

// Chọn tất cả
window.toggleAll = function(mainCheckbox) {
    const checkboxes = document.querySelectorAll('.item-checkbox');
    if (mainCheckbox.checked) {
        checkboxes.forEach(cb => {
            cb.checked = true;
            selectedIds.add(cb.value);
        });
    } else {
        checkboxes.forEach(cb => {
            cb.checked = false;
            selectedIds.delete(cb.value);
        });
    }
    updateTotals();
};

// Cập nhật trạng thái checkbox "Chọn tất cả"
function updateSelectAllCheckbox() {
    const selectAllCheckbox = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.item-checkbox');
    
    if (checkboxes.length === 0) return;
    
    const allChecked = Array.from(checkboxes).every(cb => cb.checked);
    selectAllCheckbox.checked = allChecked;
}

// Cập nhật tổng tiền dựa trên các món ĐÃ CHỌN
function updateTotals() {
    let subtotal = 0;
    let selectedCount = 0;

    cartData.forEach(item => {
        if (selectedIds.has(item.id.toString())) {
            const price = item.variant ? item.variant.price : item.product.price;
            subtotal += price * item.quantity;
            selectedCount++;
        }
    });

    const shipping = subtotal > 0 ? 30000 : 0;
    const total = subtotal + shipping;

    document.getElementById('subtotal').innerText = subtotal.toLocaleString() + "₫";
    document.getElementById('total').innerText = total.toLocaleString() + "₫";
    document.getElementById('cartStatus').innerText = `Bạn đang có ${cartData.length} món đồ trong giỏ, đã chọn ${selectedCount} món.`;
    
    // Disable nút thanh toán nếu chưa chọn món nào
    const checkoutBtn = document.getElementById('checkoutBtn');
    checkoutBtn.disabled = selectedCount === 0;
    checkoutBtn.style.opacity = selectedCount === 0 ? "0.5" : "1";
    checkoutBtn.style.cursor = selectedCount === 0 ? "not-allowed" : "pointer";
}

// 4. Chuyển sang trang thanh toán (Chỉ mang theo các món đã chọn)
document.getElementById('checkoutBtn').onclick = () => {
    if (selectedIds.size === 0) {
        showCustomNotification("Vui lòng chọn ít nhất 1 sản phẩm để thanh toán!", "warning");
        return;
    }
    // Lưu danh sách ID đã chọn vào Session để trang Thanh toán biết đường mà lấy
    sessionStorage.setItem('selectedCartIds', JSON.stringify(Array.from(selectedIds)));
    window.location.href = '../thanh-toan/thanh-toan.html';
};

// Hàm hiển thị thông báo đẹp màu hồng phấn trắng
function showCustomNotification(message, type = 'success') {
    // Xóa popup cũ nếu có
    const oldPopup = document.querySelector('.custom-notification-popup');
    if (oldPopup) oldPopup.remove();
    
    // Tạo popup mới
    const popup = document.createElement('div');
    popup.className = 'custom-notification-popup fixed top-5 right-5 z-[9999]';
    
    // Style tùy theo loại thông báo
    let bgColor, borderColor, iconColor, icon;
    
    if (type === 'success') {
        bgColor = 'bg-white';
        borderColor = 'border-[#f8bbd0]';
        iconColor = '#f8bbd0';
        icon = 'check_circle';
    } else if (type === 'warning') {
        bgColor = 'bg-white';
        borderColor = 'border-[#f9a8d4]';
        iconColor = '#f9a8d4';
        icon = 'warning';
    } else {
        bgColor = 'bg-white';
        borderColor = 'border-red-300';
        iconColor = '#ef4444';
        icon = 'error';
    }
    
    popup.innerHTML = `
        <div class="${bgColor} rounded-2xl shadow-xl border-l-4 ${borderColor} p-4 min-w-[300px] flex items-start gap-3 animate-slideInRight backdrop-blur-sm bg-opacity-95">
            <div class="rounded-full p-1" style="background: ${iconColor}20;">
                <span class="material-symbols-outlined" style="color: ${iconColor}">${icon}</span>
            </div>
            <div class="flex-1">
                <p class="text-sm text-[#2D2124]">${message}</p>
            </div>
            <button onclick="this.closest('.custom-notification-popup').remove()" class="text-gray-300 hover:text-[#f8bbd0]">
                <span class="material-symbols-outlined text-sm">close</span>
            </button>
        </div>
    `;
    
    document.body.appendChild(popup);
    
    // Tự động ẩn sau 2.5 giây
    setTimeout(() => {
        if (popup && popup.parentNode) popup.remove();
    }, 2500);
}

// Thêm CSS cho animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(-10px); }
        to { opacity: 1; transform: translateY(0); }
    }
    
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    .animate-fadeIn {
        animation: fadeIn 0.3s ease-out;
    }
    
    .animate-slideInRight {
        animation: slideInRight 0.3s ease-out;
    }
    
    /* Ẩn nút tăng giảm mặc định của input number */
    input[type=number]::-webkit-outer-spin-button,
    input[type=number]::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
    }
    
    input[type=number] {
        -moz-appearance: textfield;
        appearance: textfield;
    }
`;
document.head.appendChild(style);