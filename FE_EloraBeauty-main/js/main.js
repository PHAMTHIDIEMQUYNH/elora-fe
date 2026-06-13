// TRANG CHỦ

// Kiểm tra và khởi tạo cấu trúc dữ liệu
(function() {
    // Khởi tạo giỏ hàng nếu chưa có
    if (!localStorage.getItem('elora_cart')) {
        localStorage.setItem('elora_cart', JSON.stringify([]));
    }
    
    // Lưu phiên bản
    if (!localStorage.getItem('elora_version')) {
        localStorage.setItem('elora_version', '1.0.0');
    }
})();

// Utility functions
window.eloraUtils = {
    // Format currency
    formatCurrency: (price) => {
        return price.toLocaleString('vi-VN') + '₫';
    },
    
    // Get cart
    getCart: () => {
        return JSON.parse(localStorage.getItem('elora_cart')) || [];
    },
    
    // Update cart
    updateCart: (cart) => {
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        // Dispatch event để các component khác cập nhật
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
    },
    
    // Add to cart
    addToCart: (product) => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        const existingItem = cart.find(item => item.id === product.id);
        
        if (existingItem) {
            existingItem.quantity += product.quantity || 1;
        } else {
            cart.push({
                ...product,
                quantity: product.quantity || 1
            });
        }
        
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        
        return cart;
    },
    
    // Remove from cart
    removeFromCart: (productId) => {
        let cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        cart = cart.filter(item => item.id !== productId);
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        return cart;
    },
    
    // Update quantity
    updateQuantity: (productId, quantity) => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        const item = cart.find(item => item.id === productId);
        
        if (item) {
            if (quantity <= 0) {
                return eloraUtils.removeFromCart(productId);
            }
            item.quantity = quantity;
            localStorage.setItem('elora_cart', JSON.stringify(cart));
            window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        }
        
        return cart;
    },
    
    // Get cart total
    getCartTotal: () => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    },
    
    // Get cart count
    getCartCount: () => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        return cart.reduce((count, item) => count + item.quantity, 0);
    }
};

// Global event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Update cart notification across all pages
    const updateCartNotification = () => {
        const notifications = document.querySelectorAll('[data-cart-notification]');
        const count = eloraUtils.getCartCount();
        
        notifications.forEach(notification => {
            if (count > 0) {
                notification.classList.add('active');
                if (notification.dataset.showCount === 'true') {
                    notification.textContent = count;
                }
            } else {
                notification.classList.remove('active');
                if (notification.dataset.showCount === 'true') {
                    notification.textContent = '';
                }
            }
        });
    };
    
    // Listen for cart updates
    window.addEventListener('cartUpdated', updateCartNotification);
    
    // Initial update
    updateCartNotification();
});




// TRANG DANH SÁCH SẢN PHẨM

// Kiểm tra và khởi tạo cấu trúc dữ liệu
(function() {
    // Khởi tạo giỏ hàng nếu chưa có
    if (!localStorage.getItem('elora_cart')) {
        localStorage.setItem('elora_cart', JSON.stringify([]));
    }
    
    // Khởi tạo wishlist nếu chưa có
    if (!localStorage.getItem('elora_wishlist')) {
        localStorage.setItem('elora_wishlist', JSON.stringify([]));
    }
    
    // Lưu phiên bản
    if (!localStorage.getItem('elora_version')) {
        localStorage.setItem('elora_version', '1.0.0');
    }
})();

