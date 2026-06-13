const BASE_URL = 'http://localhost:8081/api';

// 1. Quản lý trạng thái bộ lọc toàn cục
let currentState = {
    keyword: '',
    categoryId: null, categoryName: '',
    brandId: null, brandName: '',
    minPrice: null, maxPrice: null, priceLabel: '',
    minRating: null,
    sortBy: 'default'
};

// Thêm CSS cho popup ngay khi file load
(function addStyles() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        .animate-slideInRight {
            animation: slideInRight 0.3s ease-out;
        }
        .popup-container {
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        .success-popup {
            background: white;
            border-radius: 16px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
            border-left: 4px solid #ff1493;
            padding: 16px;
            min-width: 300px;
            display: flex;
            align-items: flex-start;
            gap: 12px;
        }
        .success-popup .icon {
            background: rgba(255,20,147,0.1);
            border-radius: 50%;
            padding: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .success-popup .icon span {
            color: #ff1493;
            font-size: 24px;
        }
        .success-popup .content {
            flex: 1;
        }
        .success-popup .content p {
            margin: 0;
        }
        .success-popup .content .title {
            font-weight: 600;
            color: #333;
            font-size: 14px;
        }
        .success-popup .content .subtitle {
            color: #999;
            font-size: 12px;
            margin-top: 4px;
        }
        .success-popup .close-btn {
            color: #ddd;
            cursor: pointer;
            background: none;
            border: none;
            padding: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .success-popup .close-btn:hover {
            color: #666;
        }
        .success-popup .close-btn span {
            font-size: 18px;
        }
    `;
    document.head.appendChild(style);
})();

document.addEventListener('DOMContentLoaded', () => {
    initPage();
});

async function initPage() {
    try {
        const response = await fetch(`${BASE_URL}/products/all`);
        const result = await response.json();
        const allProds = result.data;

        // Kiểm tra dữ liệu có hợp lệ không
        if (!allProds || !Array.isArray(allProds)) {
            console.error("Dữ liệu sản phẩm không hợp lệ:", allProds);
            return;
        }

        const brands = []; const brandIds = new Set();
        const categories = []; const catIds = new Set();

        allProds.forEach(p => {
            if (p.brand && p.brand.id && !brandIds.has(p.brand.id)) {
                brandIds.add(p.brand.id); brands.push(p.brand);
            }
            if (p.category && p.category.id && !catIds.has(p.category.id)) {
                catIds.add(p.category.id); categories.push(p.category);
            }
        });

        // Đổ danh mục
        const categoryDropdown = document.getElementById('categoryDropdown');
        if (categoryDropdown) {
            categoryDropdown.innerHTML = '<option value="all" selected>Tất cả danh mục</option>' + 
                categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }

        // Đổ thương hiệu
        const brandContainer = document.getElementById('brandFilterContainer');
        if (brandContainer) {
            brandContainer.innerHTML = brands.map(b => `
                <label class="flex items-center gap-3 cursor-pointer group">
                    <input type="radio" name="brand" value="${b.id}" data-name="${b.name}" class="brand-radio w-3 h-3 text-accent border-gray-300">
                    <span class="text-[11px] font-medium uppercase tracking-widest group-hover:text-accent transition-colors">${b.name}</span>
                </label>
            `).join('');
        }

        setupEventListeners();
        applyFilters(); 
    } catch (e) { 
        console.error("Lỗi khởi tạo:", e); 
        showNotification("Không thể tải dữ liệu sản phẩm!", "error");
    }
}

function applyFilters() {
    fetchProducts();
    renderActiveTags(); 
}

async function fetchProducts() {
    const container = document.getElementById('productContainer');
    const empty = document.getElementById('emptyState');
    container.innerHTML = '<div class="col-span-full py-20 text-center opacity-30 text-[10px] uppercase tracking-widest">Đang tải sản phẩm...</div>';

    const params = new URLSearchParams();
    if (currentState.keyword) params.append('keyword', currentState.keyword);
    if (currentState.categoryId) params.append('categoryId', currentState.categoryId);
    if (currentState.brandId) params.append('brandId', currentState.brandId);
    if (currentState.minPrice) params.append('minPrice', currentState.minPrice);
    if (currentState.maxPrice) params.append('maxPrice', currentState.maxPrice);
    if (currentState.minRating) params.append('minRating', currentState.minRating);
    if (currentState.sortBy !== 'default') params.append('sortBy', currentState.sortBy);

    try {
        const res = await fetch(`${BASE_URL}/products/filter?${params.toString()}`);
        const result = await res.json();
        
        // Kiểm tra dữ liệu trả về
        if (result && result.data && Array.isArray(result.data)) {
            renderProductCards(result.data);
        } else {
            console.error("Dữ liệu filter không hợp lệ:", result);
            renderProductCards([]);
        }
    } catch (e) { 
        console.error("Lỗi fetch products:", e);
        showNotification("Lỗi tải sản phẩm!", "error");
    }
}

// HÀM RENDER SẢN PHẨM - ĐÃ SỬA ĐỂ HIỂN THỊ ẢNH TỪ DATABASE
function renderProductCards(list) {
    const container = document.getElementById('productContainer');
    const empty = document.getElementById('emptyState');
    
    if (!list || list.length === 0) {
        container.innerHTML = ''; 
        if (empty) empty.classList.remove('hidden'); 
        return;
    }
    if (empty) empty.classList.add('hidden');

    container.innerHTML = list.map(p => {
        // Lấy ảnh từ mảng productImages mà Backend trả về
        let imgUrl = '../Ảnh sp/Ảnh sp/default.png'; // Ảnh mặc định
        
        if (p.productImages && p.productImages.length > 0) {
            // Nếu có ảnh từ database thì dùng
            imgUrl = p.productImages[0].imageUrl;
        } else {
            // Fallback: tự tạo đường dẫn theo ID nếu backend chưa trả về productImages
            if (p.id <= 50) {
                imgUrl = `../Ảnh sp/Ảnh sp/${p.id}-1.png`;
            } else {
                imgUrl = `../Ảnh sp/Ảnh sp/${p.id}.png`;
            }
        }
        
        // Tính rating trung bình
        const avgRating = p.reviews && p.reviews.length > 0 
                         ? (p.reviews.reduce((sum, r) => sum + r.rating, 0) / p.reviews.length).toFixed(1)
                         : '5.0';

        return `
        <div class="group product-card animate-fadeIn text-center">
            <div class="relative overflow-hidden rounded-[40px] bg-white aspect-[4/5] shadow-sm cursor-pointer" 
                 onclick="window.location.href='../chi-tiet-san-pham/chi-tiet-san-pham.html?id=${p.id}'">
                <!-- ẢNH SẢN PHẨM LẤY TỪ DATABASE -->
                <img src="${imgUrl}" 
                     alt="${p.name}"
                     class="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                     onerror="this.src='../Ảnh sp/Ảnh sp/default.png'">
                <div class="absolute bottom-6 left-0 right-0 flex justify-center gap-4 translate-y-20 group-hover:translate-y-0 transition-all duration-500">
                    <button onclick="event.stopPropagation(); addToCart(${p.id})" class="w-12 h-12 rounded-full bg-white shadow-xl flex items-center justify-center hover:bg-[#fbcfe8] transition-all">
                        <span class="material-symbols-outlined text-accent">shopping_bag</span>
                    </button>
                </div>
            </div>

            <div class="mt-6 space-y-2">
                <div class="flex justify-center items-center gap-3 text-[9px] uppercase tracking-widest text-text-soft/40 font-bold">
                    <span>${p.brand?.name || 'ELORA'}</span>
                    <span class="w-1 h-1 bg-primary/30 rounded-full"></span>
                    <span class="flex items-center gap-0.5 text-accent">
                        <span class="material-symbols-outlined text-[10px] fill-1">star</span> ${avgRating}
                    </span>
                </div>

                <h3 onclick="window.location.href='../chi-tiet-san-pham/chi-tiet-san-pham.html?id=${p.id}'" 
                    class="font-display text-lg tracking-tight px-4 leading-snug product-card-title cursor-pointer hover:text-accent transition-colors">
                    ${p.name}
                </h3>

                <div class="flex flex-col items-center">
                    <span class="text-accent font-semibold tracking-wider">${p.price.toLocaleString()}₫</span>
                    <span class="text-[9px] text-text-soft/30 italic mt-1">Đã bán ${p.soldCount || 0}</span>
                </div>
            </div>
        </div>
    `}).join('');
}

// HÀM HIỂN THỊ POPUP THÀNH CÔNG
function showSuccessPopup(message) {
    let container = document.querySelector('.popup-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'popup-container';
        document.body.appendChild(container);
    }
    
    const popup = document.createElement('div');
    popup.className = 'success-popup animate-slideInRight';
    popup.innerHTML = `
        <div class="icon">
            <span class="material-symbols-outlined">check_circle</span>
        </div>
        <div class="content">
            <p class="title">${message}</p>
            <p class="subtitle">Sản phẩm đã được thêm vào giỏ hàng</p>
        </div>
        <button class="close-btn" onclick="this.parentElement.remove()">
            <span class="material-symbols-outlined">close</span>
        </button>
    `;
    
    container.appendChild(popup);
    
    setTimeout(() => {
        if (popup && popup.parentNode) {
            popup.remove();
        }
    }, 3000);
}

function showNotification(message, type = 'success') {
    let container = document.querySelector('.popup-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'popup-container';
        document.body.appendChild(container);
    }
    
    const colors = {
        success: { bg: '#10b981', icon: 'check_circle' },
        error: { bg: '#ef4444', icon: 'error' },
        warning: { bg: '#f59e0b', icon: 'warning' }
    };
    
    const color = colors[type] || colors.success;
    
    const popup = document.createElement('div');
    popup.className = 'success-popup animate-slideInRight';
    popup.style.borderLeftColor = color.bg;
    popup.innerHTML = `
        <div class="icon" style="background: ${color.bg}10;">
            <span class="material-symbols-outlined" style="color: ${color.bg}">${color.icon}</span>
        </div>
        <div class="content">
            <p class="title">${message}</p>
        </div>
        <button class="close-btn" onclick="this.parentElement.remove()">
            <span class="material-symbols-outlined">close</span>
        </button>
    `;
    
    container.appendChild(popup);
    
    setTimeout(() => {
        if (popup && popup.parentNode) {
            popup.remove();
        }
    }, 3000);
}

// HÀM ADD TO CART
window.addToCart = async function(productId) {
    const savedUser = localStorage.getItem('elora_user');
    
    if (!savedUser) {
        showNotification("Nàng ơi, đăng nhập để mua sắm nhé!", "warning");
        setTimeout(() => {
            window.location.href = '../auth/dang-nhap.html';
        }, 1500);
        return;
    }

    const user = JSON.parse(savedUser);
    const token = user.token || localStorage.getItem('token');
    const userId = user.id;

    if (!userId) {
        showNotification("Lỗi dữ liệu người dùng! Vui lòng đăng nhập lại.", "error");
        setTimeout(() => {
            localStorage.removeItem('elora_user');
            window.location.href = '../auth/dang-nhap.html';
        }, 1500);
        return;
    }

    try {
        const response = await fetch(`${BASE_URL}/cart/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                userId: userId,
                productId: productId,
                quantity: 1
            })
        });

        if (response.status === 403) {
            showNotification("Phiên đăng nhập hết hạn, nàng đăng nhập lại nhé!", "error");
            setTimeout(() => {
                localStorage.removeItem('elora_user');
                window.location.href = '../auth/dang-nhap.html';
            }, 1500);
            return;
        }

        const textData = await response.text();
        if (!textData) {
            throw new Error("Server không trả về dữ liệu");
        }
        
        const result = JSON.parse(textData);
        if (result.status === 200) {
            showSuccessPopup("Đã thêm vào giỏ hàng thành công!");
            
            if (document.getElementById('cartNotification')) {
                document.getElementById('cartNotification').classList.remove('hidden');
            }
            
            // Cập nhật số lượng giỏ hàng nếu có hàm
            if (typeof window.updateCartCount === 'function') {
                window.updateCartCount();
            }
        } else {
            showNotification(result.message || "Có lỗi xảy ra!", "error");
        }
    } catch (error) {
        console.error("Lỗi:", error);
        showNotification("Lỗi kết nối đến server 8081!", "error");
    }
};

