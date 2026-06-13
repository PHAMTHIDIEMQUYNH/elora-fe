// ===== ELORA - XÁC THỰC NGƯỜI DÙNG =====

let currentUser = null;
let pendingCheckout = false;

if (typeof window.showToast !== 'function') {
    window.showToast = (message, type = 'success') => {
        let toastContainer = document.querySelector('.toast-container');
        
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.className = 'toast-container fixed bottom-5 right-5 z-50 flex flex-col gap-2';
            document.body.appendChild(toastContainer);
        }
        
        const toast = document.createElement('div');
        toast.className = `toast-notification ${type} flex items-center gap-2 bg-white rounded-full px-4 py-3 shadow-lg border-l-4 ${type === 'success' ? 'border-green-500' : 'border-red-500'} animate-slideInRight`;
        toast.innerHTML = `
            <span class="material-symbols-outlined ${type === 'success' ? 'text-green-500' : 'text-red-500'}">${type === 'success' ? 'check_circle' : 'error'}</span>
            <span class="text-sm font-medium text-text-soft">${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
            if (toastContainer.children.length === 0) {
                toastContainer.remove();
            }
        }, 3000);
    };
}

const loadUser = () => {
    try {
        const savedUser = localStorage.getItem('elora_user') || sessionStorage.getItem('elora_user');
        if (savedUser) {
            currentUser = JSON.parse(savedUser);
            updateUIBasedOnAuth();
            mergeGuestCartWithUserCart();
        } else {
            updateUIBasedOnAuth();
        }
    } catch (error) {
        console.error('Lỗi khi tải thông tin người dùng:', error);
        updateUIBasedOnAuth();
    }
};

const mergeGuestCartWithUserCart = () => {
    const guestCart = JSON.parse(localStorage.getItem('elora_cart_guest')) || [];
    const userCart = JSON.parse(localStorage.getItem(`elora_cart_${currentUser?.id}`)) || [];
    
    if (guestCart.length > 0) {
        const mergedCart = [...userCart];
        
        guestCart.forEach(guestItem => {
            const existingItem = mergedCart.find(item => 
                item.id === guestItem.id && item.volume === guestItem.volume
            );
            
            if (existingItem) {
                existingItem.quantity += guestItem.quantity;
            } else {
                mergedCart.push(guestItem);
            }
        });
        
        localStorage.setItem(`elora_cart_${currentUser.id}`, JSON.stringify(mergedCart));
        localStorage.removeItem('elora_cart_guest');
        updateCurrentCart(mergedCart);
        
        window.showToast('Đã đồng bộ giỏ hàng của bạn!', 'success');
    } else {
        const cart = JSON.parse(localStorage.getItem(`elora_cart_${currentUser.id}`)) || [];
        updateCurrentCart(cart);
    }
};

const updateCurrentCart = (cart) => {
    if (currentUser) {
        localStorage.setItem(`elora_cart_${currentUser.id}`, JSON.stringify(cart));
    } else {
        localStorage.setItem('elora_cart_guest', JSON.stringify(cart));
    }
    window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cart }));
};

const getCurrentCart = () => {
    if (currentUser) {
        return JSON.parse(localStorage.getItem(`elora_cart_${currentUser.id}`)) || [];
    } else {
        return JSON.parse(localStorage.getItem('elora_cart_guest')) || [];
    }
};

const updateUIBasedOnAuth = () => {
    const userIcon = document.getElementById('userIcon');
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userDropdown = document.getElementById('userDropdown');
    const mobileMenu = document.getElementById('mobileMenu');
    
    if (currentUser) {
        if (userIcon) userIcon.textContent = 'account_circle';
        
        if (userNameDisplay) {
            userNameDisplay.textContent = currentUser.name.split(' ').pop();
            userNameDisplay.onclick = null;
            userNameDisplay.style.cursor = 'default';
        }
        
        if (userDropdown) {
            userDropdown.innerHTML = `
                <div class="py-2">
                    <div class="px-4 py-3 border-b border-primary/30">
                        <p class="text-sm font-medium">${currentUser?.name || 'User'}</p>
                        <p class="text-xs text-text-soft/40">${currentUser?.email || ''}</p>
                    </div>
                    
                    <a href="../theo-doi-don-hang/theo-doi-don-hang.html" class="block px-4 py-3 text-sm hover:bg-primary/20 transition-colors">
                        <span class="material-symbols-outlined text-sm align-middle mr-2">receipt</span>
                        Đơn hàng của tôi
                    </a>
                    <a href="#" class="block px-4 py-3 text-sm hover:bg-primary/20 transition-colors">
                        <span class="material-symbols-outlined text-sm align-middle mr-2">favorite</span>
                        Yêu thích
                    </a>
                    <a href="#" class="block px-4 py-3 text-sm hover:bg-primary/20 transition-colors">
                        <span class="material-symbols-outlined text-sm align-middle mr-2">settings</span>
                        Cài đặt tài khoản
                    </a>
                    
                    <hr class="border-primary/30 my-2">
                    
                    <a href="#" class="block px-4 py-3 text-sm hover:bg-primary/20 transition-colors text-red-500" onclick="logout()">
                        <span class="material-symbols-outlined text-sm align-middle mr-2">logout</span>
                        Đăng xuất
                    </a>
                </div>
            `;
        }
        
        if (mobileMenu) {
            const mobileNav = mobileMenu.querySelector('nav');
            if (mobileNav) {
                const authLinks = mobileNav.querySelectorAll('hr, a[href*="dang-nhap"], a[href*="dang-ky"], a[href*="theo-doi-don-hang"]');
                authLinks.forEach(link => link.remove());
                
                mobileNav.innerHTML += `
                    <hr class="border-primary/30 my-2">
                    <a class="text-sm font-medium uppercase tracking-[0.2em] hover:text-accent transition-colors" href="../theo-doi-don-hang/theo-doi-don-hang.html">
                        <span class="material-symbols-outlined text-sm align-middle mr-2">receipt</span>
                        Đơn hàng của tôi
                    </a>
                    <a class="text-sm font-medium uppercase tracking-[0.2em] hover:text-accent transition-colors text-red-500" href="#" onclick="logout()">
                        <span class="material-symbols-outlined text-sm align-middle mr-2">logout</span>
                        Đăng xuất
                    </a>
                `;
            }
        }
        
        if (pendingCheckout) {
            pendingCheckout = false;
            window.location.href = '../thanh-toan/thanh-toan.html';
        }
    } else {
        if (userIcon) userIcon.textContent = 'account_circle';
        
        if (userNameDisplay) {
            userNameDisplay.textContent = 'Đăng nhập';
            userNameDisplay.onclick = () => window.location.href = '../dang-nhap/dang-nhap.html';
            userNameDisplay.style.cursor = 'pointer';
        }
        
        if (userDropdown) {
            userDropdown.classList.add('hidden');
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const userMenuButton = document.getElementById('userMenuButton');
    const userDropdown = document.getElementById('userDropdown');
    
    if (userMenuButton && userDropdown) {
        userMenuButton.addEventListener('click', (e) => {
            e.stopPropagation();
            if (currentUser) {
                userDropdown.classList.toggle('hidden');
            }
        });
        
        document.addEventListener('click', (e) => {
            if (userDropdown && !userDropdown.classList.contains('hidden')) {
                if (!userMenuButton.contains(e.target) && !userDropdown.contains(e.target)) {
                    userDropdown.classList.add('hidden');
                }
            }
        });
    }
    
    const menuButton = document.getElementById('menuButton');
    const mobileMenu = document.getElementById('mobileMenu');
    
    if (menuButton && mobileMenu) {
        menuButton.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
        });
    }
});

window.logout = () => {
    if (currentUser) {
        const userCart = JSON.parse(localStorage.getItem(`elora_cart_${currentUser.id}`)) || [];
        localStorage.setItem('elora_cart_guest', JSON.stringify(userCart));
    }
    
    currentUser = null;
    localStorage.removeItem('elora_user');
    sessionStorage.removeItem('elora_user');
    
    updateUIBasedOnAuth();
    
    const guestCart = JSON.parse(localStorage.getItem('elora_cart_guest')) || [];
    window.dispatchEvent(new CustomEvent('cartUpdated', { detail: guestCart }));
    
    window.showToast('Đã đăng xuất thành công!', 'success');
    
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) dropdown.classList.add('hidden');
};

window.handleCheckout = () => {
    const cart = getCurrentCart();
    
    if (cart.length === 0) {
        window.showToast('Giỏ hàng trống!', 'error');
        return;
    }
    
    if (!currentUser) {
        sessionStorage.setItem('redirectAfterLogin', window.location.href);
        window.location.href = '../dang-nhap/dang-nhap.html';
    } else {
        window.location.href = '../thanh-toan/thanh-toan.html';
    }
};

window.handleCartClick = () => {
    window.location.href = '../gio-hang/gio-hang.html';
};

if (typeof updateCartNotification !== 'function') {
    const updateCartNotification = () => {
        const cart = getCurrentCart();
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        const notification = document.getElementById('cartNotification');
        
        if (notification) {
            if (totalItems > 0) {
                notification.classList.add('active');
                notification.style.width = totalItems > 9 ? 'auto' : '8px';
                notification.style.height = totalItems > 9 ? 'auto' : '8px';
                notification.style.padding = totalItems > 9 ? '2px 6px' : '0';
                notification.textContent = totalItems > 99 ? '99+' : totalItems;
            } else {
                notification.classList.remove('active');
                notification.textContent = '';
            }
        }
    };
}

window.togglePassword = (inputId) => {
    const input = document.getElementById(inputId);
    if (input) {
        const type = input.type === 'password' ? 'text' : 'password';
        input.type = type;
    }
};

const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

document.addEventListener('DOMContentLoaded', () => {
    loadUser();
    if (typeof updateCartNotification === 'function') {
        updateCartNotification();
    }
    
    window.addEventListener('cartUpdated', () => {
        if (typeof updateCartNotification === 'function') {
            updateCartNotification();
        }
    });
});

window.getCurrentCart = getCurrentCart;
window.updateCurrentCart = updateCurrentCart;
window.currentUser = () => currentUser;