// Utility functions
window.eloraUtils = {
    // Format currency
    formatCurrency: (price) => {
        return price.toLocaleString('vi-VN') + '₫';
    },
    
    // Get cart
    getCart: () => {
        return JSON.parse(localStorage.getItem('elora_cart')) || [];
    },
    
    // Update cart
    updateCart: (cart) => {
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        // Dispatch event để các component khác cập nhật
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
    },
    
    // Add to cart
    addToCart: (product) => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        const existingItem = cart.find(item => item.id === product.id);
        
        if (existingItem) {
            existingItem.quantity += product.quantity || 1;
        } else {
            cart.push({
                ...product,
                quantity: product.quantity || 1
            });
        }
        
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        
        return cart;
    },
    
    // Remove from cart
    removeFromCart: (productId) => {
        let cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        cart = cart.filter(item => item.id !== productId);
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        return cart;
    },
    
    // Update quantity
    updateQuantity: (productId, quantity) => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        const item = cart.find(item => item.id === productId);
        
        if (item) {
            if (quantity <= 0) {
                return eloraUtils.removeFromCart(productId);
            }
            item.quantity = quantity;
            localStorage.setItem('elora_cart', JSON.stringify(cart));
            window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        }
        
        return cart;
    },
    
    // Get cart total
    getCartTotal: () => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    },
    
    // Get cart count
    getCartCount: () => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        return cart.reduce((count, item) => count + item.quantity, 0);
    },
    
    // Wishlist functions
    getWishlist: () => {
        return JSON.parse(localStorage.getItem('elora_wishlist')) || [];
    },
    
    addToWishlist: (product) => {
        const wishlist = JSON.parse(localStorage.getItem('elora_wishlist')) || [];
        if (!wishlist.find(item => item.id === product.id)) {
            wishlist.push(product);
            localStorage.setItem('elora_wishlist', JSON.stringify(wishlist));
            window.dispatchEvent(new CustomEvent('wishlistUpdated', { detail: wishlist }));
        }
        return wishlist;
    },
    
    removeFromWishlist: (productId) => {
        let wishlist = JSON.parse(localStorage.getItem('elora_wishlist')) || [];
        wishlist = wishlist.filter(item => item.id !== productId);
        localStorage.setItem('elora_wishlist', JSON.stringify(wishlist));
        window.dispatchEvent(new CustomEvent('wishlistUpdated', { detail: wishlist }));
        return wishlist;
    },
    
    isInWishlist: (productId) => {
        const wishlist = JSON.parse(localStorage.getItem('elora_wishlist')) || [];
        return wishlist.some(item => item.id === productId);
    }
};

// Global event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Update cart notification across all pages
    const updateCartNotification = () => {
        const notifications = document.querySelectorAll('[data-cart-notification]');
        const count = eloraUtils.getCartCount();
        
        notifications.forEach(notification => {
            if (count > 0) {
                notification.classList.add('active');
                if (notification.dataset.showCount === 'true') {
                    notification.textContent = count > 9 ? '9+' : count;
                }
            } else {
                notification.classList.remove('active');
                if (notification.dataset.showCount === 'true') {
                    notification.textContent = '';
                }
            }
        });
    };
    
    // Listen for cart updates
    window.addEventListener('cartUpdated', updateCartNotification);
    
    // Initial update
    updateCartNotification();
});





// CHECK TÀI KHOẢN MUA HÀNG
// ===== ELORA - Main JavaScript =====

// Import auth functions
// Note: In a real project, you'd use modules. For simplicity, we'll just include the script.

// Kiểm tra và khởi tạo cấu trúc dữ liệu
(function() {
    // Khởi tạo giỏ hàng nếu chưa có
    if (!localStorage.getItem('elora_cart')) {
        localStorage.setItem('elora_cart', JSON.stringify([]));
    }
    
    // Khởi tạo wishlist nếu chưa có
    if (!localStorage.getItem('elora_wishlist')) {
        localStorage.setItem('elora_wishlist', JSON.stringify([]));
    }
    
    // Khởi tạo cart notes nếu chưa có
    if (!localStorage.getItem('elora_cart_notes')) {
        localStorage.setItem('elora_cart_notes', '');
    }
    
    // Lưu phiên bản
    if (!localStorage.getItem('elora_version')) {
        localStorage.setItem('elora_version', '1.0.0');
    }
})();

