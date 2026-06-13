// ===== ELORA - Admin Dashboard JavaScript =====

const BASE_URL = 'http://localhost:8081/api';
const ADMIN_API = 'http://localhost:8081/api/admin';
const token = localStorage.getItem('token');

// Mảng ảnh mặc định cho 4 sản phẩm nổi bật
const defaultImages = [
    '../../anh/al1.jpg',
    '../../anh/al2.jpg',
    '../../anh/al3.jpg',
    '../../anh/al4.jpg'
];

// Tên sản phẩm nổi bật (cố định)
const featuredProductNames = [
    'L\'Oréal Professionnel Oil',
    'L\'Oréal Professionnel Serioxyl Advanced ',
    'Bare Anatomy Anti-Hair Fall Conditioner',
    'Novology Follicle Revive Scalp Serum '
];

// Giá sản phẩm (cố định)
const featuredProductPrices = [
    '450.000₫',
    '680.000₫',
    '320.000₫',
    '550.000₫'
];

// Badge cho sản phẩm
const featuredBadges = ['Hot', 'New', 'Bestseller', null];

// Thêm CSS cho product card
(function addProductCardStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .product-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 2rem;
            margin: 2rem 0;
        }
        
        .product-card {
            display: flex;
            flex-direction: column;
            height: 100%;
            background: white;
            border-radius: 2rem;
            padding: 1.5rem;
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
        }
        
        .product-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
        }
        
        .product-image {
            width: 100%;
            aspect-ratio: 1 / 1;
            object-fit: cover;
            border-radius: 1.5rem;
            margin-bottom: 1rem;
            background: #faf5f0;
        }
        
        .product-name {
            font-family: 'Cormorant Garamond', serif;
            font-size: 1rem;
            font-weight: 500;
            line-height: 1.4;
            min-height: 3.5rem;
            margin: 0.75rem 0 0.5rem;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            text-overflow: ellipsis;
            color: #5d4037;
        }
        
        .product-price {
            font-size: 1.1rem;
            font-weight: 600;
            color: #f8bbd0;
            margin-top: auto;
        }
        
        .product-badge {
            position: absolute;
            top: 1rem;
            left: 1rem;
            background: #f8bbd0;
            color: white;
            font-size: 0.7rem;
            font-weight: 600;
            padding: 0.3rem 0.8rem;
            border-radius: 2rem;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .product-badge.sale {
            background: #ff6b6b;
        }
        
        .product-badge.new {
            background: #4caf50;
        }
        
        .product-card {
            position: relative;
        }
        
        @media (max-width: 1024px) {
            .product-grid {
                grid-template-columns: repeat(2, 1fr);
                gap: 1.5rem;
            }
        }
        
        @media (max-width: 640px) {
            .product-grid {
                grid-template-columns: 1fr;
            }
        }
    `;
    document.head.appendChild(style);
})();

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

const fetchAllProducts = async () => {
    try {
        const result = await apiFetch(`${BASE_URL}/products/all`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy sản phẩm:', error);
        return [];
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

// THÊM API LẤY TẤT CẢ KHÁCH HÀNG
const fetchAllUsers = async () => {
    try {
        const result = await apiFetch(`${ADMIN_API}/users/all`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy khách hàng:', error);
        return [];
    }
};

// ============================================
// TÍNH DOANH THU
// ============================================

const calculateTotalRevenue = (orders) => {
    if (orders.length > 0) {
        console.log('🔍 Mẫu đơn hàng:', orders[0]);
    }
    
    const successfulOrders = orders.filter(order => {
        const paymentStatus = order.paymentStatus || order.payment_status;
        const statusId = order.statusId || order.status_id;
        const isPaid = paymentStatus === 'success';
        const isNotCancelled = statusId !== 5;
        
        if (isPaid) {
            console.log(`✅ Đơn #${order.orderNumber || order.order_number}: ${(order.totalAmount || order.total_amount || 0).toLocaleString()}₫`);
        }
        
        return isPaid && isNotCancelled;
    });
    
    const total = successfulOrders.reduce((sum, order) => {
        const amount = order.totalAmount || order.total_amount || 0;
        return sum + amount;
    }, 0);
    
    console.log(`📊 Tổng doanh thu: ${total.toLocaleString()}₫ (${successfulOrders.length} đơn hàng thành công)`);
    
    return total;
};

