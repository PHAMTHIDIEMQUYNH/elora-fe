const BASE_URL = 'http://localhost:8081/api';
let currentProduct = null;
let selectedVariantId = null;
let selectedStars = 0;
let currentProductId = null;

document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');
    currentProductId = productId;

    if (productId) {
        fetchProductDetail(productId);
        fetchProductReviews(productId);
    } else {
        window.location.href = '../danh-sach-san-pham/danh-sach-san-pham.html';
    }

    setupQuantityControls();
    setupTabSwitcher();
    setupActionButtons();
    setupStarRating();
    addPopupStyles();
});

// Thêm CSS cho popup
function addPopupStyles() {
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
}

// Hàm hiển thị popup thành công
function showSuccessPopup(message, isCart = true) {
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
            ${isCart ? '<p class="subtitle">Sản phẩm đã được thêm vào giỏ hàng</p>' : ''}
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

// Hàm hiển thị thông báo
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

// 1. Gọi API Backend
async function fetchProductDetail(id) {
    try {
        const response = await fetch(`${BASE_URL}/products/${id}`);
        const result = await response.json();
        currentProduct = result.data;
        
        // KIỂM TRA DỮ LIỆU TRONG CONSOLE (F12)
        console.log("Dữ liệu sản phẩm:", currentProduct);
        
        renderProductData(currentProduct);
    } catch (error) {
        console.error("Lỗi fetch chi tiết:", error);
        showNotification("Không thể tải thông tin sản phẩm!", "error");
    }
}

// 2. Đổ dữ liệu vào giao diện
// 2. Đổ dữ liệu vào giao diện
// 2. Đổ dữ liệu vào giao diện
function renderProductData(p) {
    if (!p) return;

    // Hàm an toàn để set text
    const setText = (id, val) => { 
        const elem = document.getElementById(id);
        if (elem) elem.innerText = val; 
    };
    
    // Hàm an toàn để set HTML
    const setHtml = (id, val) => { 
        const elem = document.getElementById(id);
        if (elem) elem.innerHTML = val; 
    };

    // Thông tin cơ bản
    setText('productName', p.name);
    setText('breadcrumb-product', p.name);
    setText('productCategory', p.category?.name || "Mỹ phẩm");
    setText('breadcrumb-category', p.category?.name || "Mỹ phẩm");
    setText('productShortDesc', p.description ? p.description.substring(0, 150) + "..." : "");
    setText('soldCountDisplay', `Đã bán ${p.soldCount || 0}`);
    setHtml('productDescription', p.description || "");
    setHtml('usageContent', p.usageGuide || "Vui lòng xem chi tiết trên bao bì sản phẩm.");
    setHtml('ingredientsContent', "Thành phần chiết xuất từ thiên nhiên, an toàn và lành tính.");
    
    // Giá sản phẩm (sẽ được cập nhật khi chọn biến thể)
    const priceElem = document.getElementById('productPrice');
    if (priceElem) priceElem.innerText = p.price.toLocaleString('vi-VN') + "₫";

    // Xử lý kho tổng (chỉ hiển thị khi không có biến thể)
    const availabilityElem = document.getElementById('productAvailability');
    const stockInfoElem = document.getElementById('stockInfo');
    
    if (availabilityElem && stockInfoElem) {
        const variants = p.productVariants || p.variants || [];
        
        // Nếu có biến thể, kho tổng sẽ được cập nhật khi chọn biến thể
        if (variants.length > 0) {
            // Tạm thời hiển thị dựa trên biến thể đầu tiên
            if (variants[0].stock > 0) {
                availabilityElem.innerHTML = `<span class="w-2 h-2 bg-green-500 rounded-full"></span> CÒN HÀNG`;
                stockInfoElem.innerText = `Còn ${variants[0].stock} sản phẩm`;
            } else {
                availabilityElem.innerHTML = `<span class="w-2 h-2 bg-red-500 rounded-full"></span> HẾT HÀNG`;
                stockInfoElem.innerText = `Hết hàng`;
            }
        } else {
            // Không có biến thể, dùng stock của sản phẩm chính
            if (p.stock > 0) {
                availabilityElem.innerHTML = `<span class="w-2 h-2 bg-green-500 rounded-full"></span> CÒN HÀNG`;
                stockInfoElem.innerText = `Còn ${p.stock} sản phẩm`;
            } else {
                availabilityElem.innerHTML = `<span class="w-2 h-2 bg-red-500 rounded-full"></span> HẾT HÀNG`;
                stockInfoElem.innerText = `Hết hàng`;
            }
        }
    }

    // GALLERY: Đổ ảnh
    const mainImg = document.getElementById('mainProductImage');
    const thumbContainer = document.getElementById('thumbnailContainer');
    
    if (mainImg && thumbContainer) {
        if (p.productImages && p.productImages.length > 0) {
            mainImg.src = p.productImages[0].imageUrl;
            thumbContainer.innerHTML = p.productImages.slice(0, 3).map((img, index) => `
                <div onclick="changeMainImage('${img.imageUrl}')" 
                     class="thumb-img aspect-square rounded-2xl overflow-hidden cursor-pointer border-2 ${index === 0 ? 'border-accent' : 'border-transparent'} hover:border-accent transition-all shadow-sm bg-white">
                    <img src="${img.imageUrl}" class="w-full h-full object-cover" onerror="this.src='../Ảnh sp/Ảnh sp/default.png'">
                </div>
            `).join('');
        } else {
            const fallbackImg = p.id <= 50 
                ? `../Ảnh sp/Ảnh sp/${p.id}-1.png` 
                : `../Ảnh sp/Ảnh sp/${p.id}.png`;
            mainImg.src = fallbackImg;
            thumbContainer.innerHTML = `<div class="thumb-img border-accent aspect-square rounded-2xl overflow-hidden"><img src="${fallbackImg}" class="w-full h-full object-cover" onerror="this.src='../Ảnh sp/Ảnh sp/default.png'"></div>`;
        }
    }

    // --- XỬ LÝ BIẾN THỂ (QUAN TRỌNG) ---
    const vContainer = document.getElementById('volumeOptions');
    const vSection = document.getElementById('variantSection');
    
    const variants = p.productVariants || p.variants || [];
    
    console.log("Danh sách biến thể:", variants); // Debug

    if (vContainer && vSection) {
        if (variants.length > 0) {
            vSection.classList.remove('hidden');
            
            // Render các nút biến thể
            vContainer.innerHTML = variants.map(v => {
                // Xác định class dựa trên stock
                const stockClass = v.stock > 0 ? '' : 'opacity-50 cursor-not-allowed';
                const disabled = v.stock <= 0 ? 'disabled' : '';
                
                return `
                    <button onclick="selectVariant(this, ${v.id}, ${v.price}, ${v.stock})" 
                            class="variant-btn px-6 py-2 rounded-full border border-primary/20 text-[10px] font-bold uppercase tracking-widest transition-all ${stockClass}"
                            data-stock="${v.stock}"
                            ${disabled}>
                        ${v.variantValue} ${v.stock <= 0 ? '(Hết hàng)' : ''}
                    </button>
                `;
            }).join('');
            
            // Chọn biến thể đầu tiên còn hàng làm mặc định
            const firstAvailableVariant = variants.find(v => v.stock > 0) || variants[0];
            if (firstAvailableVariant) {
                selectedVariantId = firstAvailableVariant.id;
                
                // Cập nhật giá và kho cho biến thể được chọn
                if (priceElem) {
                    priceElem.innerText = firstAvailableVariant.price.toLocaleString('vi-VN') + "₫";
                }
                
                if (stockInfoElem && availabilityElem) {
                    if (firstAvailableVariant.stock > 0) {
                        availabilityElem.innerHTML = `<span class="w-2 h-2 bg-green-500 rounded-full"></span> CÒN HÀNG`;
                        stockInfoElem.innerText = `Còn ${firstAvailableVariant.stock} sản phẩm`;
                    } else {
                        availabilityElem.innerHTML = `<span class="w-2 h-2 bg-red-500 rounded-full"></span> HẾT HÀNG`;
                        stockInfoElem.innerText = `Hết hàng`;
                    }
                }
                
                // Highlight nút được chọn sau khi render
                setTimeout(() => {
                    const buttons = document.querySelectorAll('.variant-btn');
                    buttons.forEach(btn => {
                        const btnId = btn.getAttribute('onclick')?.match(/\d+/)?.[0];
                        if (btnId && parseInt(btnId) === firstAvailableVariant.id) {
                            btn.classList.add('bg-[#fbcfe8]', 'border-accent', 'text-accent');
                        }
                    });
                }, 100);
            }
        } else {
            vSection.classList.add('hidden');
        }
    }

    // --- XỬ LÝ ĐIỂM ĐÁNH GIÁ TRUNG BÌNH ---
    const ratingContainer = document.getElementById('productRating');
    const ratingValueElem = document.getElementById('averageRatingValue');
    const reviewCountElem = document.getElementById('reviewCount');

    if (ratingContainer && ratingValueElem && reviewCountElem) {
        let ratingHtml = '';
        let avgRating = 0;

        if (p.reviews && p.reviews.length > 0) {
            const totalPoints = p.reviews.reduce((sum, r) => sum + r.rating, 0);
            avgRating = totalPoints / p.reviews.length;
            
            ratingValueElem.innerText = avgRating.toFixed(1);
            reviewCountElem.innerText = `(${p.reviews.length} đánh giá)`;

            const roundedRating = Math.round(avgRating * 2) / 2;
            for (let i = 1; i <= 5; i++) {
                if (i <= roundedRating) {
                    ratingHtml += '<span class="material-symbols-outlined text-sm fill-1 text-accent">star</span>';
                } else if (i - 0.5 === roundedRating) {
                    ratingHtml += '<span class="material-symbols-outlined text-sm text-accent">star_half</span>';
                } else {
                    ratingHtml += '<span class="material-symbols-outlined text-sm text-gray-300">star</span>';
                }
            }
        } else {
            ratingValueElem.innerText = "0.0";
            reviewCountElem.innerText = "(0 đánh giá)";
            ratingHtml = '<span class="material-symbols-outlined text-sm text-gray-300">star</span>'.repeat(5);
        }

        ratingContainer.innerHTML = ratingHtml;
    }
}

// Logic chọn biến thể
// Logic chọn biến thể
window.selectVariant = function(btn, id, price, stock) {
    // Kiểm tra nếu hết hàng thì không cho chọn
    if (stock <= 0) {
        showNotification("Sản phẩm này đã hết hàng!", "warning");
        return;
    }
    
    selectedVariantId = id;
    
    // Bỏ chọn tất cả các nút khác
    document.querySelectorAll('.variant-btn').forEach(b => {
        b.classList.remove('bg-[#fbcfe8]', 'border-accent', 'text-accent');
    });
    
    // Active nút hiện tại
    btn.classList.add('bg-[#fbcfe8]', 'border-accent', 'text-accent');
    
    // Cập nhật giá và kho
    const priceElem = document.getElementById('productPrice');
    const stockInfoElem = document.getElementById('stockInfo');
    const availabilityElem = document.getElementById('productAvailability');
    
    if (priceElem) {
        priceElem.innerText = price.toLocaleString('vi-VN') + "₫";
    }
    
    if (stockInfoElem) {
        stockInfoElem.innerText = `Còn ${stock} sản phẩm`;
    }
    
    // Cập nhật stock status
    if (availabilityElem) {
        if (stock > 0) {
            availabilityElem.innerHTML = `<span class="w-2 h-2 bg-green-500 rounded-full"></span> CÒN HÀNG`;
        } else {
            availabilityElem.innerHTML = `<span class="w-2 h-2 bg-red-500 rounded-full"></span> HẾT HÀNG`;
        }
    }
};

// Đổi ảnh chính
window.changeMainImage = (url) => {
    document.getElementById('mainProductImage').src = url;
    
    // Highlight viền ảnh nhỏ đang chọn
    document.querySelectorAll('.thumb-img').forEach(div => {
        const img = div.querySelector('img');
        if(img && img.src.includes(url)) {
            div.classList.add('border-accent');
        } else {
            div.classList.remove('border-accent');
        }
    });
};

// Chuyển Tab
function setupTabSwitcher() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active', 'border-accent', 'border-b-2'));
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
            btn.classList.add('active', 'border-accent', 'border-b-2');
            const targetId = btn.dataset.tab + 'Tab';
            if (document.getElementById(targetId)) {
                document.getElementById(targetId).classList.remove('hidden');
            }
            
            if (btn.dataset.tab === 'reviews' && currentProductId) {
                fetchProductReviews(currentProductId);
            }
        };
    });
}

