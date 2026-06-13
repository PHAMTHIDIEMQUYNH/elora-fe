// ===== ELORA - Quản lý sản phẩm (Admin) =====

const ADMIN_API = 'http://localhost:8081/api/admin';
const token = localStorage.getItem('token');

// State
let allProducts = [];
let filteredProducts = [];
let allCategories = [];
let allBrands = [];
let currentPage = 1;
const itemsPerPage = 8;
let currentCategoryFilter = 'all';
let currentStatusFilter = 'all';
let currentKeyword = '';
let editingProductId = null;

// Variant & Image state
let variantList = [];
let productImages = [];
let deletedImages = [];
let deletedVariants = [];
let addVariantList = [];
let addImageList = [];

// ============================================
// VARIANT SUGGESTIONS
// ============================================

const VARIANT_SUGGESTIONS = {
    "Dung tích": [
        "10ml", "15ml", "20ml", "30ml", "50ml", 
        "75ml", "100ml", "125ml", "150ml", "200ml", 
        "250ml", "300ml", "400ml", "500ml"
    ],
    "Khối lượng": ["5g", "10g", "20g", "50g", "100g", "200g", "500g", "1kg"],
    "Kích cỡ": ["S", "M", "L", "XL", "XXL", "Free Size"],
    "Màu sắc": ["Đen", "Trắng", "Đỏ", "Hồng", "Xanh", "Vàng", "Nâu", "Be", "Xám", "Tím"],
    "Hương thơm": ["Hoa hồng", "Oải hương", "Vanilla", "Trà xanh", "Cam chanh", "Sakura", "Bạc hà"],
    "Loại da": ["Da khô", "Da dầu", "Da hỗn hợp", "Da thường", "Da nhạy cảm", "Da mụn"],
    "Độ che phủ": ["Nhẹ", "Trung bình", "Cao", "Siêu cao"],
    "Kết cấu": ["Kem", "Gel", "Sữa", "Nước", "Dầu", "Bột"]
};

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

// Product APIs
const fetchAllProducts = async () => {
    try {
        const result = await apiFetch(`${ADMIN_API}/products/all`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy sản phẩm:', error);
        return [];
    }
};

const fetchAllCategories = async () => {
    try {
        const result = await apiFetch(`${ADMIN_API}/categories/all`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy danh mục:', error);
        return [];
    }
};

const fetchAllBrands = async () => {
    try {
        const result = await apiFetch(`${ADMIN_API}/brands/all`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy thương hiệu:', error);
        return [];
    }
};

const addProductAPI = async (productData) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/products/add`, {
            method: 'POST',
            body: JSON.stringify(productData)
        });
        return result;
    } catch (error) {
        console.error('Lỗi thêm sản phẩm:', error);
        throw error;
    }
};

const updateProductAPI = async (productId, productData) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/products/update/${productId}`, {
            method: 'PUT',
            body: JSON.stringify(productData)
        });
        return result;
    } catch (error) {
        console.error('Lỗi cập nhật sản phẩm:', error);
        throw error;
    }
};

const toggleProductStatusAPI = async (productId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/products/toggle/${productId}`, {
            method: 'PATCH'
        });
        return result;
    } catch (error) {
        console.error('Lỗi cập nhật trạng thái:', error);
        throw error;
    }
};

// Variant APIs
const fetchProductVariants = async (productId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/products/${productId}/variants`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy biến thể:', error);
        return [];
    }
};

const addVariantAPI = async (productId, variantData) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/products/${productId}/variants/add`, {
            method: 'POST',
            body: JSON.stringify(variantData)
        });
        return result;
    } catch (error) {
        console.error('Lỗi thêm biến thể:', error);
        throw error;
    }
};

const updateVariantAPI = async (variantId, variantData) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/variants/update/${variantId}`, {
            method: 'PUT',
            body: JSON.stringify(variantData)
        });
        return result;
    } catch (error) {
        console.error('Lỗi cập nhật biến thể:', error);
        throw error;
    }
};

const deleteVariantAPI = async (variantId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/variants/delete/${variantId}`, {
            method: 'DELETE'
        });
        return result;
    } catch (error) {
        console.error('Lỗi xóa biến thể:', error);
        throw error;
    }
};

// Image APIs
const fetchProductImages = async (productId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/products/${productId}/images`);
        return result.data || [];
    } catch (error) {
        console.error('Lỗi lấy ảnh sản phẩm:', error);
        return [];
    }
};

const uploadImageAPI = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    try {
        const response = await fetch(`${ADMIN_API}/upload/image`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        const result = await response.json();
        return result.data;
    } catch (error) {
        console.error('Lỗi upload ảnh:', error);
        throw error;
    }
};

const addProductImageAPI = async (productId, imageUrl, isMain) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/products/${productId}/images/add`, {
            method: 'POST',
            body: JSON.stringify({ imageUrl, isMain })
        });
        return result;
    } catch (error) {
        console.error('Lỗi thêm ảnh:', error);
        throw error;
    }
};

const deleteProductImageAPI = async (imageId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/images/delete/${imageId}`, {
            method: 'DELETE'
        });
        return result;
    } catch (error) {
        console.error('Lỗi xóa ảnh:', error);
        throw error;
    }
};

