// Supabase Configuration
const SUPABASE_URL = 'https://xxfztyxhxcekwhpczsmm.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_GXJR_NsnHqiyRfV3JE7iWw_tLIXuZXV';

// Global Supabase client (shared with admin-script.js)
let supabaseClient = null;

// Initialize Supabase only once
function initSupabase() {
    if (!window.globalSupabase && typeof window.supabase !== 'undefined') {
        window.globalSupabase = window.supabase.createClient(
            SUPABASE_URL, 
            SUPABASE_ANON_KEY,
            {
                auth: {
                    autoRefreshToken: true,
                    persistSession: true,
                    detectSessionInUrl: false
                }
            }
        );
        console.log('Supabase initialized successfully (shared instance)');
    }
    supabaseClient = window.globalSupabase;
    return supabaseClient;
}

// Get Supabase client
function getSupabase() {
    return supabaseClient || initSupabase();
}

// Rest of your existing script.js code remains the same...
// Just make sure to use getSupabase() instead of supabaseClient directly
// Rest of your script.js remains the same, but update loadProducts function:
async function loadProducts() {
    try {
        const supabase = getSupabase();
        if (!supabase) {
            console.log('Supabase client not initialized, using mock data');
            return getMockProducts();
        }
        
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error('Error loading products:', error);
            return getMockProducts();
        }
        
        return data || [];
    } catch (error) {
        console.error('Error loading products:', error);
        return getMockProducts();
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize Supabase once
    initSupabase();
    // ... rest of your initialization code
});

// DOM Elements
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const cartCount = document.querySelector('.cart-count');
const slides = document.querySelectorAll('.slide');
const dots = document.querySelectorAll('.dot');
const placeOrderBtn = document.getElementById('place-order');

// Cart Management
let cart = JSON.parse(localStorage.getItem('brightspotCart')) || [];

// Update cart count
function updateCartCount() {
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    if (cartCount) {
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
    }
}

// Add to cart
function addToCart(product) {
    const productId = String(product.id);
    const existingItem = cart.find(item => String(item.id) === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    localStorage.setItem('brightspotCart', JSON.stringify(cart));
    updateCartCount();
    showNotification('Product added to cart!');
}

// Remove from cart
function removeFromCart(productId) {
    const normalizedId = String(productId);
    cart = cart.filter(item => String(item.id) !== normalizedId);
    localStorage.setItem('brightspotCart', JSON.stringify(cart));
    updateCartCount();
    renderCartItems();
}

// Update quantity
function updateQuantity(productId, newQuantity) {
    const normalizedId = String(productId);
    const item = cart.find(item => String(item.id) === normalizedId);
    if (item) {
        if (newQuantity < 1) {
            removeFromCart(productId);
        } else {
            item.quantity = newQuantity;
            localStorage.setItem('brightspotCart', JSON.stringify(cart));
            updateCartCount();
            renderCartItems();
        }
    }
}

// Show notification
function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 15px 25px;
        border-radius: 5px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Hamburger Menu Toggle
if (hamburger) {
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });
}

// Close mobile menu when clicking on a link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        navMenu.classList.remove('active');
    });
});

// Hero Slideshow
let currentSlide = 0;
const slideInterval = 5000; // 5 seconds

function showSlide(index) {
    slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === index);
        dots[i].classList.toggle('active', i === index);
    });
}

function nextSlide() {
    currentSlide = (currentSlide + 1) % slides.length;
    showSlide(currentSlide);
}

// Initialize slideshow
if (slides.length > 0) {
    showSlide(0);
    setInterval(nextSlide, slideInterval);
    
    // Add click events to dots
    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            currentSlide = index;
            showSlide(currentSlide);
        });
    });
}

// Load products from Supabase
async function loadProducts() {
    try {
        if (!supabaseClient) {
            console.log('Supabase client not initialized, using mock data');
            // Return mock data for testing
            return getMockProducts();
        }
        
        const { data, error } = await supabaseClient
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error('Error loading products:', error);
            return getMockProducts();
        }
        
        return data || [];
    } catch (error) {
        console.error('Error loading products:', error);
        return getMockProducts();
    }
}

// Mock products for testing
function getMockProducts() {
    return [
        {
            id: '1',
            name: 'Crystal Chandelier',
            description: 'Luxury chandelier for grand interiors',
            price: 85000,
            category: 'chandeliers',
            image_url: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
        },
        {
            id: '2',
            name: 'Nordic Pendant Light',
            description: 'Minimal pendant with warm ambiance',
            price: 42000,
            category: 'nordic',
            image_url: 'https://images.unsplash.com/photo-1481277542470-605612bd2d61?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
        },
        {
            id: '3',
            name: 'Wall Bracket Sconce',
            description: 'Elegant wall light for hallways',
            price: 28000,
            category: 'wall',
            image_url: 'https://images.unsplash.com/photo-1505691723518-36a5ac3be353?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
        },
        {
            id: '4',
            name: 'Switch & Socket Set',
            description: 'Premium switches and sockets',
            price: 18000,
            category: 'switches',
            image_url: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
        }
    ];
}