// VẼ CÁC VIÊN THUỐC BỘ LỌC
function renderActiveTags() {
    const container = document.getElementById('tagContainer');
    if (!container) return;
    
    let html = '';
    if (currentState.categoryName) html += createPill('category', `Loại: ${currentState.categoryName}`);
    if (currentState.brandName) html += createPill('brand', `Hãng: ${currentState.brandName}`);
    if (currentState.priceLabel) html += createPill('price', currentState.priceLabel);
    if (currentState.minRating) html += createPill('rating', `${currentState.minRating} Sao+`);
    
    if (html !== '') {
        html += `<button onclick="resetAllFilters()" class="text-[9px] font-bold text-accent uppercase tracking-widest ml-4 hover:underline">Xóa tất cả</button>`;
    }
    container.innerHTML = html;
}

function createPill(type, label) {
    return `<div class="filter-pill">${label}<span class="material-symbols-outlined" onclick="removeFilter('${type}')">close</span></div>`;
}

window.removeFilter = function(type) {
    if (type === 'category') { 
        currentState.categoryId = null; 
        currentState.categoryName = ''; 
        const dropdown = document.getElementById('categoryDropdown');
        if (dropdown) dropdown.value = 'all';
    }
    if (type === 'brand') { 
        currentState.brandId = null; 
        currentState.brandName = ''; 
        document.querySelectorAll('.brand-radio').forEach(r => r.checked = false); 
    }
    if (type === 'price') { 
        currentState.minPrice = null; 
        currentState.maxPrice = null; 
        currentState.priceLabel = ''; 
        document.querySelectorAll('input[name="priceRange"]').forEach(r => r.checked = (r.value === 'all')); 
    }
    if (type === 'rating') { 
        currentState.minRating = null; 
    }
    applyFilters();
}