const setMainImageAPI = async (imageId) => {
    try {
        const result = await apiFetch(`${ADMIN_API}/images/set-main/${imageId}`, {
            method: 'PATCH'
        });
        return result;
    } catch (error) {
        console.error('Lỗi đặt ảnh chính:', error);
        throw error;
    }
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

const getCategoryName = (product) => {
    if (product.category && product.category.name) return product.category.name;
    const category = allCategories.find(c => c.id === product.categoryId);
    return category ? category.name : 'Khác';
};

const getCategoryId = (product) => {
    if (product.category && product.category.id) return product.category.id;
    return product.categoryId || null;
};

const getBrandName = (product) => {
    if (product.brand && product.brand.name) return product.brand.name;
    const brand = allBrands.find(b => b.id === product.brandId);
    return brand ? brand.name : 'Khác';
};

const formatPrice = (price) => {
    return (price || 0).toLocaleString() + '₫';
};

// HÀM SỬA ĐƯỜNG DẪN ẢNH
const fixImageUrl = (url) => {
    if (!url) return url;
    let fixedUrl = url;
    
    if (fixedUrl.startsWith('../') && !fixedUrl.startsWith('../../')) {
        fixedUrl = '../' + fixedUrl;
    }
    
    if (fixedUrl.includes('Ảnh sp')) {
        fixedUrl = fixedUrl.replace(/Ảnh sp/g, encodeURIComponent("Ảnh sp"));
    }
    
    return fixedUrl;
};

// HÀM LẤY ẢNH SẢN PHẨM
const getProductImage = (product) => {
    let rawUrl = '';

    if (product.productImages && product.productImages.length > 0) {
        const mainImg = product.productImages.find(img => img.isMain);
        rawUrl = mainImg ? mainImg.imageUrl : product.productImages[0].imageUrl;
    } else if (product.images && product.images.length > 0) {
        const mainImg = product.images.find(img => img.isMain);
        rawUrl = mainImg ? mainImg.imageUrl : product.images[0].imageUrl;
    }

    if (rawUrl) {
        return fixImageUrl(rawUrl);
    }

    const id = product.id;
    const fileName = (id <= 50) ? `${id}-1.png` : `${id}.png`;
    const folder = encodeURIComponent("Ảnh sp");
    return `../../${folder}/${folder}/${fileName}`;
};

// ============================================
// FILTER & SEARCH
// ============================================

const applyFilters = () => {
    let result = [...allProducts];
    
    if (currentCategoryFilter !== 'all') {
        result = result.filter(p => getCategoryId(p) === parseInt(currentCategoryFilter));
    }
    
    if (currentStatusFilter !== 'all') {
        const isActive = currentStatusFilter === 'active';
        result = result.filter(p => p.isActive === isActive);
    }
    
    if (currentKeyword) {
        const keyword = currentKeyword.toLowerCase();
        result = result.filter(p => 
            p.name?.toLowerCase().includes(keyword) ||
            p.sku?.toLowerCase().includes(keyword)
        );
    }
    
    filteredProducts = result;
    currentPage = 1;
    renderProducts();
};

// ============================================
// RENDER FUNCTIONS
// ============================================

const renderProducts = () => {
    const tbody = document.getElementById('productTableBody');
    if (!tbody) return;

    if (filteredProducts.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-text-soft/60">Không có sản phẩm nào</td></tr>`;
        renderPagination(0);
        return;
    }

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedProducts = filteredProducts.slice(start, end);

    tbody.innerHTML = paginatedProducts.map(product => {
        const categoryName = getCategoryName(product);
        const statusClass = product.isActive ? 'active' : 'hidden';
        const statusText = product.isActive ? 'Đang bán' : 'Ẩn';
        const imgUrl = getProductImage(product);
        
        return `
            <tr>
                <td>
                    <img src="${imgUrl}" 
                         alt="${product.name}" 
                         style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px;"
                         onerror="this.src='https://placehold.co/50x50/f8bbd0/5d4037?text=No+Image'">
                </td>
                <td>
                    <strong>${product.name}</strong><br>
                    <small style="color:#999;">${product.sku || ''}</small>
                </td>
                <td>${categoryName}</td>
                <td style="color:#f8bbd0; font-weight:500;">${formatPrice(product.price)}</td>
                <td>${product.stock}</td>
                <td>${product.soldCount || 0}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    <div class="action-buttons">
                        <button type="button" class="action-btn" onclick="viewProduct(${product.id})" title="Xem chi tiết">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button type="button" class="action-btn" onclick="openEditModal(${product.id})" title="Chỉnh sửa">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="action-btn" onclick="toggleProductStatus(${product.id})" title="${product.isActive ? 'Ẩn sản phẩm' : 'Hiện sản phẩm'}">
                            <i class="fas ${product.isActive ? 'fa-eye-slash' : 'fa-eye'}"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    renderPagination(filteredProducts.length);
};

const renderPagination = (totalItems) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const pagination = document.getElementById('pagination');
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }

    let html = '';
    html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="changePage(${currentPage - 1})">
        <i class="fas fa-chevron-left"></i>
    </button>`;

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            html += `<span class="page-btn" style="border: none; background: transparent;">...</span>`;
        }
    }

    html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="changePage(${currentPage + 1})">
        <i class="fas fa-chevron-right"></i>
    </button>`;

    pagination.innerHTML = html;
};

window.changePage = (page) => {
    currentPage = page;
    renderProducts();
};

// ============================================
// RENDER VARIANT LIST (Edit Modal)
// ============================================

const renderVariantList = () => {
    const container = document.getElementById('variantList');
    if (!container) return;
    
    if (variantList.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-500 py-3">Chưa có biến thể nào</p>';
        return;
    }
    
    container.innerHTML = variantList.map((variant, index) => `
        <div class="variant-item" style="border-bottom: 1px solid #f0e0d8; padding: 10px 0;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <strong>${variant.variantName}: ${variant.variantValue}</strong>
                    <div style="font-size: 12px; color: #999;">
                        Giá: ${formatPrice(variant.price)} | Kho: ${variant.stock} | SKU: ${variant.sku || '---'}
                    </div>
                </div>
                <div>
                    <button type="button" class="action-btn" onclick="editVariant(${index})" title="Sửa">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button type="button" class="action-btn" onclick="deleteVariant(${index})" title="Xóa">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
};

// ============================================
// RENDER IMAGE GALLERY (Edit Modal)
// ============================================

const renderImageGallery = () => {
    const container = document.getElementById('imageGallery');
    if (!container) return;
    
    if (productImages.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-500 py-3">Chưa có ảnh nào</p>';
        return;
    }
    
    container.innerHTML = productImages.map((img, index) => {
        let displayUrl = fixImageUrl(img.imageUrl);
        
        return `
            <div class="image-item" style="position: relative; display: inline-block; margin: 5px;">
                <img src="${displayUrl}" alt="Product image" 
                     style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px; border: ${img.isMain ? '3px solid #f8bbd0' : '1px solid #ddd'}"
                     onerror="this.src='https://placehold.co/80x80/f8bbd0/5d4037?text=No+Image'">
                ${img.isMain ? '<span style="position: absolute; top: 0; right: 0; background: #f8bbd0; color: white; font-size: 10px; padding: 2px 5px; border-radius: 0 8px 0 8px;">Chính</span>' : ''}
                <div style="position: absolute; bottom: 5px; left: 0; right: 0; text-align: center;">
                    ${!img.isMain ? `<button type="button" onclick="setMainImage(${index})" style="background: rgba(0,0,0,0.6); color: white; border: none; border-radius: 4px; font-size: 10px; padding: 2px 5px;">Đặt chính</button>` : ''}
                    <button type="button" onclick="deleteImage(${index})" style="background: rgba(255,0,0,0.6); color: white; border: none; border-radius: 4px; font-size: 10px; padding: 2px 5px; margin-left: 3px;">Xóa</button>
                </div>
            </div>
        `;
    }).join('');
};

// ============================================
// RENDER ADD VARIANT LIST (Add Modal)
// ============================================

const renderAddVariantList = () => {
    const container = document.getElementById('addVariantList');
    if (!container) return;
    
    if (addVariantList.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-500 py-2">Chưa có biến thể nào</p>';
        return;
    }
    
    container.innerHTML = addVariantList.map((variant, index) => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; border-bottom: 1px solid #eee;">
            <div>
                <strong>${variant.variantName}: ${variant.variantValue}</strong>
                <div style="font-size: 12px;">Giá: ${formatPrice(variant.price)} | Kho: ${variant.stock}</div>
            </div>
            <button type="button" onclick="deleteAddVariant(${index})" style="color: red; background: none; border: none; cursor: pointer;">Xóa</button>
        </div>
    `).join('');
};

// ============================================
// RENDER ADD IMAGE LIST (Add Modal)
// ============================================

const renderAddImageList = () => {
    const container = document.getElementById('addImageList');
    if (!container) return;
    
    if (addImageList.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-500 py-2">Chưa có ảnh nào</p>';
        return;
    }
    
    container.innerHTML = addImageList.map((img, index) => `
        <div style="position: relative; display: inline-block; margin: 5px;">
            <img src="${img.imageUrl}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px; ${img.isMain ? 'border: 3px solid #f8bbd0;' : ''}"
                 onerror="this.src='https://placehold.co/60x60/f8bbd0/5d4037?text=No+Image'">
            ${img.isMain ? '<span style="position: absolute; top: 0; right: 0; background: #f8bbd0; color: white; font-size: 8px; padding: 2px 4px; border-radius: 0 8px 0 8px;">Chính</span>' : ''}
            <div style="position: absolute; bottom: -5px; left: 0; right: 0; text-align: center;">
                ${!img.isMain ? `<button type="button" onclick="setAddMainImage(${index})" style="background: rgba(0,0,0,0.6); color: white; border: none; border-radius: 4px; font-size: 8px; padding: 2px 4px;">Đặt chính</button>` : ''}
                <button type="button" onclick="deleteAddImage(${index})" style="background: rgba(255,0,0,0.7); color: white; border: none; border-radius: 4px; font-size: 8px; padding: 2px 4px;">Xóa</button>
            </div>
        </div>
    `).join('');
};

// ============================================
// PRODUCT ACTIONS
// ============================================

window.viewProduct = async (id) => {
    const product = allProducts.find(p => p.id === id);
    if (!product) return;
    
    const categoryName = getCategoryName(product);
    const brandName = getBrandName(product);
    const statusText = product.isActive ? 'Đang bán' : 'Ẩn';
    const statusClass = product.isActive ? 'active' : 'hidden';
    const mainImage = getProductImage(product);
    
    const variants = await fetchProductVariants(id);
    const images = await fetchProductImages(id);
    
    const modal = document.createElement('div');
    modal.className = 'product-view-modal';
    modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.4);backdrop-filter:blur(4px);z-index:10000;display:flex;align-items:center;justify-content:center;';
    
    let variantsHtml = '';
    if (variants.length > 0) {
        variantsHtml = `
            <div style="margin-top: 1rem;">
                <strong>Biến thể:</strong>
                <table style="width: 100%; margin-top: 0.5rem; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f9f9f9;">
                            <th style="padding: 6px; border: 1px solid #eee;">Loại</th>
                            <th style="padding: 6px; border: 1px solid #eee;">Giá trị</th>
                            <th style="padding: 6px; border: 1px solid #eee;">Giá</th>
                            <th style="padding: 6px; border: 1px solid #eee;">Tồn kho</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${variants.map(v => `
                            <tr>
                                <td style="padding: 6px; border: 1px solid #eee;">${v.variantName}</td>
                                <td style="padding: 6px; border: 1px solid #eee;">${v.variantValue}</td>
                                <td style="padding: 6px; border: 1px solid #eee;">${formatPrice(v.price)}</td>
                                <td style="padding: 6px; border: 1px solid #eee;">${v.stock}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }
    
    let imagesHtml = '';
    if (images.length > 0) {
        imagesHtml = `
            <div style="margin-top: 1rem;">
                <strong>Hình ảnh:</strong>
                <div style="display: flex; gap: 8px; margin-top: 0.5rem; flex-wrap: wrap;">
                    ${images.map(img => `
                        <img src="${fixImageUrl(img.imageUrl)}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px; ${img.isMain ? 'border: 2px solid #f8bbd0;' : ''}"
                             onerror="this.src='https://placehold.co/60x60/f8bbd0/5d4037?text=No+Image'">
                    `).join('')}
                </div>
            </div>
        `;
    }
    
    modal.innerHTML = `
        <div style="background:white;border-radius:2rem;max-width:650px;width:90%;max-height:85vh;overflow-y:auto;padding:2rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;border-bottom:2px solid #f8bbd0;padding-bottom:1rem;">
                <h3 style="font-family:Cormorant Garamond,serif;font-size:1.6rem;color:#5d4037;">Chi tiết sản phẩm</h3>
                <button type="button" onclick="this.closest('.product-view-modal').remove()" style="background:none;border:none;cursor:pointer;color:#999;">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
                <img src="${mainImage}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 12px;"
                     onerror="this.src='https://placehold.co/100x100/f8bbd0/5d4037?text=No+Image'">
                <div>
                    <h4 style="font-size:1.2rem; margin-bottom:0.5rem;">${product.name}</h4>
                    <span class="status-badge ${statusClass}" style="display:inline-block;">${statusText}</span>
                </div>
            </div>
            
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
                <div><strong>SKU:</strong> ${product.sku || '---'}</div>
                <div><strong>Giá:</strong> <span style="color:#f8bbd0;">${formatPrice(product.price)}</span></div>
                <div><strong>Số lượng:</strong> ${product.stock}</div>
                <div><strong>Đã bán:</strong> ${product.soldCount || 0}</div>
                <div><strong>Danh mục:</strong> ${categoryName}</div>
                <div><strong>Thương hiệu:</strong> ${brandName || '---'}</div>
            </div>
            
            ${variantsHtml}
            ${imagesHtml}
            
            <div style="margin-top:1rem;">
                <strong>Mô tả:</strong>
                <p style="margin-top:0.5rem; color:#666;">${product.description || 'Chưa có mô tả'}</p>
            </div>
            
            <div style="display:flex; gap:1rem; justify-content:flex-end; margin-top:1.5rem; padding-top:1rem; border-top:1px solid #f0e0d8;">
                <button type="button" style="padding:0.6rem 1.5rem; border:1px solid #f8bbd0; border-radius:2rem; background:white; color:#5d4037; cursor:pointer;" onclick="this.closest('.product-view-modal').remove()">Đóng</button>
                <button type="button" style="padding:0.6rem 1.5rem; border:none; border-radius:2rem; background:#f8bbd0; color:white; cursor:pointer;" onclick="closeAndEdit(${product.id})">Chỉnh sửa</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
};

window.closeAndEdit = (id) => {
    document.querySelector('.product-view-modal')?.remove();
    openEditModal(id);
};

// ============================================
// EDIT MODAL
// ============================================

window.openEditModal = async (id) => {
    editingProductId = id;
    
    const product = allProducts.find(p => p.id === id);
    if (!product) return;
    
    variantList = await fetchProductVariants(id);
    productImages = await fetchProductImages(id);
    
    document.getElementById('editProductName').value = product.name || '';
    const categoryId = product.category?.id || product.categoryId || '';
    document.getElementById('editProductCategory').value = categoryId;
    const brandId = product.brand?.id || product.brandId || '';
    document.getElementById('editProductBrand').value = brandId;
    document.getElementById('editProductPrice').value = product.price || '';
    document.getElementById('editProductStock').value = product.stock || 0;
    document.getElementById('editProductStatus').value = product.isActive ? 'active' : 'hidden';
    document.getElementById('editProductSKU').value = product.sku || '';
    document.getElementById('editProductDesc').value = product.description || '';
    document.getElementById('editProductUsageGuide').value = product.usageGuide || '';
    
    renderVariantList();
    renderImageGallery();
    
    document.getElementById('editProductModal').classList.remove('hidden');
};

// ============================================
// VARIANT HANDLERS (Edit Modal)
// ============================================

window.openAddVariantModal = () => {
    editingVariantId = null;
    document.getElementById('variantModalTitle').innerText = 'Thêm biến thể mới';
    document.getElementById('variantName').value = '';
    
    const container = document.getElementById('variantValueContainer');
    if (container) {
        container.innerHTML = `<input type="text" id="variantValue" class="form-control" placeholder="VD: Đỏ, 100ml" required>`;
    }
    
    document.getElementById('variantPrice').value = '';
    document.getElementById('variantStock').value = '';
    document.getElementById('variantSku').value = '';
    document.getElementById('variantModal').classList.remove('hidden');
    
    const variantNameInput = document.getElementById('variantName');
    
    const updateValueInput = () => {
        const selectedName = variantNameInput.value.trim();
        const suggestions = VARIANT_SUGGESTIONS[selectedName];
        const valueContainer = document.getElementById('variantValueContainer');
        
        if (!valueContainer) return;
        
        if (suggestions && suggestions.length > 0) {
            valueContainer.innerHTML = `
                <select id="variantValue" class="form-control" required>
                    <option value="">Chọn giá trị</option>
                    ${suggestions.map(v => `<option value="${v}">${v}</option>`).join('')}
                    <option value="other">Khác (nhập tay)</option>
                </select>
                <input type="text" id="variantValueCustom" class="form-control mt-2" placeholder="Nhập giá trị khác..." style="display: none;">
            `;
            
            const select = document.getElementById('variantValue');
            const customInput = document.getElementById('variantValueCustom');
            
            if (select) {
                select.addEventListener('change', () => {
                    if (select.value === 'other') {
                        customInput.style.display = 'block';
                        customInput.required = true;
                    } else {
                        customInput.style.display = 'none';
                        customInput.required = false;
                        customInput.value = '';
                    }
                });
            }
        } else {
            valueContainer.innerHTML = `<input type="text" id="variantValue" class="form-control" placeholder="VD: Đỏ, 100ml" required>`;
        }
    };
    
    variantNameInput.removeEventListener('input', updateValueInput);
    variantNameInput.removeEventListener('change', updateValueInput);
    variantNameInput.addEventListener('input', updateValueInput);
    variantNameInput.addEventListener('change', updateValueInput);
    
    updateValueInput();
};

window.editVariant = (index) => {
    const variant = variantList[index];
    editingVariantId = index;
    document.getElementById('variantModalTitle').innerText = 'Sửa biến thể';
    document.getElementById('variantName').value = variant.variantName;
    
    const container = document.getElementById('variantValueContainer');
    const suggestions = VARIANT_SUGGESTIONS[variant.variantName];
    
    if (suggestions && suggestions.length > 0) {
        container.innerHTML = `
            <select id="variantValue" class="form-control" required>
                <option value="">Chọn giá trị</option>
                ${suggestions.map(v => `<option value="${v}" ${variant.variantValue === v ? 'selected' : ''}>${v}</option>`).join('')}
                <option value="other" ${!suggestions.includes(variant.variantValue) ? 'selected' : ''}>Khác (nhập tay)</option>
            </select>
            <input type="text" id="variantValueCustom" class="form-control mt-2" placeholder="Nhập giá trị khác..." style="display: ${!suggestions.includes(variant.variantValue) ? 'block' : 'none'};" value="${!suggestions.includes(variant.variantValue) ? variant.variantValue : ''}">
        `;
        
        const select = document.getElementById('variantValue');
        const customInput = document.getElementById('variantValueCustom');
        
        if (select) {
            select.addEventListener('change', () => {
                if (select.value === 'other') {
                    customInput.style.display = 'block';
                    customInput.required = true;
                } else {
                    customInput.style.display = 'none';
                    customInput.required = false;
                    customInput.value = '';
                }
            });
        }
    } else {
        container.innerHTML = `<input type="text" id="variantValue" class="form-control" value="${variant.variantValue}" required>`;
    }
    
    document.getElementById('variantPrice').value = variant.price;
    document.getElementById('variantStock').value = variant.stock;
    document.getElementById('variantSku').value = variant.sku || '';
    document.getElementById('variantModal').classList.remove('hidden');
};

window.deleteVariant = (index) => {
    if (confirm('Bạn có chắc muốn xóa biến thể này?')) {
        const variant = variantList[index];
        if (variant.id) {
            deletedVariants.push(variant.id);
        }
        variantList.splice(index, 1);
        renderVariantList();
        showToast('Đã xóa biến thể', 'success');
    }
};

const getVariantValueFromModal = () => {
    const select = document.getElementById('variantValue');
    if (select && select.tagName === 'SELECT') {
        if (select.value === 'other') {
            const customInput = document.getElementById('variantValueCustom');
            return customInput ? customInput.value.trim() : '';
        }
        return select.value;
    }
    const input = document.getElementById('variantValue');
    return input ? input.value.trim() : '';
};

const saveVariant = () => {
    const variantName = document.getElementById('variantName').value.trim();
    let variantValue = getVariantValueFromModal();
    const price = parseFloat(document.getElementById('variantPrice').value);
    const stock = parseInt(document.getElementById('variantStock').value);
    const sku = document.getElementById('variantSku').value.trim();
    
    if (!variantName || !variantValue || isNaN(price) || isNaN(stock)) {
        showToast('Vui lòng điền đầy đủ thông tin!', 'error');
        return false;
    }
    
    variantValue = variantValue.toLowerCase().replace(/\s+/g, ' ').trim();
    
    const variantData = { variantName, variantValue, price, stock, sku };
    
    if (editingVariantId !== null && typeof editingVariantId === 'number') {
        variantList[editingVariantId] = { ...variantList[editingVariantId], ...variantData };
    } else {
        variantList.push(variantData);
    }
    
    renderVariantList();
    closeVariantModal();
    showToast('Đã lưu biến thể', 'success');
    return false;
};

const closeVariantModal = () => {
    document.getElementById('variantModal').classList.add('hidden');
    editingVariantId = null;
};

// ============================================
// IMAGE HANDLERS (Edit Modal)
// ============================================

const handleImageUpload = async (event) => {
    const files = event.target.files;
    if (!files.length) return;
    
    for (const file of files) {
        if (!file.type.startsWith('image/')) {
            showToast('Vui lòng chọn file ảnh', 'error');
            continue;
        }
        
        try {
            showToast('Đang upload ảnh...', 'info');
            const imageUrl = await uploadImageAPI(file);
            productImages.push({
                imageUrl: imageUrl,
                isMain: productImages.length === 0
            });
        } catch (error) {
            showToast('Upload thất bại: ' + error.message, 'error');
        }
    }
    
    renderImageGallery();
    event.target.value = '';
};

window.setMainImage = (index) => {
    productImages.forEach((img, i) => img.isMain = (i === index));
    renderImageGallery();
    showToast('Đã đặt ảnh chính', 'success');
};

window.deleteImage = (index) => {
    if (confirm('Bạn có chắc muốn xóa ảnh này?')) {
        const image = productImages[index];
        if (image.id) {
            deletedImages.push(image.id);
        }
        productImages.splice(index, 1);
        if (productImages.length > 0 && !productImages.some(img => img.isMain)) {
            productImages[0].isMain = true;
        }
        renderImageGallery();
        showToast('Đã xóa ảnh', 'success');
    }
};

// ============================================
// ADD MODAL HANDLERS
// ============================================

window.openAddModal = () => {
    addVariantList = [];
    addImageList = [];
    renderAddVariantList();
    renderAddImageList();
    
    document.getElementById('addProductForm').reset();
    document.getElementById('addProductStatus').value = 'active';
    document.getElementById('addProductModal').classList.remove('hidden');
};

window.openAddVariantModalForAdd = () => {
    document.getElementById('addVariantModalTitle').innerText = 'Thêm biến thể';
    document.getElementById('addVariantName').value = '';
    
    const container = document.getElementById('addVariantValueContainer');
    if (container) {
        container.innerHTML = `<input type="text" id="addVariantValue" class="form-control" placeholder="VD: Đỏ, 100ml" required>`;
    }
    
    document.getElementById('addVariantPrice').value = '';
    document.getElementById('addVariantStock').value = '';
    document.getElementById('addVariantSku').value = '';
    document.getElementById('addVariantModal').classList.remove('hidden');
    
    const variantNameInput = document.getElementById('addVariantName');
    
    const updateAddValueInput = () => {
        const selectedName = variantNameInput.value.trim();
        const suggestions = VARIANT_SUGGESTIONS[selectedName];
        const valueContainer = document.getElementById('addVariantValueContainer');
        
        if (!valueContainer) return;
        
        if (suggestions && suggestions.length > 0) {
            valueContainer.innerHTML = `
                <select id="addVariantValue" class="form-control" required>
                    <option value="">Chọn giá trị</option>
                    ${suggestions.map(v => `<option value="${v}">${v}</option>`).join('')}
                    <option value="other">Khác (nhập tay)</option>
                </select>
                <input type="text" id="addVariantValueCustom" class="form-control mt-2" placeholder="Nhập giá trị khác..." style="display: none;">
            `;
            
            const select = document.getElementById('addVariantValue');
            const customInput = document.getElementById('addVariantValueCustom');
            
            if (select) {
                select.addEventListener('change', () => {
                    if (select.value === 'other') {
                        customInput.style.display = 'block';
                        customInput.required = true;
                    } else {
                        customInput.style.display = 'none';
                        customInput.required = false;
                        customInput.value = '';
                    }
                });
            }
        } else {
            valueContainer.innerHTML = `<input type="text" id="addVariantValue" class="form-control" placeholder="VD: Đỏ, 100ml" required>`;
        }
    };
    
    variantNameInput.removeEventListener('input', updateAddValueInput);
    variantNameInput.removeEventListener('change', updateAddValueInput);
    variantNameInput.addEventListener('input', updateAddValueInput);
    variantNameInput.addEventListener('change', updateAddValueInput);
    
    updateAddValueInput();
};

const getAddVariantValue = () => {
    const select = document.getElementById('addVariantValue');
    if (select && select.tagName === 'SELECT') {
        if (select.value === 'other') {
            const customInput = document.getElementById('addVariantValueCustom');
            return customInput ? customInput.value.trim() : '';
        }
        return select.value;
    }
    const input = document.getElementById('addVariantValue');
    return input ? input.value.trim() : '';
};

const saveAddVariant = () => {
    const variantName = document.getElementById('addVariantName').value.trim();
    let variantValue = getAddVariantValue();
    const price = parseFloat(document.getElementById('addVariantPrice').value);
    const stock = parseInt(document.getElementById('addVariantStock').value);
    const sku = document.getElementById('addVariantSku').value.trim();
    
    if (!variantName || !variantValue || isNaN(price) || isNaN(stock)) {
        showToast('Vui lòng điền đầy đủ thông tin!', 'error');
        return false;
    }
    
    variantValue = variantValue.toLowerCase().replace(/\s+/g, ' ').trim();
    
    addVariantList.push({ variantName, variantValue, price, stock, sku });
    renderAddVariantList();
    closeAddVariantModal();
    showToast('Đã thêm biến thể', 'success');
    return false;
};

const closeAddVariantModal = () => {
    document.getElementById('addVariantModal').classList.add('hidden');
};

window.deleteAddVariant = (index) => {
    addVariantList.splice(index, 1);
    renderAddVariantList();
};

const handleAddImageUpload = async (event) => {
    const files = event.target.files;
    if (!files.length) return;
    
    for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        
        try {
            showToast('Đang upload ảnh...', 'info');
            const imageUrl = await uploadImageAPI(file);
            addImageList.push({
                imageUrl: imageUrl,
                isMain: addImageList.length === 0
            });
        } catch (error) {
            showToast('Upload thất bại', 'error');
        }
    }
    
    renderAddImageList();
    event.target.value = '';
};

window.setAddMainImage = (index) => {
    addImageList.forEach((img, i) => img.isMain = (i === index));
    renderAddImageList();
    showToast('Đã đặt ảnh chính', 'success');
};

window.deleteAddImage = (index) => {
    addImageList.splice(index, 1);
    if (addImageList.length > 0 && !addImageList.some(img => img.isMain)) {
        addImageList[0].isMain = true;
    }
    renderAddImageList();
};

// ============================================
// SAVE PRODUCT
// ============================================

const saveEditProduct = async () => {
    const name = document.getElementById('editProductName').value.trim();
    const categoryId = document.getElementById('editProductCategory').value;
    const brandId = document.getElementById('editProductBrand').value || null;
    const price = parseFloat(document.getElementById('editProductPrice').value);
    const stock = parseInt(document.getElementById('editProductStock').value);
    const isActive = document.getElementById('editProductStatus').value === 'active';
    const sku = document.getElementById('editProductSKU').value.trim();
    const description = document.getElementById('editProductDesc').value.trim();
    const usageGuide = document.getElementById('editProductUsageGuide').value.trim();
    
    if (!name || !categoryId || !price || isNaN(stock)) {
        showToast('Vui lòng điền đầy đủ thông tin bắt buộc!', 'error');
        return false;
    }
    
    const productData = {
        name,
        category: { id: parseInt(categoryId) },
        brand: brandId ? { id: parseInt(brandId) } : null,
        price,
        stock,
        isActive,
        sku: sku || `SP${Date.now()}`,
        description: description || '',
        usageGuide: usageGuide || ''
    };
    
    try {
        showToast('Đang cập nhật sản phẩm...', 'info');
        
        await updateProductAPI(editingProductId, productData);
        
        for (const variantId of deletedVariants) {
            await deleteVariantAPI(variantId);
        }
        
        for (const variant of variantList) {
            if (variant.id) {
                await updateVariantAPI(variant.id, variant);
            } else {
                await addVariantAPI(editingProductId, variant);
            }
        }
        
        for (const imageId of deletedImages) {
            await deleteProductImageAPI(imageId);
        }
        
        for (const image of productImages) {
            if (!image.id) {
                await addProductImageAPI(editingProductId, image.imageUrl, image.isMain);
            } else if (image.isMain !== image.oldIsMain) {
                await setMainImageAPI(image.id);
            }
        }
        
        showToast('Cập nhật sản phẩm thành công!', 'success');
        closeEditModal();
        await loadProducts();
    } catch (error) {
        showToast('Cập nhật thất bại: ' + error.message, 'error');
    }
    return false;
};

const saveAddProduct = async () => {
    const name = document.getElementById('addProductName').value.trim();
    const categoryId = document.getElementById('addProductCategory').value;
    const brandId = document.getElementById('addProductBrand').value || null;
    const price = parseFloat(document.getElementById('addProductPrice').value);
    const stock = parseInt(document.getElementById('addProductStock').value);
    const isActive = document.getElementById('addProductStatus').value === 'active';
    const sku = document.getElementById('addProductSKU').value.trim();
    const description = document.getElementById('addProductDesc').value.trim();
    const usageGuide = document.getElementById('addProductUsageGuide').value.trim();
    
    if (!name || !categoryId || !price || isNaN(stock)) {
        showToast('Vui lòng điền đầy đủ thông tin bắt buộc!', 'error');
        return false;
    }
    
    const productData = {
        name,
        category: { id: parseInt(categoryId) },
        brand: brandId ? { id: parseInt(brandId) } : null,
        price,
        stock,
        isActive,
        sku: sku || `SP${Date.now()}`,
        description: description || '',
        usageGuide: usageGuide || '',
        soldCount: 0,
        viewCount: 0
    };
    
    try {
        showToast('Đang thêm sản phẩm...', 'info');
        const result = await addProductAPI(productData);
        const newProductId = result.data.id;
        
        for (const variant of addVariantList) {
            await addVariantAPI(newProductId, variant);
        }
        
        for (const image of addImageList) {
            await addProductImageAPI(newProductId, image.imageUrl, image.isMain);
        }
        
        showToast('Thêm sản phẩm thành công!', 'success');
        closeAddModal();
        await loadProducts();
    } catch (error) {
        showToast('Thêm sản phẩm thất bại!', 'error');
    }
    return false;
};

const closeEditModal = () => {
    document.getElementById('editProductModal').classList.add('hidden');
    variantList = [];
    productImages = [];
    deletedImages = [];
    deletedVariants = [];
};

const closeAddModal = () => {
    document.getElementById('addProductModal').classList.add('hidden');
    addVariantList = [];
    addImageList = [];
};

window.toggleProductStatus = async (id) => {
    try {
        await toggleProductStatusAPI(id);
        showToast('Cập nhật trạng thái thành công!', 'success');
        await loadProducts();
    } catch (error) {
        showToast('Cập nhật trạng thái thất bại!', 'error');
    }
};

// ============================================
// LOAD FILTER DROPDOWNS
// ============================================

const loadCategoryFilter = () => {
    const filterSelect = document.getElementById('categoryFilter');
    const editSelect = document.getElementById('editProductCategory');
    const addSelect = document.getElementById('addProductCategory');
    
    const options = '<option value="">Chọn danh mục</option>' + 
        allCategories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    
    if (filterSelect) {
        filterSelect.innerHTML = '<option value="all">Tất cả danh mục</option>' + 
            allCategories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }
    if (editSelect) editSelect.innerHTML = options;
    if (addSelect) addSelect.innerHTML = options;
};

const loadBrandFilter = () => {
    const editSelect = document.getElementById('editProductBrand');
    const addSelect = document.getElementById('addProductBrand');
    
    const options = '<option value="">Chọn thương hiệu</option>' + 
        allBrands.map(b => `<option value="${b.id}">${b.name}</option>`).join('');
    
    if (editSelect) editSelect.innerHTML = options;
    if (addSelect) addSelect.innerHTML = options;
};

// ============================================
// LOAD DATA
// ============================================

const loadProducts = async () => {
    try {
        allProducts = await fetchAllProducts();
        for (const product of allProducts) {
            product.images = await fetchProductImages(product.id);
        }
        applyFilters();
        console.log('Đã tải', allProducts.length, 'sản phẩm');
    } catch (error) {
        console.error('Lỗi tải sản phẩm:', error);
        showToast('Không thể tải danh sách sản phẩm', 'error');
    }
};

const loadCategoriesAndBrands = async () => {
    try {
        const [categories, brands] = await Promise.all([
            fetchAllCategories(),
            fetchAllBrands()
        ]);
        allCategories = categories;
        allBrands = brands;
        loadCategoryFilter();
        loadBrandFilter();
        console.log('Đã tải', categories.length, 'danh mục,', brands.length, 'thương hiệu');
    } catch (error) {
        console.error('Lỗi tải danh mục/thương hiệu:', error);
        allCategories = [];
        allBrands = [];
        loadCategoryFilter();
        loadBrandFilter();
    }
};

// ============================================
// SEARCH & FILTER EVENTS
// ============================================

const initSearch = () => {
    const searchInput = document.getElementById('searchProduct');
    if (!searchInput) return;
    
    searchInput.addEventListener('input', (e) => {
        currentKeyword = e.target.value.toLowerCase().trim();
        applyFilters();
    });
};

const initFilters = () => {
    document.getElementById('categoryFilter')?.addEventListener('change', (e) => {
        currentCategoryFilter = e.target.value;
        applyFilters();
    });
    
    document.getElementById('statusFilter')?.addEventListener('change', (e) => {
        currentStatusFilter = e.target.value;
        applyFilters();
    });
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
};

const initLogout = () => {
    const logoutBtn = document.getElementById('logoutBtn');
    if (!logoutBtn) return;
    
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('elora_user');
        showToast('Đã đăng xuất thành công!', 'success');
        setTimeout(() => {
            window.location.href = '../../auth/dang-nhap.html';
        }, 1000);
    });
};

const initNewsletter = () => {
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
    }
};

