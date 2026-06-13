// ===== ELORA - Liên Hệ JavaScript =====

// Initialize AOS
document.addEventListener('DOMContentLoaded', () => {
    AOS.init({
        duration: 800,
        once: true,
        offset: 100,
        easing: 'ease-in-out'
    });
    
    initMap();
    initMiniMap();
    initFAQ();
    initContactForm();
    initMobileMenu();
    initBackToTop();
});

// Initialize main map - Hà Nội
let map;
let miniMap;

const initMap = () => {
    const mapElement = document.getElementById('map');
    if (!mapElement) return;
    
    // Set up map - Center at Hà Nội
    map = L.map('map').setView([20.9710, 105.7780], 13);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    // Add markers for stores in Hà Nội
    const stores = [
        { lat: 20.9710, lng: 105.7780, name: 'ELORA Hà Đông', address: '123 Văn Quán, P. Hà Đông' },
        { lat: 21.0325, lng: 105.8135, name: 'ELORA Hoàn Kiếm', address: '456 Tràng Tiền, P. Tràng Tiền' },
        { lat: 21.0436, lng: 105.8218, name: 'ELORA Đống Đa', address: '789 Tây Sơn, P. Quang Trung' },
        { lat: 21.0196, lng: 105.8342, name: 'ELORA Hai Bà Trưng', address: '321 Bạch Mai, P. Bạch Mai' },
        { lat: 21.0482, lng: 105.7995, name: 'ELORA Tây Hồ', address: '654 Lạc Long Quân, P. Nhật Tân' }
    ];
    
    stores.forEach(store => {
        const marker = L.marker([store.lat, store.lng], {
            icon: L.divIcon({
                className: 'custom-marker',
                html: '<div class="marker-inner"></div>',
                iconSize: [20, 20]
            })
        }).addTo(map);
        
        marker.bindPopup(`
            <strong>${store.name}</strong><br>
            ${store.address}
        `);
    });
};

// Initialize mini map for store selection - Hà Nội
const initMiniMap = () => {
    const miniMapElement = document.getElementById('miniMap');
    if (!miniMapElement) return;
    
    miniMap = L.map('miniMap').setView([20.9710, 105.7780], 12);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(miniMap);
    
    // Add markers for all stores in Hà Nội
    const stores = [
        { lat: 20.9710, lng: 105.7780, name: 'ELORA Hà Đông', element: document.querySelector('.store-item:first-child') },
        { lat: 21.0325, lng: 105.8135, name: 'ELORA Hoàn Kiếm', element: document.querySelectorAll('.store-item')[1] },
        { lat: 21.0436, lng: 105.8218, name: 'ELORA Đống Đa', element: document.querySelectorAll('.store-item')[2] },
        { lat: 21.0196, lng: 105.8342, name: 'ELORA Hai Bà Trưng', element: document.querySelectorAll('.store-item')[3] },
        { lat: 21.0482, lng: 105.7995, name: 'ELORA Tây Hồ', element: document.querySelectorAll('.store-item')[4] }
    ];
    
    stores.forEach((store, index) => {
        const marker = L.marker([store.lat, store.lng], {
            icon: L.divIcon({
                className: `custom-marker ${index === 0 ? 'active' : ''}`,
                html: '<div class="marker-inner"></div>',
                iconSize: index === 0 ? [24, 24] : [20, 20]
            })
        }).addTo(miniMap);
        
        marker.bindPopup(store.name);
        
        // Store marker reference
        store.marker = marker;
    });
    
    // Handle store item click
    document.querySelectorAll('.store-item').forEach((item, index) => {
        item.addEventListener('click', () => {
            // Remove active class from all items
            document.querySelectorAll('.store-item').forEach(i => i.classList.remove('active'));
            
            // Add active class to clicked item
            item.classList.add('active');
            
            // Get coordinates
            const lat = parseFloat(item.dataset.lat);
            const lng = parseFloat(item.dataset.lng);
            
            // Fly to location
            miniMap.flyTo([lat, lng], 15);
            
            // Update marker styles
            stores.forEach((store, i) => {
                if (store.marker) {
                    const icon = L.divIcon({
                        className: `custom-marker ${i === index ? 'active' : ''}`,
                        html: '<div class="marker-inner"></div>',
                        iconSize: i === index ? [24, 24] : [20, 20]
                    });
                    store.marker.setIcon(icon);
                }
            });
        });
    });
};