// Utility functions
window.eloraUtils = {
    // Format currency
    formatCurrency: (price) => {
        return price.toLocaleString('vi-VN') + '₫';
    },
    
    // Get cart
    getCart: () => {
        return JSON.parse(localStorage.getItem('elora_cart')) || [];
    },
    
    // Update cart
    updateCart: (cart) => {
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        // Dispatch event để các component khác cập nhật
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
    },
    
    // Add to cart - check authentication first
    addToCart: (product) => {
        // Check if user is logged in
        const currentUser = window.currentUser ? window.currentUser() : null;
        
        if (!currentUser) {
            // Show login required modal
            const event = new CustomEvent('requireAuth');
            window.dispatchEvent(event);
            return false;
        }
        
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        const existingItem = cart.find(item => item.id === product.id && item.volume === product.volume);
        
        if (existingItem) {
            existingItem.quantity += product.quantity || 1;
        } else {
            cart.push({
                ...product,
                quantity: product.quantity || 1
            });
        }
        
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        
        return true;
    },
    
    // Remove from cart
    removeFromCart: (productId, volume) => {
        let cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        cart = cart.filter(item => !(item.id === productId && item.volume === volume));
        localStorage.setItem('elora_cart', JSON.stringify(cart));
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        return cart;
    },
    
    // Update quantity
    updateQuantity: (productId, quantity, volume) => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        const item = cart.find(item => item.id === productId && item.volume === volume);
        
        if (item) {
            if (quantity <= 0) {
                return eloraUtils.removeFromCart(productId, volume);
            }
            item.quantity = quantity;
            localStorage.setItem('elora_cart', JSON.stringify(cart));
            window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
        }
        
        return cart;
    },
    
    // Get cart total
    getCartTotal: () => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    },
    
    // Get cart count
    getCartCount: () => {
        const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
        return cart.reduce((count, item) => count + item.quantity, 0);
    },
    
    // Clear cart
    clearCart: () => {
        localStorage.setItem('elora_cart', JSON.stringify([]));
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: [] }));
    },
    
    // Wishlist functions
    getWishlist: () => {
        return JSON.parse(localStorage.getItem('elora_wishlist')) || [];
    },
    
    addToWishlist: (product) => {
        // Check if user is logged in
        const currentUser = window.currentUser ? window.currentUser() : null;
        
        if (!currentUser) {
            const event = new CustomEvent('requireAuth');
            window.dispatchEvent(event);
            return false;
        }
        
        const wishlist = JSON.parse(localStorage.getItem('elora_wishlist')) || [];
        if (!wishlist.find(item => item.id === product.id)) {
            wishlist.push(product);
            localStorage.setItem('elora_wishlist', JSON.stringify(wishlist));
            window.dispatchEvent(new CustomEvent('wishlistUpdated', { detail: wishlist }));
        }
        return wishlist;
    },
    
    removeFromWishlist: (productId) => {
        let wishlist = JSON.parse(localStorage.getItem('elora_wishlist')) || [];
        wishlist = wishlist.filter(item => item.id !== productId);
        localStorage.setItem('elora_wishlist', JSON.stringify(wishlist));
        window.dispatchEvent(new CustomEvent('wishlistUpdated', { detail: wishlist }));
        return wishlist;
    },
    
    isInWishlist: (productId) => {
        const wishlist = JSON.parse(localStorage.getItem('elora_wishlist')) || [];
        return wishlist.some(item => item.id === productId);
    }
};

// Global event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Update cart notification across all pages
    const updateCartNotification = () => {
        const notifications = document.querySelectorAll('[data-cart-notification], #cartNotification');
        const count = eloraUtils.getCartCount();
        
        notifications.forEach(notification => {
            if (count > 0) {
                notification.classList.add('active');
                if (notification.dataset.showCount === 'true') {
                    notification.textContent = count > 99 ? '99+' : count;
                }
            } else {
                notification.classList.remove('active');
                if (notification.dataset.showCount === 'true') {
                    notification.textContent = '';
                }
            }
        });
    };
    
    // Listen for cart updates
    window.addEventListener('cartUpdated', updateCartNotification);
    
    // Listen for require auth event
    window.addEventListener('requireAuth', () => {
        if (window.showRequireLoginModal) {
            window.showRequireLoginModal();
        }
    });
    
    // Initial update
    updateCartNotification();
});

// Add auth check to product add to cart buttons
document.addEventListener('click', (e) => {
    if (e.target.closest('.add-to-cart-btn') || e.target.closest('[onclick*="addToCart"]')) {
        const currentUser = window.currentUser ? window.currentUser() : null;
        if (!currentUser) {
            e.preventDefault();
            e.stopPropagation();
            if (window.showRequireLoginModal) {
                window.showRequireLoginModal();
            }
        }
    }
});




// TRANG GIỎ HÀNG

// ===== ELORA - Main JavaScript =====

// Kiểm tra và khởi tạo cấu trúc dữ liệu
(function() {
    // Khởi tạo giỏ hàng guest nếu chưa có
    if (!localStorage.getItem('elora_cart_guest')) {
        localStorage.setItem('elora_cart_guest', JSON.stringify([]));
    }
    
    // Khởi tạo wishlist nếu chưa có
    if (!localStorage.getItem('elora_wishlist')) {
        localStorage.setItem('elora_wishlist', JSON.stringify([]));
    }
    
    // Khởi tạo cart notes nếu chưa có
    if (!localStorage.getItem('elora_cart_notes')) {
        localStorage.setItem('elora_cart_notes', '');
    }
    
    // Lưu phiên bản
    if (!localStorage.getItem('elora_version')) {
        localStorage.setItem('elora_version', '1.0.0');
    }
})();

