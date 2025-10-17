/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from "react";
import { createRoot } from "react-dom/client";

// --- INTERFACES ---
interface Product {
  id: number;
  title: string;
  price: number;
  image: string;
}

interface CartItem extends Product {
  quantity: number;
}

interface Order {
  id: number;
  items: CartItem[];
  total: number;
  date: string;
}

// --- MOCK DATA ---
const mockProducts: Product[] = [
  { id: 1, title: "Classic Leather Backpack", price: 109.95, image: "https://fakestoreapi.com/img/81fPKd-2AYL._AC_SL1500_.jpg" },
  { id: 2, title: "Slim Fit T-Shirt", price: 22.3, image: "https://fakestoreapi.com/img/71-3HjGNDUL._AC_SY879._SX._UX._SY._UY_.jpg" },
  { id: 3, title: "Men's Cotton Jacket", price: 55.99, image: "https://fakestoreapi.com/img/71li-ujtlUL._AC_UX679_.jpg" },
  { id: 4, title: "Men's Casual Slim Fit", price: 15.99, image: "https://fakestoreapi.com/img/71YXzeOuslL._AC_UY879_.jpg" },
  { id: 5, title: "Gold & Silver Dragon Chain Bracelet", price: 695, image: "https://fakestoreapi.com/img/71pWzhdJNwL._AC_UL640_QL65_ML3_.jpg" },
  { id: 6, title: "Solid Gold Petite Micropave", price: 168, image: "https://fakestoreapi.com/img/61sbMiUnoGL._AC_UL640_QL65_ML3_.jpg" },
];

const ADMIN_PASSWORD = "admin";

// --- LOCALSTORAGE HELPERS ---
const getFromStorage = <T,>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    if (item) {
        return JSON.parse(item);
    }
    // If no item, set the default value in storage for next time
    localStorage.setItem(key, JSON.stringify(defaultValue));
    return defaultValue;
  } catch (e) {
    console.error(`Error reading from localStorage key “${key}”:`, e);
    return defaultValue;
  }
};

const saveToStorage = <T,>(key:string, value: T) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.error(`Error saving to localStorage key “${key}”:`, e);
    }
}


