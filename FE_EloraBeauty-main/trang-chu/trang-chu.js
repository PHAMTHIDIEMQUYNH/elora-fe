// ===== ELORA - Trang Chủ JavaScript =====

// Dữ liệu sản phẩm mẫu
const featuredProducts = [
    {
        id: 1,
        name: "Tinh chất Thạch anh hồng",
        price: 1850000,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAosKy9vgZbdJqYh7OlZ3vmdVpVnpY_Wkzyg1BSDd3qF3Ur1u0mb5GoroG-TvCw_fjARd6ZqHsL9NVgj8nsxtnJ73xd2MTYpB730MRTm7M41AxsAbf3dy8G3shqog-oQrgTbLuy2nzI_f9s_8ItTUNFSuzTVv1KjGyEjtfqF6W24hGZgirQ_Vizli2-wjAbeehzZwxm0lrpYLW1b23nwWCBjvCS8sQ7-3GsvbxwUap8avQSDyW_3xTuoHwU-FVdF14E5-A2AorfopQJ",
        alt: "Tinh chất thạch anh hồng cao cấp"
    },
    {
        id: 2,
        name: "Sữa rửa mặt Velvet",
        price: 1350000,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBgIffHWqA0MXEpH6a2PgNbbv7R3Sqg1Eo5m6d_Mpk_9nGeqN_jfTIbtFPBUj6x8BBYxKlIpWDpIWR6Lb7FzKmr-Z4k7M808KYHAHIxf8tFen5MQYQJcHjKDJpJ9X4fnceLf3Fz3sVNOlydmUfAdf6ewryoy-RwbQ6aEz2eQOdLIYoeatw9vMXWEq2QfpjQMKmngniBlhzYW4k93FSLV0zNFFc8z1K9Jpvs17MfoH1WE-YyNYD-bsIZwpwQidVnWSLYS5B6jHYGYFhO",
        alt: "Sữa rửa mặt dạng balm Velvet"
    },
    {
        id: 3,
        name: "Tinh dầu dưỡng Peony",
        price: 2050000,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDfTjtnKK3A_mEdzrqECFoFA2kq729UszG9s6D4PNiYM5801Tfwpk_JDpp2mF9u5H10Kjhqr9RlUD9JzdUakkT9Bt27yHKU6kYITn-LtR5FRI8ugJVACT0cvx5KjOoWC27TM6WW5y4tb1Okt4winjraGAlCvF7e8QD6BTsVHA0RX2nACNqtPVWUrN_4Lid73SHaDM-T9wdtHp2kgY3kl0n9jIIxMPjoLdbwFdxXemyWR6Enwp_6BoJd89bZAXeoly3NsY6R5exHmd0H",
        alt: "Tinh dầu dưỡng da Peony"
    },
    {
        id: 4,
        name: "Kem dưỡng Silk",
        price: 1700000,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDySSiHGzA4_AzVrkJUbzUR0uqrkFyAR-DO7cnS02S-KRwpNn-b2DZZBGed07CMHdMaNvA9tNgbczrPUJZQR5ehHUrxgmmuAD3di6E-Whkb3Odq6emiHkSIMHIVsj9J9m8kFpKEkeoQxGKVcX9r687ISXdxd7ft8wr7ZQCzeK0n8RwDDi5L6BwKadfN4S57L5DHRXiFcY1I_qI6mbCjlMjYc5IlL5LD67oGMPvhVsoqtK83CywbEz783E-cLvECeiFOJtfJXprBa1jF",
        alt: "Kem dưỡng ẩm Silk Hydration"
    }
];

// Format tiền Việt Nam
const formatCurrency = (price) => {
    return price.toLocaleString('vi-VN') + '₫';
};

// Hiển thị sản phẩm
const renderProducts = () => {
    const productGrid = document.getElementById('productGrid');
    if (!productGrid) return;

    productGrid.innerHTML = featuredProducts.map(product => `
        <div class="group cursor-pointer product-card" data-product-id="${product.id}">
            <div class="aspect-[4/5] rounded-[2.5rem] overflow-hidden bg-primary/10 mb-6 relative soft-glow">
                <img class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                     src="${product.image}" 
                     alt="${product.alt}">
                <button class="absolute bottom-6 right-6 bg-white/90 backdrop-blur-sm w-12 h-12 rounded-full flex items-center justify-center opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 shadow-md add-to-cart-btn"
                        onclick="addToCart(event, ${product.id})">
                    <span class="material-symbols-outlined text-accent">add_shopping_cart</span>
                </button>
            </div>
            <h4 class="font-display text-xl mb-1 group-hover:text-accent transition-colors">${product.name}</h4>
            <p class="text-accent font-light tracking-wider">${formatCurrency(product.price)}</p>
        </div>
    `).join('');
};