// --- TÍNH NĂNG ĐÁNH GIÁ ---
async function fetchProductReviews(productId) {
    try {
        const response = await fetch(`${BASE_URL}/reviews/product/${productId}`);
        const result = await response.json();
        const reviews = result.data;
        const reviewsList = document.getElementById('reviewsList');
        
        if (!reviews || reviews.length === 0) {
            reviewsList.innerHTML = `<div class="italic text-text-soft/40 py-10">Sản phẩm chưa có đánh giá nào.</div>`;
            
            // Cập nhật điểm về 0
            const ratingValueElem = document.getElementById('averageRatingValue');
            const reviewCountElem = document.getElementById('reviewCount');
            const ratingContainer = document.getElementById('productRating');
            
            if (ratingValueElem) ratingValueElem.innerText = "0.0";
            if (reviewCountElem) reviewCountElem.innerText = "(0 đánh giá)";
            if (ratingContainer) ratingContainer.innerHTML = '<span class="material-symbols-outlined text-sm text-gray-300">star</span>'.repeat(5);
            return;
        }

        // Tính điểm trung bình
        const totalPoints = reviews.reduce((sum, r) => sum + r.rating, 0);
        const avgRating = totalPoints / reviews.length;
        const roundedRating = Math.round(avgRating * 2) / 2;
        
        // Cập nhật điểm số
        const ratingValueElem = document.getElementById('averageRatingValue');
        const reviewCountElem = document.getElementById('reviewCount');
        const ratingContainer = document.getElementById('productRating');
        
        if (ratingValueElem) ratingValueElem.innerText = avgRating.toFixed(1);
        if (reviewCountElem) reviewCountElem.innerText = `(${reviews.length} đánh giá)`;
        
        // Vẽ sao
        if (ratingContainer) {
            let starsHtml = '';
            for (let i = 1; i <= 5; i++) {
                if (i <= roundedRating) {
                    starsHtml += '<span class="material-symbols-outlined text-sm fill-1 text-accent">star</span>';
                } else if (i - 0.5 === roundedRating) {
                    starsHtml += '<span class="material-symbols-outlined text-sm text-accent">star_half</span>';
                } else {
                    starsHtml += '<span class="material-symbols-outlined text-sm text-gray-300">star</span>';
                }
            }
            ratingContainer.innerHTML = starsHtml;
        }

        // Hiển thị danh sách đánh giá
        reviewsList.innerHTML = reviews.map(rev => {
            // Tạo sao hiển thị cho từng review
            let stars = '';
            for (let i = 0; i < 5; i++) {
                stars += i < rev.rating 
                    ? '<span class="material-symbols-outlined text-sm fill-1 text-accent">star</span>' 
                    : '<span class="material-symbols-outlined text-sm text-gray-300">star</span>';
            }
            
            // Format ngày tháng
            const date = new Date(rev.createdAt);
            const dateStr = `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
            
            return `
                <div class="review-item border-b border-primary/10 py-6 text-left animate-fadeIn">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <h4 class="font-bold text-sm text-text-soft uppercase tracking-wider">${rev.userName || rev.fullName || rev.username || 'Người dùng Elora'}</h4>
                            <div class="flex text-accent mt-1 gap-0.5">${stars}</div>
                        </div>
                        <span class="text-[10px] text-text-soft/30 font-medium">${dateStr}</span>
                    </div>
                    ${rev.title ? `<p class="text-sm font-semibold text-text-soft/80 mt-2">${rev.title}</p>` : ''}
                    <p class="text-sm text-text-soft/60 leading-relaxed mt-1">${rev.content || ''}</p>
                </div>
            `;
        }).join('');
    } catch (error) { 
        console.error(error);
        document.getElementById('reviewsList').innerHTML = `<div class="italic text-text-soft/40 py-10">Không thể tải đánh giá.</div>`;
    }
}

window.handleWriteReview = () => {
    const token = localStorage.getItem('token');
    if (!token) {
        document.getElementById('loginPromptPopup').classList.remove('hidden');
    } else {
        // Reset form
        document.getElementById('reviewContent').value = '';
        selectedStars = 0;
        updateStarsUI(0);
        
        document.getElementById('writeReviewModal').classList.remove('hidden');
    }
};

window.closeReviewModal = () => {
    document.getElementById('writeReviewModal').classList.add('hidden');
};

// Thiết lập chọn sao
function setupStarRating() {
    const stars = document.querySelectorAll('#starRatingSelect span');
    if (stars.length === 0) return;
    
    stars.forEach(star => {
        star.addEventListener('click', function() {
            selectedStars = parseInt(this.dataset.val);
            updateStarsUI(selectedStars);
        });
        
        star.addEventListener('mouseover', function() {
            const val = parseInt(this.dataset.val);
            updateStarsUI(val, true);
        });
        
        star.addEventListener('mouseout', function() {
            updateStarsUI(selectedStars);
        });
    });
}

function updateStarsUI(val, isHover = false) {
    const stars = document.querySelectorAll('#starRatingSelect span');
    stars.forEach(star => {
        const starVal = parseInt(star.dataset.val);
        if (starVal <= val) {
            star.classList.add('text-accent', 'fill-1');
            star.classList.remove('text-gray-300');
        } else {
            star.classList.remove('text-accent', 'fill-1');
            star.classList.add('text-gray-300');
        }
    });
}

// Gửi đánh giá
window.submitReview = async function() {
    const content = document.getElementById('reviewContent').value;
    
    // Lấy userId từ nhiều nguồn
    let userId = localStorage.getItem('userId');
    if (!userId) {
        const savedUser = localStorage.getItem('elora_user');
        if (savedUser) {
            const user = JSON.parse(savedUser);
            userId = user.id;
        }
    }
    
    const token = localStorage.getItem('token');

    if (selectedStars === 0) {
        showNotification("Bạn vui lòng chọn số sao nhé!", "warning");
        return;
    }
    
    if (!content.trim()) {
        showNotification("Bạn vui lòng nhập nội dung đánh giá!", "warning");
        return;
    }

    const body = {
        userId: parseInt(userId),
        productId: parseInt(currentProductId),
        rating: selectedStars,
        title: "",
        content: content
    };

    try {
        const response = await fetch(`${BASE_URL}/reviews/add`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(body)
        });

        const result = await response.json();
        
        if (result.status === 200) {
            showNotification("Cảm ơn bạn đã gửi đánh giá!", "success");
            closeReviewModal();
            
            // Đợi 1 chút rồi fetch lại đánh giá và cập nhật số sao
            setTimeout(async () => {
                // 1. Fetch lại danh sách đánh giá mới
                await fetchProductReviews(currentProductId);
                
                // 2. Fetch lại thông tin sản phẩm để cập nhật số sao trung bình
                await fetchProductDetail(currentProductId);
                
                // 3. Chuyển sang tab đánh giá
                const reviewsTab = document.querySelector('[data-tab="reviews"]');
                if (reviewsTab) {
                    reviewsTab.click();
                }
            }, 500);
        } else {
            showNotification(result.message || "Có lỗi xảy ra!", "error");
        }
    } catch (e) { 
        console.error(e);
        showNotification("Lỗi kết nối đến server!", "error");
    }
};

// Tăng giảm số lượng
function setupQuantityControls() {
    const input = document.getElementById('quantityInput');
    if (!input) return;
    
    document.getElementById('increaseQty').onclick = () => {
        input.value = parseInt(input.value) + 1;
    };
    
    document.getElementById('decreaseQty').onclick = () => {
        if (input.value > 1) input.value = parseInt(input.value) - 1;
    };
    
    input.addEventListener('change', function() {
        if (this.value < 1) this.value = 1;
    });
}

// Đóng popup login
window.closeLoginPopup = () => { 
    document.getElementById('loginPromptPopup').classList.add('hidden'); 
};

// Mua hàng
function setupActionButtons() {
    const addBtn = document.getElementById('addToCartBtn');
    const buyBtn = document.getElementById('buyNowBtn');
    if(addBtn) addBtn.onclick = () => processPurchase(false);
    if(buyBtn) buyBtn.onclick = () => processPurchase(true);
}

async function processPurchase(isBuyNow) {
    const token = localStorage.getItem('token');
    
    // Lấy userId từ nhiều nguồn
    let userId = localStorage.getItem('userId');
    if (!userId) {
        const savedUser = localStorage.getItem('elora_user');
        if (savedUser) {
            const user = JSON.parse(savedUser);
            userId = user.id;
        }
    }
    
    const qty = parseInt(document.getElementById('quantityInput').value);

    if (!token || !userId) {
        document.getElementById('loginPromptPopup').classList.remove('hidden');
        return;
    }

    const variants = currentProduct.productVariants || currentProduct.variants || [];
    if (variants.length > 0 && !selectedVariantId) {
        showNotification("Bạn ơi, chọn dung tích trước nhé!", "warning");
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
                userId: parseInt(userId), 
                productId: currentProduct.id, 
                variantId: selectedVariantId, 
                quantity: qty 
            })
        });
        
        if (response.status === 403) {
            showNotification("Phiên đăng nhập hết hạn!", "error");
            setTimeout(() => {
                window.location.href = '../auth/dang-nhap.html';
            }, 1500);
            return;
        }
        
        const result = await response.json();
        if (result.status === 200) {
            if (isBuyNow) {
                window.location.href = '../gio-hang/gio-hang.html';
            } else {
                showSuccessPopup("Đã thêm vào giỏ hàng thành công!");
                
                if (document.getElementById('cartNotification')) {
                    document.getElementById('cartNotification').classList.remove('hidden');
                }
            }
        } else {
            showNotification(result.message || "Có lỗi xảy ra!", "error");
        }
    } catch (e) { 
        console.error(e);
        showNotification("Lỗi kết nối đến server!", "error");
    }
}