const updateStats = (products, orders, users) => {
    const totalOrdersElem = document.getElementById('totalOrders');
    const totalRevenueElem = document.getElementById('totalRevenue');
    const totalProductsElem = document.getElementById('totalProducts');
    const totalCustomersElem = document.getElementById('totalCustomers');
    
    const paidOrders = orders.filter(o => {
        const paymentStatus = o.paymentStatus || o.payment_status;
        return paymentStatus === 'success';
    });
    const revenue = calculateTotalRevenue(orders);
    
    if (totalOrdersElem) totalOrdersElem.textContent = orders.length;
    if (totalRevenueElem) totalRevenueElem.textContent = revenue.toLocaleString() + '₫';
    if (totalProductsElem) totalProductsElem.textContent = products.length;
    if (totalCustomersElem) totalCustomersElem.textContent = users.length; // Lấy từ users thay vì orders
    
    console.log('📊 Tổng đơn hàng:', orders.length);
    console.log('📊 Đơn hàng đã thanh toán thành công:', paidOrders.length);
    console.log('📊 Doanh thu tính được:', revenue.toLocaleString() + '₫');
    console.log('👥 Tổng số khách hàng:', users.length);
};

/**
 * Render sản phẩm nổi bật - dùng tên và ảnh cố định
 */
const renderFeaturedProducts = () => {
    const container = document.getElementById('featuredProducts');
    if (!container) return;
    
    container.innerHTML = featuredProductNames.map((name, index) => {
        const imgUrl = defaultImages[index];
        const price = featuredProductPrices[index];
        const badge = featuredBadges[index];
        
        let badgeHtml = '';
        if (badge) {
            let badgeClass = 'product-badge';
            if (badge === 'Hot') badgeClass = 'product-badge';
            else if (badge === 'New') badgeClass = 'product-badge new';
            else if (badge === 'Bestseller') badgeClass = 'product-badge sale';
            badgeHtml = `<span class="${badgeClass}">${badge}</span>`;
        }
        
        return `
            <div class="product-card">
                <img class="product-image" src="${imgUrl}" alt="${name}">
                ${badgeHtml}
                <div class="product-name">${name}</div>
                <div class="product-price">${price}</div>
            </div>
        `;
    }).join('');
};

/**
 * Lấy text trạng thái đơn hàng (tiếng Việt)
 */
const getStatusText = (order) => {
    if (order.status && order.status.name) {
        return order.status.name;
    }
    const statusMap = {
        1: 'Chờ xác nhận',
        2: 'Đã xác nhận',
        3: 'Đang giao',
        4: 'Đã giao',
        5: 'Đã hủy',
        6: 'Hoàn trả'
    };
    return statusMap[order.statusId] || 'Chờ xử lý';
};

/**
 * Lấy class cho status badge
 */
const getStatusClass = (order) => {
    const statusName = order.status?.name || getStatusText(order);
    switch(statusName) {
        case 'Chờ xác nhận': return 'pending';
        case 'Đã xác nhận': return 'confirmed';
        case 'Đang giao': return 'shipped';
        case 'Đã giao': return 'delivered';
        case 'Đã hủy': return 'cancelled';
        case 'Hoàn trả': return 'refund';
        default: return 'pending';
    }
};

/**
 * Format ngày tháng
 */
const formatDate = (dateString) => {
    if (!dateString) return '--/--/----';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
};

/**
 * Render đơn hàng mới (lấy 4 đơn hàng gần nhất)
 */