// Render products
async function renderProducts(containerId, limit = null) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = '<div class="loading-products"><i class="fas fa-spinner fa-spin"></i><p>Loading products...</p></div>';
    
    try {
        const products = await loadProducts();
        
        if (products.length === 0) {
            container.innerHTML = `
                <div class="products-empty">
                    <i class="fas fa-box-open"></i>
                    <h3>No Products Available</h3>
                    <p>Check back soon for our amazing lighting collection!</p>
                </div>
            `;
            return;
        }
        
        const productsToShow = limit ? products.slice(0, limit) : products;
        
        container.innerHTML = productsToShow.map(product => `
            <div class="product-card" data-category="${product.category || 'all'}">
                <div class="product-image">
                    <img src="${product.image_url || 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'}" alt="${product.name}">
                </div>
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <p>${product.description || 'Premium lighting product'}</p>
                    <div class="product-price">₦${(product.price || 0).toLocaleString()}</div>
                    <button class="add-to-cart" onclick="addToCart(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error rendering products:', error);
        container.innerHTML = `
            <div class="products-empty">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Loading Products</h3>
                <p>Please try again later</p>
            </div>
        `;
    }
}

// Render cart items
function renderCartItems() {
    const container = document.getElementById('cart-items');
    const emptyCartDiv = document.getElementById('empty-cart');
    const subtotalEl = document.getElementById('subtotal');
    const totalEl = document.getElementById('total');
    
    if (!container) return;
    
    if (cart.length === 0) {
        if (emptyCartDiv) emptyCartDiv.style.display = 'block';
        container.innerHTML = '';
        if (subtotalEl) subtotalEl.textContent = '₦0.00';
        if (totalEl) totalEl.textContent = '₦0.00';
        return;
    }
    
    if (emptyCartDiv) emptyCartDiv.style.display = 'none';
    
    const itemsHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-image">
                <img src="${item.image_url || 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'}" alt="${item.name}">
            </div>
            <div class="cart-item-details">
                <h4>${item.name}</h4>
                <p class="cart-item-price">₦${item.price.toLocaleString()}</p>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="updateQuantity('${item.id}', ${item.quantity - 1})">-</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity('${item.id}', ${item.quantity + 1})">+</button>
                </div>
            </div>
            <div class="cart-item-total">
                <div class="price">₦${(item.price * item.quantity).toLocaleString()}</div>
                <button class="remove-item" onclick="removeFromCart('${item.id}')">
                    <i class="fas fa-trash"></i> Remove
                </button>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = itemsHTML;
    
    // Calculate totals
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const shipping = 0;
    const total = subtotal + shipping;
    
    if (subtotalEl) subtotalEl.textContent = `₦${subtotal.toLocaleString()}`;
    if (totalEl) totalEl.textContent = `₦${total.toLocaleString()}`;
}

// Place order via WhatsApp
if (placeOrderBtn) {
    placeOrderBtn.addEventListener('click', () => {
        if (cart.length === 0) {
            alert('Your cart is empty!');
            return;
        }
        
        // Format order message
        let message = `*NEW ORDER - BrightSpot Lighting Solution*\n\n`;
        message += `*Customer Details:*\n`;
        message += `Name: [Please enter your name]\n`;
        message += `Phone: [Please enter your phone]\n`;
        message += `Address: [Please enter your address]\n\n`;
        message += `*Order Items:*\n`;
        
        cart.forEach((item, index) => {
            message += `${index + 1}. ${item.name} - ${item.quantity} x ₦${item.price.toLocaleString()} = ₦${(item.price * item.quantity).toLocaleString()}\n`;
        });
        
        const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const shipping = 0;
        const total = subtotal + shipping;
        
        message += `\n*Order Summary:*\n`;
        message += `Subtotal: ₦${subtotal.toLocaleString()}\n`;
        message += `Shipping: ₦${shipping.toLocaleString()}\n`;
        message += `*Total: ₦${total.toLocaleString()}*\n\n`;
        message += `Thank you for your order!`;
        
        // Encode message for URL
        const encodedMessage = encodeURIComponent(message);
        const whatsappUrl = `https://wa.me/2348103769212?text=${encodedMessage}`;
        
        // Open WhatsApp
        window.open(whatsappUrl, '_blank');
    });
}

// Initialize page based on current page
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize Supabase
    await initSupabase();
    updateCartCount();
    
    // Check which page we're on and initialize accordingly
    const path = window.location.pathname;
    const page = path.split('/').pop();
    
    switch(page) {
        case 'index.html':
        case '':
            // Render featured products on home page
            if (document.getElementById('featured-products')) {
                await renderProducts('featured-products', 4);
            }
            break;
            
        case 'products.html':
            // Render all products on products page
            if (document.getElementById('products-container')) {
                await renderProducts('products-container');
                
                // Add filter functionality
                const filterBtns = document.querySelectorAll('.filter-btn');
                filterBtns.forEach(btn => {
                    btn.addEventListener('click', () => {
                        // Remove active class from all buttons
                        filterBtns.forEach(b => b.classList.remove('active'));
                        // Add active class to clicked button
                        btn.classList.add('active');
                        
                        const filter = btn.getAttribute('data-filter');
                        const products = document.querySelectorAll('.product-card');
                        
                        products.forEach(product => {
                            if (filter === 'all' || product.getAttribute('data-category') === filter) {
                                product.style.display = 'block';
                            } else {
                                product.style.display = 'none';
                            }
                        });
                    });
                });
            }
            break;
            
        case 'cart.html':
            // Render cart items on cart page
            renderCartItems();
            break;
    }
    
    // Add animation styles
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
        
        .loading-products {
            text-align: center;
            padding: 40px;
            grid-column: 1 / -1;
        }
        
        .loading-products i {
            font-size: 2rem;
            color: var(--primary-color);
            margin-bottom: 15px;
        }
    `;
    document.head.appendChild(style);
});

// Make functions available globally
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateQuantity = updateQuantity;
window.supabaseClient = supabaseClient; // Make supabaseClient available globally