window.resetAllFilters = () => { 
    window.location.reload(); 
}

function setupEventListeners() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', e => { 
            if (e.key === 'Enter') { 
                currentState.keyword = e.target.value; 
                applyFilters(); 
            } 
        });
    }

    const categoryDropdown = document.getElementById('categoryDropdown');
    if (categoryDropdown) {
        categoryDropdown.addEventListener('change', e => {
            currentState.categoryId = e.target.value === 'all' ? null : e.target.value;
            currentState.categoryName = e.target.value === 'all' ? '' : e.target.options[e.target.selectedIndex].text;
            applyFilters();
        });
    }

    const brandContainer = document.getElementById('brandFilterContainer');
    if (brandContainer) {
        brandContainer.addEventListener('change', e => {
            if (e.target.classList.contains('brand-radio')) {
                currentState.brandId = e.target.value;
                const span = e.target.nextElementSibling;
                currentState.brandName = span ? span.innerText : '';
                applyFilters();
            }
        });
    }

    document.querySelectorAll('input[name="priceRange"]').forEach(r => {
        r.addEventListener('change', e => {
            if (e.target.value === 'all') { 
                currentState.minPrice = null; 
                currentState.maxPrice = null; 
                currentState.priceLabel = ''; 
            } else { 
                const [min, max] = e.target.value.split('-'); 
                currentState.minPrice = min; 
                currentState.maxPrice = max; 
                const span = e.target.nextElementSibling;
                currentState.priceLabel = span ? span.innerText : '';
            }
            applyFilters();
        });
    });

    document.querySelectorAll('.rating-filter-btn').forEach(b => { 
        b.addEventListener('click', function() { 
            currentState.minRating = this.dataset.rating; 
            applyFilters(); 
        }); 
    });

    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', e => { 
            currentState.sortBy = e.target.value; 
            applyFilters(); 
        });
    }
}