const App = () => {
  // --- STATE MANAGEMENT ---
  const [products, setProducts] = useState<Product[]>(() => getFromStorage('products', mockProducts));
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>(() => getFromStorage('orders', []));
  
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Modal states
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showOrders, setShowOrders] = useState(false);


  // --- PERSISTENCE ---
  useEffect(() => {
    saveToStorage('products', products);
  }, [products]);

  useEffect(() => {
    saveToStorage('orders', orders);
  }, [orders]);


  // --- COMPUTED VALUES ---
  const cartItemCount = useMemo(() => {
    return cart.reduce((count, item) => count + item.quantity, 0);
  }, [cart]);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  }, [cart]);


  // --- CART FUNCTIONS ---
  const addToCart = (product: Product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prevCart, { ...product, quantity: 1 }];
      }
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (productId: number, amount: number) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.id === productId) {
            const newQuantity = item.quantity + amount;
            return newQuantity > 0 ? { ...item, quantity: newQuantity } : null;
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null);
    });
  };

  const removeFromCart = (productId: number) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== productId));
  };


  // --- ORDER FUNCTIONS ---
  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    const newOrder: Order = {
        id: Date.now(),
        items: cart,
        total: cartSubtotal,
        date: new Date().toLocaleString()
    };
    setOrders(prevOrders => [newOrder, ...prevOrders]);
    setCart([]);
    setIsCartOpen(false);
    alert('Order placed successfully!');
  }


  // --- ADMIN FUNCTIONS ---
  const handleAdminLogin = (password: string) => {
    if (password === ADMIN_PASSWORD) {
      setIsAdmin(true);
      setShowAdminLogin(false);
    } else {
      alert("Incorrect password");
    }
  };

  const handleLogout = () => setIsAdmin(false);

  const handleSaveProduct = (product: Omit<Product, 'id'> & { id?: number }) => {
    if(product.id) { // Editing existing product
        setProducts(products.map(p => p.id === product.id ? {...p, ...product} : p));
    } else { // Adding new product
        const newProduct = { ...product, id: Date.now() };
        setProducts([...products, newProduct]);
    }
    closeProductForm();
  };

  const handleDeleteProduct = (productId: number) => {
    if(window.confirm('Are you sure you want to delete this product?')){
        setProducts(products.filter(p => p.id !== productId));
    }
  }

  const openProductForm = (product: Product | null) => {
    setEditingProduct(product);
    setShowProductForm(true);
  };

  const closeProductForm = () => {
    setEditingProduct(null);
    setShowProductForm(false);
  }


  // --- RENDER ---
  return (
    <>
      <header>
        <h1>Mobile Shop</h1>
        <div className="header-controls">
          {isAdmin ? (
            <>
              <button className="admin-button" onClick={() => openProductForm(null)}>Add Product</button>
              <button className="admin-button" onClick={() => setShowOrders(true)}>View Orders</button>
              <button className="admin-button" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <button className="admin-button" onClick={() => setShowAdminLogin(true)}>Admin Login</button>
          )}
          <button
            className="cart-button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open cart with ${cartItemCount} items`}
          >
            <svg className="cart-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c.51 0 .962-.343 1.087-.835l1.823-6.831a.75.75 0 0 0-.678-.915H5.617M6 18h15a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25Zm10.5-11.25h.008v.008h-.008V6.75Zm-3.75 0h.008v.008h-.008V6.75Z" />
            </svg>
            {cartItemCount > 0 && <span className="cart-badge">{cartItemCount}</span>}
          </button>
        </div>
      </header>
      <main>
        <div className="product-grid" role="list">
          {products.map((product) => (
            <div className="product-card" key={product.id} role="listitem">
              {isAdmin && (
                <div className="admin-product-controls">
                  <button className="admin-product-btn edit" onClick={() => openProductForm(product)} aria-label={`Edit ${product.title}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>
                  </button>
                  <button className="admin-product-btn delete" onClick={() => handleDeleteProduct(product.id)} aria-label={`Delete ${product.title}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
                  </button>
                </div>
              )}
              <div className="product-image-container">
                <img src={product.image} alt={product.title} className="product-image" />
              </div>
              <div className="product-info">
                <h3 className="product-name">{product.title}</h3>
                <p className="product-price">${product.price.toFixed(2)}</p>
                <button className="add-to-cart-btn" onClick={() => addToCart(product)}>Add to Cart</button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Cart Sidebar */}
      <div className={`cart-overlay ${isCartOpen ? "open" : ""}`} onClick={() => setIsCartOpen(false)} aria-hidden={!isCartOpen}/>
      <aside className={`cart-sidebar ${isCartOpen ? "open" : ""}`} role="dialog" aria-modal="true" aria-labelledby="cart-heading">
        <div className="cart-header">
          <h2 id="cart-heading">Your Cart</h2>
          <button className="close-cart-btn" onClick={() => setIsCartOpen(false)} aria-label="Close cart">&times;</button>
        </div>
        <div className="cart-items">
          {cart.length === 0 ? (
            <p className="cart-empty-message">Your cart is empty.</p>
          ) : (
            cart.map((item) => (
              <div className="cart-item" key={item.id}>
                <img src={item.image} alt={item.title} className="cart-item-image" />
                <div className="cart-item-details">
                  <p className="cart-item-name">{item.title}</p>
                  <p className="cart-item-price">${item.price.toFixed(2)}</p>
                  <div className="quantity-controls">
                    <button className="quantity-btn" onClick={() => updateQuantity(item.id, -1)} aria-label={`Decrease quantity of ${item.title}`}>-</button>
                    <span>{item.quantity}</span>
                    <button className="quantity-btn" onClick={() => updateQuantity(item.id, 1)} aria-label={`Increase quantity of ${item.title}`}>+</button>
                  </div>
                </div>
                <button className="remove-item-btn" onClick={() => removeFromCart(item.id)} aria-label={`Remove ${item.title} from cart`}>Remove</button>
              </div>
            ))
          )}
        </div>
        {cart.length > 0 && (
          <div className="cart-footer">
            <div className="subtotal">
              <span>Subtotal</span>
              <span>${cartSubtotal.toFixed(2)}</span>
            </div>
            <button className="checkout-btn" onClick={handlePlaceOrder}>Place Order</button>
          </div>
        )}
      </aside>

      {/* Admin Modals */}
      {showAdminLogin && <AdminLoginModal onLogin={handleAdminLogin} onClose={() => setShowAdminLogin(false)} />}
      {showProductForm && <ProductFormModal product={editingProduct} onSave={handleSaveProduct} onClose={closeProductForm}/>}
      {showOrders && <OrdersModal orders={orders} onClose={() => setShowOrders(false)} />}
    </>
  );
};

// --- MODAL COMPONENTS ---
const AdminLoginModal = ({ onLogin, onClose }) => {
    const [password, setPassword] = useState('');
    const handleSubmit = (e) => {
        e.preventDefault();
        onLogin(password);
    }
    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="modal-header">
                    <h2>Admin Login</h2>
                    <button onClick={onClose} className="modal-close-btn">&times;</button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <input type="password" id="password" value={password} onChange={e => setPassword(e.target.value)} required autoFocus />
                    </div>
                    <div className="modal-actions">
                        <button type="submit" className="modal-btn btn-primary">Login</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

const ProductFormModal = ({ product, onSave, onClose }) => {
    const [title, setTitle] = useState(product?.title || '');
    const [price, setPrice] = useState(product?.price || '');
    const [image, setImage] = useState(product?.image || '');
    const isEditing = !!product;

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({ id: product?.id, title, price: parseFloat(price), image });
    }
    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="modal-header">
                    <h2>{isEditing ? 'Edit Product' : 'Add Product'}</h2>
                    <button onClick={onClose} className="modal-close-btn">&times;</button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="title">Product Name</label>
                        <input type="text" id="title" value={title} onChange={e => setTitle(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="price">Price</label>
                        <input type="number" id="price" value={price} onChange={e => setPrice(e.target.value)} required min="0" step="0.01" />
                    </div>
                    <div className="form-group">
                        <label htmlFor="image">Image URL</label>
                        <input type="url" id="image" value={image} onChange={e => setImage(e.target.value)} required />
                    </div>
                    <div className="modal-actions">
                        <button type="submit" className="modal-btn btn-primary">Save Product</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const OrdersModal = ({ orders, onClose }) => {
    return (
        <div className="modal-overlay">
            <div className="modal-content orders-modal-content">
                 <div className="modal-header">
                    <h2>Customer Orders</h2>
                    <button onClick={onClose} className="modal-close-btn">&times;</button>
                </div>
                <div className="order-list">
                    {orders.length === 0 ? (
                        <p>No orders yet.</p>
                    ) : (
                        orders.map(order => (
                            <div key={order.id} className="order-item">
                                <div className="order-item-header">
                                    <p>Order #{order.id}</p>
                                    <p>{order.date}</p>
                                    <p>Total: ${order.total.toFixed(2)}</p>
                                </div>
                                <ul className="order-product-list">
                                    {order.items.map(item => (
                                        <li key={item.id}>
                                            <span>{item.title} (x{item.quantity})</span>
                                            <span>${(item.price * item.quantity).toFixed(2)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