// Utility functions
window.eloraUtils = {
    // Format currency
    formatCurrency: (price) => {
        return price.toLocaleString('vi-VN') + '₫';
    },
    
    // Get cart based on user state
    getCart: () => {
        const currentUser = window.currentUser ? window.currentUser() : null;
        if (currentUser) {
            return JSON.parse(localStorage.getItem(`elora_cart_${currentUser.id}`)) || [];
        } else {
            return JSON.parse(localStorage.getItem('elora_cart_guest')) || [];
        }
    },
    
    // Update cart based on user state
    updateCart: (cart) => {
        const currentUser = window.currentUser ? window.currentUser() : null;
        if (currentUser) {
            localStorage.setItem(`elora_cart_${currentUser.id}`, JSON.stringify(cart));
        } else {
            localStorage.setItem('elora_cart_guest', JSON.stringify(cart));
        }
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
    },
    
    // Add to cart - works for both guest and logged in users
    addToCart: (product) => {
        const cart = eloraUtils.getCart();
        const existingItem = cart.find(item => item.id === product.id && item.volume === product.volume);
        
        if (existingItem) {
            existingItem.quantity += product.quantity || 1;
        } else {
            cart.push({
                ...product,
                quantity: product.quantity || 1
            });
        }
        
        eloraUtils.updateCart(cart);
        return true;
    },
    
    // Remove from cart
    removeFromCart: (productId, volume) => {
        let cart = eloraUtils.getCart();
        cart = cart.filter(item => !(item.id === productId && item.volume === volume));
        eloraUtils.updateCart(cart);
        return cart;
    },
    
    // Update quantity
    updateQuantity: (productId, quantity, volume) => {
        const cart = eloraUtils.getCart();
        const item = cart.find(item => item.id === productId && item.volume === volume);
        
        if (item) {
            if (quantity <= 0) {
                return eloraUtils.removeFromCart(productId, volume);
            }
            item.quantity = quantity;
            eloraUtils.updateCart(cart);
        }
        
        return cart;
    },
    
    // Get cart total
    getCartTotal: () => {
        const cart = eloraUtils.getCart();
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    },
    
    // Get cart count
    getCartCount: () => {
        const cart = eloraUtils.getCart();
        return cart.reduce((count, item) => count + item.quantity, 0);
    },
    
    // Clear cart
    clearCart: () => {
        eloraUtils.updateCart([]);
    },
    
    // Wishlist functions - still require login
    getWishlist: () => {
        const currentUser = window.currentUser ? window.currentUser() : null;
        if (!currentUser) return [];
        return JSON.parse(localStorage.getItem(`elora_wishlist_${currentUser.id}`)) || [];
    },
    
    addToWishlist: (product) => {
        const currentUser = window.currentUser ? window.currentUser() : null;
        if (!currentUser) {
            window.showLoginModal();
            return false;
        }
        
        const wishlist = JSON.parse(localStorage.getItem(`elora_wishlist_${currentUser.id}`)) || [];
        if (!wishlist.find(item => item.id === product.id)) {
            wishlist.push(product);
            localStorage.setItem(`elora_wishlist_${currentUser.id}`, JSON.stringify(wishlist));
            window.dispatchEvent(new CustomEvent('wishlistUpdated', { detail: wishlist }));
        }
        return wishlist;
    }
};

// Global event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Update cart notification across all pages
    const updateCartNotification = () => {
        const notifications = document.querySelectorAll('[data-cart-notification], #cartNotification');
        const count = eloraUtils.getCartCount();
        
        notifications.forEach(notification => {
            if (count > 0) {
                notification.classList.add('active');
                if (notification.dataset.showCount === 'true') {
                    notification.textContent = count > 99 ? '99+' : count;
                }
            } else {
                notification.classList.remove('active');
                if (notification.dataset.showCount === 'true') {
                    notification.textContent = '';
                }
            }
        });
    };
    
    // Listen for cart updates
    window.addEventListener('cartUpdated', updateCartNotification);
    
    // Initial update
    updateCartNotification();
});

function handleCartClick() {
    window.location.href = "../gio-hang/gio-hang.html";
}
