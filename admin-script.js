// Admin Dashboard Functionality
document.addEventListener('DOMContentLoaded', async function() {
    // Initialize Supabase - SINGLE INSTANCE
    let supabase = null;
    if (typeof window.supabase !== 'undefined' && !window.globalSupabase) {
        window.globalSupabase = window.supabase.createClient(
            'https://xxfztyxhxcekwhpczsmm.supabase.co',
            'sb_publishable_GXJR_NsnHqiyRfV3JE7iWw_tLIXuZXV'
        );
    }
    supabase = window.globalSupabase;
    
    // Check if admin is logged in
    const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
    if (!isLoggedIn && window.location.pathname.includes('admin.html')) {
        window.location.href = 'login.html';
        return;
    }

    // DOM Elements
    const addProductForm = document.getElementById('addProductForm');
    const imagePreview = document.getElementById('imagePreview');
    const productImageInput = document.getElementById('productImage');
    const productMessage = document.getElementById('productMessage');
    const adminProductsList = document.getElementById('adminProductsList');
    const logoutBtn = document.getElementById('logoutBtn');

    // Set admin name
    const adminName = document.getElementById('adminName');
    const adminEmail = localStorage.getItem('adminEmail');
    if (adminName && adminEmail) {
        adminName.textContent = adminEmail.split('@')[0];
    }

    // Logout functionality
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('adminLoggedIn');
            localStorage.removeItem('adminEmail');
            window.location.href = 'login.html';
        });
    }

    // Image Preview
    if (productImageInput && imagePreview) {
        productImageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    imagePreview.innerHTML = `
                        <img src="${e.target.result}" alt="Preview" style="max-width: 100%; border-radius: 5px;">
                        <p>${file.name}</p>
                        <small>Click to change image</small>
                    `;
                };
                reader.readAsDataURL(file);
            }
        });

        // Click to trigger file input
        imagePreview.addEventListener('click', () => {
            productImageInput.click();
        });
    }

    // Load existing products
    async function loadAdminProducts() {
        if (!adminProductsList) return;

        try {
            // Try to load from Supabase
            let products = [];
            
            if (supabase) {
                const { data, error } = await supabase
                    .from('products')
                    .select('*')
                    .order('created_at', { ascending: false });
                
                if (error) {
                    console.error('Supabase error:', error);
                    throw error;
                }
                
                products = data || [];
            }

            if (products.length === 0) {
                adminProductsList.innerHTML = `
                    <div class="no-products">
                        <i class="fas fa-box-open"></i>
                        <p>No products added yet</p>
                        <p class="hint">Add your first product using the form above</p>
                    </div>
                `;
                return;
            }

            adminProductsList.innerHTML = products.map(product => `
                <div class="admin-product-card" id="product-${product.id}">
                    <div class="admin-product-image">
                        <img src="${product.image_url || 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'}" alt="${product.name}" onerror="this.src='https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'">
                    </div>
                    <div class="admin-product-info">
                        <h4>${product.name}</h4>
                        <p>${product.description || 'No description'}</p>
                        <div class="product-meta">
                            <span class="product-category">${product.category || 'Uncategorized'}</span>
                            <span class="product-price">₦${(product.price || 0).toLocaleString()}</span>
                        </div>
                        <div class="admin-product-actions">
                            <button class="btn btn-delete btn-sm" onclick="deleteProduct('${product.id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                        <div class="product-date">
                            ${product.created_at ? 'Added: ' + new Date(product.created_at).toLocaleDateString() : ''}
                        </div>
                    </div>
                </div>
            `).join('');

        } catch (error) {
            console.error('Error loading products:', error);
            adminProductsList.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>Error loading products. Please check your connection.</p>
                </div>
            `;
        }
    }

    // Upload image to Supabase Storage
    async function uploadImageToSupabase(file) {
        if (!supabase || !file) {
            return null;
        }

        try {
            // Create unique filename
            const fileExt = file.name.split('.').pop();
            const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
            const filePath = `product-images/${fileName}`;

            // Upload to Supabase Storage
            const { data, error } = await supabase.storage
                .from('product-images')
                .upload(filePath, file);

            if (error) {
                console.error('Error uploading image:', error);
                return null;
            }

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('product-images')
                .getPublicUrl(filePath);

            return publicUrl;

        } catch (error) {
            console.error('Error in image upload:', error);
            return null;
        }
    }

    // Add product form submission
    if (addProductForm) {
        addProductForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            // Get form data
            const name = document.getElementById('productName').value;
            const category = document.getElementById('productCategory').value;
            const description = document.getElementById('productDescription').value;
            const price = parseFloat(document.getElementById('productPrice').value);
            const imageFile = document.getElementById('productImage').files[0];

            // Validation
            if (!name || !category || !description || !price) {
                showMessage('Please fill in all required fields', 'error');
                return;
            }

            // Save button state
            const submitBtn = addProductForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            
            try {
                // Show loading state
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';
                submitBtn.disabled = true;

                let imageUrl = '';
                
                // Handle image upload
                if (imageFile) {
                    // Try to upload to Supabase Storage
                    const uploadedUrl = await uploadImageToSupabase(imageFile);
                    
                    if (uploadedUrl) {
                        imageUrl = uploadedUrl;
                        showMessage('Image uploaded successfully!', 'success');
                    } else {
                        // Fallback to base64 or placeholder
                        const reader = new FileReader();
                        reader.onload = function(e) {
                            imageUrl = e.target.result;
                        };
                        reader.readAsDataURL(imageFile);
                        await new Promise(resolve => setTimeout(resolve, 100)); // Wait for reader
                        showMessage('Using local image (upload failed)', 'warning');
                    }
                } else {
                    // Use default image if no file selected
                    imageUrl = 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80';
                }

                // Create product object
                const product = {
                    name,
                    category,
                    description,
                    price,
                    image_url: imageUrl
                };

                // Save to Supabase
                if (supabase) {
                    try {
                        const { data, error } = await supabase
                            .from('products')
                            .insert([product])
                            .select();
                        
                        if (error) throw error;
                        
                        showMessage('Product added successfully!', 'success');
                        
                        // Reset form
                        addProductForm.reset();
                        imagePreview.innerHTML = `
                            <i class="fas fa-image"></i>
                            <p>Click to upload product image</p>
                            <small>Recommended: 500x500px, JPG/PNG</small>
                        `;

                        // Reload products list
                        await loadAdminProducts();

                    } catch (supabaseError) {
                        console.log('Supabase insert failed:', supabaseError);
                        showMessage('Error adding product to database', 'error');
                    }
                } else {
                    showMessage('Database connection failed', 'error');
                }

            } catch (error) {
                console.error('Error adding product:', error);
                showMessage('Error: ' + error.message, 'error');
            } finally {
                // Reset button state
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Delete product (Global function)
    window.deleteProduct = async function(productId) {
        if (!productId) {
            showMessage('Invalid product ID', 'error');
            return;
        }

        if (!confirm('Are you sure you want to delete this product?')) {
            return;
        }

        try {
            if (supabase) {
                const { error } = await supabase
                    .from('products')
                    .delete()
                    .eq('id', productId);

                if (error) {
                    console.error('Delete error:', error);
                    throw error;
                }
                
                // Remove from UI immediately
                const productElement = document.getElementById(`product-${productId}`);
                if (productElement) {
                    productElement.remove();
                }
                
                // Show success message
                showMessage('Product deleted successfully!', 'success');
                
                // Check if no products left
                const remainingProducts = document.querySelectorAll('.admin-product-card').length;
                if (remainingProducts === 0) {
                    adminProductsList.innerHTML = `
                        <div class="no-products">
                            <i class="fas fa-box-open"></i>
                            <p>No products added yet</p>
                            <p class="hint">Add your first product using the form above</p>
                        </div>
                    `;
                }
            } else {
                showMessage('Database connection failed', 'error');
            }

        } catch (error) {
            console.error('Error deleting product:', error);
            showMessage('Error deleting product: ' + error.message, 'error');
        }
    };

    // Show message function
    function showMessage(message, type) {
        if (!productMessage) return;

        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            info: 'info-circle',
            warning: 'exclamation-triangle'
        };

        productMessage.innerHTML = `
            <div class="alert alert-${type}">
                <i class="fas fa-${icons[type] || 'info-circle'}"></i>
                ${message}
            </div>
        `;

        productMessage.style.display = 'block';

        // Hide message after 5 seconds
        setTimeout(() => {
            productMessage.style.display = 'none';
        }, 5000);
    }

    // Load products on page load
    if (adminProductsList) {
        await loadAdminProducts();
    }

    // Add CSS for admin components
    const adminStyles = document.createElement('style');
    adminStyles.textContent = `
        .admin-product-card {
            background: white;
            border: 1px solid #e0e0e0;
            border-radius: 10px;
            padding: 20px;
            transition: transform 0.3s, box-shadow 0.3s;
            animation: fadeIn 0.5s ease-out;
        }
        
        @keyframes fadeIn {
            from {
                opacity: 0;
                transform: translateY(10px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        
        .admin-product-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 20px rgba(0,0,0,0.1);
        }
        
        .admin-product-image img {
            width: 100%;
            height: 150px;
            object-fit: cover;
            border-radius: 5px;
            margin-bottom: 15px;
        }
        
        .admin-product-info h4 {
            margin-bottom: 10px;
            color: #333;
        }
        
        .product-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin: 15px 0;
        }
        
        .product-category {
            background: #e0e0e0;
            padding: 5px 10px;
            border-radius: 15px;
            font-size: 12px;
        }
        
        .product-price {
            font-weight: bold;
            color: #8a2be2;
        }
        
        .admin-product-actions {
            display: flex;
            gap: 10px;
            margin: 15px 0;
        }
        
        .btn-sm {
            padding: 8px 15px;
            font-size: 14px;
        }
        
        .product-date {
            font-size: 12px;
            color: #888;
            text-align: right;
        }
        
        .no-products, .error-message {
            text-align: center;
            padding: 40px;
            grid-column: 1 / -1;
        }
        
        .no-products i, .error-message i {
            font-size: 3rem;
            color: #ccc;
            margin-bottom: 20px;
        }
        
        .hint {
            font-size: 0.9rem;
            color: #666;
            margin-top: 10px;
        }
        
        .alert {
            padding: 15px;
            border-radius: 5px;
            margin: 10px 0;
            animation: slideDown 0.3s ease-out;
        }
        
        @keyframes slideDown {
            from {
                transform: translateY(-20px);
                opacity: 0;
            }
            to {
                transform: translateY(0);
                opacity: 1;
            }
        }
        
        .alert-success {
            background-color: #d4edda;
            color: #155724;
            border: 1px solid #c3e6cb;
        }
        
        .alert-error {
            background-color: #f8d7da;
            color: #721c24;
            border: 1px solid #f5c6cb;
        }
        
        .alert-info {
            background-color: #d1ecf1;
            color: #0c5460;
            border: 1px solid #bee5eb;
        }
        
        .alert-warning {
            background-color: #fff3cd;
            color: #856404;
            border: 1px solid #ffeaa7;
        }
        
        .loading {
            display: flex;
            align-items: center;
            gap: 10px;
        }
    `;
    document.head.appendChild(adminStyles);
});