const renderRecentOrders = (orders) => {
    const container = document.getElementById('ordersList');
    if (!container) return;
    
    const recent = [...orders]
        .sort((a, b) => new Date(b.createdAt || b.orderDate) - new Date(a.createdAt || a.orderDate))
        .slice(0, 4);
    
    if (recent.length === 0) {
        container.innerHTML = '在美国<td colspan="6" class="text-center py-8 text-text-soft/60">Chưa có đơn hàng</td> </div>';
        return;
    }
    
    container.innerHTML = recent.map(order => {
        let productName = 'Đơn hàng';
        if (order.orderDetails && order.orderDetails.length > 0) {
            productName = order.orderDetails[0].productName || 'Sản phẩm';
        } else if (order.orderItems && order.orderItems.length > 0) {
            productName = order.orderItems[0].product?.name || 'Sản phẩm';
        }
        
        const customerName = order.user?.fullName || order.user?.username || order.fullName || 'Khách hàng';
        const totalAmount = order.totalAmount || order.totalPrice || 0;
        
        return `
            <tr>
                <td>${order.orderNumber || order.id} </div>
                <td>${customerName} </div>
                <td>${productName} </div>
                <td>${totalAmount.toLocaleString()}₫</div>
                <td><span class="status-badge ${getStatusClass(order)}">${getStatusText(order)}</span></div>
                <td><button class="btn-view" data-order-id="${order.id}">Xem</button></div>
             </div>
        `;
    }).join('');
    
    document.querySelectorAll('.btn-view').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const orderId = btn.dataset.orderId;
            viewOrderDetail(orderId);
        });
    });
};

const viewOrderDetail = (orderId) => {
    showToast(`Đang xem đơn hàng #${orderId}`, 'info');
};

const renderFAQs = () => {
    const container = document.getElementById('faqList');
    if (!container) return;
    
    const faqs = [
        {
            question: 'ELORA có chính sách đổi trả như thế nào?',
            answer: 'Chúng tôi hỗ trợ đổi trả trong vòng 7 ngày nếu sản phẩm có lỗi từ nhà sản xuất.'
        },
        {
            question: 'Thời gian giao hàng là bao lâu?',
            answer: 'Giao hàng nội thành Hà Nội và TP.HCM từ 1-2 ngày, các tỉnh khác từ 3-5 ngày.'
        },
        {
            question: 'Có được kiểm tra hàng trước khi thanh toán không?',
            answer: 'Có, bạn hoàn toàn có thể kiểm tra và dùng thử sản phẩm trước khi thanh toán.'
        },
        {
            question: 'Làm sao để biết sản phẩm phù hợp với mình?',
            answer: 'Liên hệ đội ngũ chăm sóc da của Elora để được tư vấn miễn phí.'
        }
    ];
    
    container.innerHTML = faqs.map(faq => `
        <div class="faq-item">
            <h4>${faq.question}</h4>
            <p>${faq.answer}</p>
        </div>
    `).join('');
};

// ============================================
// LOAD DATA
// ============================================

const loadDashboardData = async () => {
    try {
        const [products, orders, users] = await Promise.all([
            fetchAllProducts(),
            fetchAllOrders(),
            fetchAllUsers()
        ]);
        
        updateStats(products, orders, users);
        renderFeaturedProducts();
        renderRecentOrders(orders);
        renderFAQs();
        
        console.log('✅ Dashboard data loaded:', { 
            products: products.length, 
            orders: orders.length,
            users: users.length 
        });
    } catch (error) {
        console.error('❌ Lỗi tải dashboard:', error);
        showToast('Không thể tải dữ liệu dashboard', 'error');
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
        showLogoutConfirmModal();
    });
};