// Center map function for contact card
window.centerMap = (lat, lng) => {
    if (map) {
        map.flyTo([lat, lng], 15);
    }
};

// Initialize FAQ accordion
const initFAQ = () => {
    document.querySelectorAll('.faq-question').forEach(question => {
        question.addEventListener('click', () => {
            const answer = question.nextElementSibling;
            const isActive = question.classList.contains('active');
            
            // Close all FAQs
            document.querySelectorAll('.faq-question').forEach(q => {
                q.classList.remove('active');
                q.nextElementSibling.classList.add('hidden');
            });
            
            // Open current FAQ if it wasn't active
            if (!isActive) {
                question.classList.add('active');
                answer.classList.remove('hidden');
            }
        });
    });
};

// Initialize contact form
const initContactForm = () => {
    const form = document.getElementById('contactForm');
    if (!form) return;
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Validate form
        if (!validateForm()) {
            showToast('Vui lòng điền đầy đủ thông tin bắt buộc', 'error');
            return;
        }
        
        // Show loading state
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="loading-spinner"></span> ĐANG GỬI...';
        
        // Simulate API call
        setTimeout(() => {
            // Hide loading
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
            
            // Show success modal
            showSuccessModal();
            
            // Reset form
            form.reset();
        }, 1500);
    });
};

// Validate form
const validateForm = () => {
    const requiredFields = ['fullName', 'email', 'subject', 'message'];
    let isValid = true;
    
    requiredFields.forEach(field => {
        const input = document.getElementById(field);
        if (!input.value.trim()) {
            input.classList.add('invalid');
            isValid = false;
        } else {
            input.classList.remove('invalid');
        }
    });
    
    // Validate email
    const email = document.getElementById('email');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email.value && !emailRegex.test(email.value)) {
        email.classList.add('invalid');
        isValid = false;
    }
    
    return isValid;
};

// Show success modal
const showSuccessModal = () => {
    document.getElementById('successModal').classList.add('active');
};

// Close success modal
window.closeSuccessModal = () => {
    document.getElementById('successModal').classList.remove('active');
};

// Show toast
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

// Initialize mobile menu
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

// Initialize back to top button
const initBackToTop = () => {
    const backToTop = document.createElement('button');
    backToTop.className = 'back-to-top';
    backToTop.innerHTML = '<span class="material-symbols-outlined">arrow_upward</span>';
    document.body.appendChild(backToTop);
    
    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
            backToTop.classList.add('show');
        } else {
            backToTop.classList.remove('show');
        }
    });
    
    backToTop.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
};

// Update cart notification
const updateCartNotification = () => {
    const notification = document.querySelector('[data-cart-notification]');
    const cart = JSON.parse(localStorage.getItem('elora_cart')) || [];
    const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    
    if (notification) {
        if (totalItems > 0) {
            notification.classList.add('active');
            if (totalItems > 99) {
                notification.textContent = '99+';
            } else {
                notification.textContent = totalItems;
            }
        } else {
            notification.classList.remove('active');
            notification.textContent = '';
        }
    }
};

// Listen for cart updates
window.addEventListener('cartUpdated', updateCartNotification);

// Initialize newsletter form
const newsletterForm = document.getElementById('newsletterForm');
if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = newsletterForm.querySelector('input[type="email"]').value;
        
        // Simulate API call
        showToast('Đăng ký nhận tin thành công!', 'success');
        newsletterForm.reset();
    });
}

// Lazy loading images
const lazyImages = document.querySelectorAll('img[data-src]');
const imageObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
            imageObserver.unobserve(img);
        }
    });
});

lazyImages.forEach(img => imageObserver.observe(img));

// Handle map resize on window resize
window.addEventListener('resize', () => {
    if (map) {
        setTimeout(() => {
            map.invalidateSize();
        }, 100);
    }
    if (miniMap) {
        setTimeout(() => {
            miniMap.invalidateSize();
        }, 100);
    }
});

// Add smooth scroll for anchor links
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

// Initial update
updateCartNotification();