const showToast = (message, type = 'success') => {
    const oldToast = document.querySelector('.admin-toast');
    if (oldToast) oldToast.remove();
    
    const colors = {
        success: 'bg-green-50 border-green-200 text-green-700',
        error: 'bg-red-50 border-red-200 text-red-700',
        info: 'bg-blue-50 border-blue-200 text-blue-700',
        warning: 'bg-yellow-50 border-yellow-200 text-yellow-700'
    };
    
    const icons = {
        success: 'check_circle',
        error: 'error',
        info: 'info',
        warning: 'warning'
    };
    
    const toast = document.createElement('div');
    toast.className = `admin-toast fixed top-24 right-6 z-[9999] flex items-center gap-3 px-5 py-4 rounded-2xl border shadow-xl backdrop-blur-xl transition-all duration-500 ${colors[type] || colors.success}`;
    toast.style.transform = 'translateX(120%)';
    toast.innerHTML = `
        <span class="material-symbols-outlined">${icons[type] || icons.success}</span>
        <span class="text-sm font-medium">${message}</span>
    `;
    
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.style.transform = 'translateX(0)');
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('Quản lý sản phẩm khởi động...');
    
    if (!checkAuth()) return;
    
    initAdminDropdown();
    initLogout();
    initNewsletter();
    initSearch();
    initFilters();
    
    document.getElementById('addProductBtn')?.addEventListener('click', openAddModal);
    document.getElementById('closeEditModalBtn')?.addEventListener('click', closeEditModal);
    document.getElementById('cancelEditBtn')?.addEventListener('click', closeEditModal);
    document.getElementById('saveEditBtn')?.addEventListener('click', saveEditProduct);
    document.getElementById('closeAddModalBtn')?.addEventListener('click', closeAddModal);
    document.getElementById('cancelAddBtn')?.addEventListener('click', closeAddModal);
    document.getElementById('saveAddBtn')?.addEventListener('click', saveAddProduct);
    
    document.getElementById('addVariantBtn')?.addEventListener('click', openAddVariantModal);
    document.getElementById('cancelVariantBtn')?.addEventListener('click', closeVariantModal);
    document.getElementById('saveVariantBtn')?.addEventListener('click', saveVariant);
    
    document.getElementById('addVariantInAddBtn')?.addEventListener('click', openAddVariantModalForAdd);
    document.getElementById('cancelAddVariantBtn')?.addEventListener('click', closeAddVariantModal);
    document.getElementById('saveAddVariantBtn')?.addEventListener('click', saveAddVariant);
    
    document.getElementById('editProductImages')?.addEventListener('change', handleImageUpload);
    document.getElementById('addProductImages')?.addEventListener('change', handleAddImageUpload);
    
    document.getElementById('editProductModal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('editProductModal')) closeEditModal();
    });
    document.getElementById('addProductModal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('addProductModal')) closeAddModal();
    });
    document.getElementById('variantModal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('variantModal')) closeVariantModal();
    });
    document.getElementById('addVariantModal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('addVariantModal')) closeAddVariantModal();
    });
    
    await loadCategoriesAndBrands();
    await loadProducts();
    
    console.log('✅ Quản lý sản phẩm sẵn sàng');
});

window.showToast = showToast;