const showLogoutConfirmModal = () => {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.3);backdrop-filter:blur(5px);z-index:9999;display:flex;align-items:center;justify-content:center;';
    
    modal.innerHTML = `
        <div class="modal-content" style="background:white;border-radius:2rem;max-width:400px;width:90%;padding:2rem;text-align:center;">
            <div style="width:80px;height:80px;border-radius:50%;background:#fce4ec;display:flex;align-items:center;justify-content:center;margin:0 auto 1.5rem;">
                <span class="material-symbols-outlined" style="font-size:40px;color:#f8bbd0;">logout</span>
            </div>
            <h3 style="font-family:Cormorant Garamond,serif;font-size:1.8rem;margin-bottom:1rem;color:#5d4037;">Đăng xuất</h3>
            <p style="color:rgba(93,64,55,0.6);margin-bottom:2rem;">Bạn có chắc chắn muốn đăng xuất?</p>
            <div style="display:flex;gap:1rem;">
                <button class="cancel-btn" style="flex:1;padding:1rem;border:1px solid #f8bbd0;border-radius:3rem;background:white;color:#5d4037;font-weight:500;cursor:pointer;">Hủy</button>
                <button class="confirm-btn" style="flex:1;padding:1rem;border:none;border-radius:3rem;background:#f8bbd0;color:white;font-weight:500;cursor:pointer;">Đăng xuất</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('.cancel-btn').addEventListener('click', () => modal.remove());
    modal.querySelector('.confirm-btn').addEventListener('click', () => {
        performLogout();
        modal.remove();
    });
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
};

const performLogout = () => {
    showToast('Đã đăng xuất thành công!', 'success');
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('elora_user');
    setTimeout(() => {
        window.location.href = '../../auth/dang-nhap.html';
    }, 1000);
};

// ============================================
// EVENT HANDLERS
// ============================================

const setActiveMenu = () => {
    const currentPage = window.location.pathname.split('/').pop();
    const links = document.querySelectorAll('.admin-nav li');
    links.forEach(link => {
        const href = link.querySelector('a')?.getAttribute('href');
        if (href === currentPage || (currentPage === 'dashboard.html' && href === 'dashboard.html')) {
            link.classList.add('active');
        }
    });
};

const initTikTokButton = () => {
    const tiktokBtn = document.getElementById('tiktokBtn');
    if (tiktokBtn) {
        tiktokBtn.addEventListener('click', () => {
            window.open('https://tiktok.com/@elora.official', '_blank');
        });
    }
};

const initNewsletterForm = () => {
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
        
        emailInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') newsletterBtn.click();
        });
    }
};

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
    requestAnimationFrame(() => toast.style.transform = 'translateX(0)');
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
};

const updateAdminInfo = () => {
    const savedUser = localStorage.getItem('elora_user');
    let adminName = 'Admin';
    let adminEmail = 'admin@elora.vn';
    
    if (savedUser) {
        try {
            const user = JSON.parse(savedUser);
            adminName = user.name || 'Admin';
            adminEmail = user.email || 'admin@elora.vn';
        } catch(e) {}
    }
    
    const avatarSpan = document.querySelector('.admin-avatar span');
    const dropdownAvatar = document.querySelector('.dropdown-avatar');
    const dropdownName = document.querySelector('.dropdown-name');
    const dropdownEmail = document.querySelector('.dropdown-email');
    
    if (avatarSpan) avatarSpan.textContent = adminName.charAt(0).toUpperCase();
    if (dropdownAvatar) dropdownAvatar.textContent = adminName.charAt(0).toUpperCase();
    if (dropdownName) dropdownName.textContent = adminName;
    if (dropdownEmail) dropdownEmail.textContent = adminEmail;
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Admin Dashboard khởi động...');
    
    if (!checkAuth()) return;
    
    updateAdminInfo();
    setActiveMenu();
    initAdminDropdown();
    initLogout();
    initTikTokButton();
    initNewsletterForm();
    
    await loadDashboardData();
    
    console.log('✅ Admin Dashboard sẵn sàng');
});

window.showToast = showToast;