// Update the addToCart function to check authentication
window.addToCart = (event, productId) => {
    event.stopPropagation();
    
    // Check if user is logged in
    const currentUser = window.currentUser ? window.currentUser() : null;
    if (!currentUser) {
        if (window.showRequireLoginModal) {
            window.showRequireLoginModal();
        }
        return;
    }
    
    // Tìm sản phẩm
    const product = featuredProducts.find(p => p.id === productId);
    if (!product) return;

    // Lấy giỏ hàng từ localStorage
    let cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
    
    // Kiểm tra sản phẩm đã có trong giỏ chưa
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    // Lưu giỏ hàng
    localStorage.setItem('elora_cart', JSON.stringify(cart));
    
    // Cập nhật thông báo
    updateCartNotification();
    
    // Hiển thị toast
    showToast('Đã thêm vào giỏ hàng', 'success');
};



// Cập nhật thông báo giỏ hàng
const updateCartNotification = () => {
    const notification = document.getElementById('cartNotification');
    const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
    const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    
    if (totalItems > 0) {
        notification.classList.add('active');
    } else {
        notification.classList.remove('active');
    }
};

// Hiển thị toast
const showToast = (message, type = 'success') => {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.innerHTML = `
        <span class="material-symbols-outlined">${type === 'success' ? 'check_circle' : 'error'}</span>
        <span class="text-sm font-medium">${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
};

// Xử lý mobile menu
const initMobileMenu = () => {
    const menuButton = document.getElementById('menuButton');
    const mobileMenu = document.getElementById('mobileMenu');
    
    if (menuButton && mobileMenu) {
        menuButton.addEventListener('click', () => {
            mobileMenu.classList.toggle('show');
            menuButton.querySelector('.material-symbols-outlined').textContent = 
                mobileMenu.classList.contains('show') ? 'close' : 'menu';
        });
    }
};

// Xử lý search
const initSearch = () => {
    const searchInput = document.getElementById('searchInput');
    
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const searchTerm = e.target.value.trim();
                if (searchTerm) {
                    window.location.href = `../danh-sach-san-pham/danh-sach-san-pham.html?search=${encodeURIComponent(searchTerm)}`;
                }
            }
        });
    }
};

// Xử lý newsletter
const initNewsletter = () => {
    const newsletterForm = document.getElementById('newsletterForm');
    
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('newsletterEmail').value;
            
            // Validate email
            if (!email || !email.includes('@')) {
                showToast('Email không hợp lệ', 'error');
                return;
            }
            
            // Lưu email (giả lập)
            console.log('Newsletter subscription:', email);
            
            // Hiển thị thông báo thành công
            showToast('Đăng ký thành công!', 'success');
            
            // Reset form
            newsletterForm.reset();
        });
    }
};

// Smooth scroll cho anchor links
const initSmoothScroll = () => {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
};

// Lazy loading images
const initLazyLoading = () => {
    const images = document.querySelectorAll('img[data-src]');
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
                observer.unobserve(img);
            }
        });
    });

    images.forEach(img => imageObserver.observe(img));
};

// Khởi tạo khi DOM loaded
document.addEventListener('DOMContentLoaded', () => {
    renderProducts();
    updateCartNotification();
    initMobileMenu();
    initSearch();
    initNewsletter();
    initSmoothScroll();
    initLazyLoading();
    
    // Hiển thị thông báo chào mừng (nếu là lần đầu truy cập)
    if (!localStorage.getItem('elora_visited')) {
        setTimeout(() => {
            showToast('Chào mừng đến với ELORA! ✿', 'success');
        }, 1000);
        localStorage.setItem('elora_visited', 'true');
    }
});

// Xử lý khi page được focus lại (cập nhật giỏ hàng)
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        updateCartNotification();
    }
});