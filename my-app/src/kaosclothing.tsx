import React, { useState, useEffect, useRef } from "react"
import { Search, User, ShoppingBag, ArrowLeft, Lock, Settings, Menu, Plus, Trash2, Edit2, X } from "lucide-react"
import { FaWhatsapp, FaTiktok, FaFacebookF, FaEnvelope } from "react-icons/fa"
// @ts-ignore
import CryptoJS from 'crypto-js'
// @ts-ignore
import "./Kaos.css"

// ===== CONFIG =====
// @ts-ignore
const PAYFAST_MERCHANT_ID = import.meta.env.VITE_PAYFAST_MERCHANT_ID || "10000100"
// @ts-ignore
const PAYFAST_MERCHANT_KEY = import.meta.env.VITE_PAYFAST_MERCHANT_KEY || "46f0cd694581a"
// @ts-ignore
const PAYFAST_PASSPHRASE = import.meta.env.VITE_PAYFAST_PASSPHRASE || ""
// @ts-ignore
const PAYFAST_URL = import.meta.env.VITE_PAYFAST_URL || "https://sandbox.payfast.co.za/eng/process"
const PAXI_FEE = 59.99
const ADMIN_PASSWORD = "kaos2026"
const ADMIN_EMAIL = "mohlalakagisho881@gmail.com"
const BANK_ACCOUNT_NUMBER = "2256226650"

const AVAILABLE_COLORS = [
  { name: "White", hex: "#FFFFFF" },
  { name: "Cream", hex: "#F5F5DC" },
  { name: "Pink", hex: "#FFC0CB" },
  { name: "Black", hex: "#000000" },
  { name: "Brown", hex: "#8B4513" },
  { name: "Grey", hex: "#808080" },
  { name: "Blue", hex: "#1E3A8A" },
]

const AVAILABLE_SIZES = ["S", "M", "L", "XL", "XXL", "One Size"]
const CATEGORIES = ["T-Shirts", "Hoodies", "Pants", "Tracksuits", "Hats & Caps", "Shorts"]

type ProductVariant = {
  color: string
  sizes: string[]
  hex?: string
  image?: string
}

type Product = {
  id: string
  name: string
  price: number
  image: string
  slug: string
  category: string
  description?: string
  variants: ProductVariant[]
  featured?: boolean
  tag?: "new" | "hot" | "attractive"
}

type CartItem = Product & {
  selectedColor: string
  selectedSize: string
  quantity: number
}
type OrderItem = {
  id: string
  name: string
  price: number
  selectedColor: string
  selectedSize: string
  quantity: number
}

type UserProfile = {
  fullName: string
  email: string
  phone: string
  province: string
  town: string
  pepStore: string
  paxiCode: string
}

type Order = {
  id: string
  items: OrderItem[]
  total: number
  subtotal: number
  paxiFee: number
  user: UserProfile
  date: string
  status: "pending" | "paid" | "shipped" | "completed"
}

function generateSignature(data: any, passPhrase: string) {
  const filteredData: any = {}
  for (let key in data) {
    if (data.hasOwnProperty(key) && data[key]!== "" && data[key]!== null && data[key]!== undefined && key!== "signature") {
      filteredData[key] = data[key].toString().trim()
    }
  }

  const sortedKeys = Object.keys(filteredData).sort()
  let pfOutput = ""
  sortedKeys.forEach(key => {
    pfOutput += `${key}=${encodeURIComponent(filteredData[key]).replace(/%20/g, "+")}&`
  })

  let getString = pfOutput.slice(0, -1)
  if (passPhrase && passPhrase.trim()!== "") {
    getString += `&passphrase=${encodeURIComponent(passPhrase.trim()).replace(/%20/g, "+")}`
  }

  return CryptoJS.MD5(getString).toString()
}

export default function Kaos() {
  const [page, setPage] = useState<"home" | "checkout" | "product" | "success" | "admin">("home")
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [selectedColor, setSelectedColor] = useState("")
  const [selectedSize, setSelectedSize] = useState("")
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isAddingToCart, setIsAddingToCart] = useState(false)
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null)
  const [showPaxiLocator, setShowPaxiLocator] = useState(false)

  const [lastOrder, setLastOrder] = useState<Order | null>(() => {
    try {
      const saved = localStorage.getItem("kaos-last-order")
      return saved? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem("kaos-products")
      return saved? JSON.parse(saved) : [
        {
          id: "1",
          name: "Oversized Tee",
          price: 449.99,
          image: "/whitetee.png",
          slug: "oversized-tee",
          category: "T-Shirts",
          description: "Heavy 240gsm cotton. Oversized fit. LE DESORDRE.",
          tag: "new",
          variants: [
            { color: "White", sizes: ["S", "M", "L", "XL", "XXL"], hex: "#FFFFFF", image: "/whitetee.png" },
            { color: "Cream", sizes: ["S", "M", "L", "XL"], hex: "#F5F5DC", image: "/creamtee.png" },
            { color: "Black", sizes: ["S", "M", "L", "XL", "XXL"], hex: "#000000", image: "/blacktee.png" },
          ]
        },
        {
          id: "2",
          name: "KAOS Mafia Tracksuit Set",
          price: 1219.99,
          image: "/tracksuit.png",
          slug: "tracksuit",
          category: "Tracksuits",
          description: "Heavyweight fleece tracksuit. Embroidered KAOS logo.",
          tag: "hot",
          variants: [
            { color: "Black", sizes: ["S", "M", "L", "XL", "XXL"], hex: "#000000", image: "/tracksuit.png" },
            { color: "Grey", sizes: ["M", "L", "XL"], hex: "#808080", image: "/greytracksuit.png" },
          ]
        },
        {
          id: "3",
          name: "KAOS Panel Cap",
          price: 159.99,
          image: "/cap.png",
          slug: "snapback-cap",
          category: "Hats & Caps",
          description: "Structured snapback with embroidered logo",
          tag: "attractive",
          variants: [
            { color: "Black", sizes: ["One Size"], hex: "#000000", image: "/cap.png" },
            { color: "White", sizes: ["One Size"], hex: "#FFFFFF", image: "/whitecap.png" }
          ]
        },
        {
          id: "4",
          name: "KAOS Heavyweight Sweat Shorts",
          price: 309.99,
          image: "/shorts.png",
          slug: "shorts",
          category: "Shorts",
          description: "Heavy 240gsm cotton sweatshorts with a relaxed above-knee fit.",
          tag: "new",
          variants: [
            { color: "Black", sizes: ["S", "M", "L", "XL"], hex: "#000000", image: "/shorts.png" },
            { color: "Blue", sizes: ["S", "M", "L"], hex: "#1E3A8A", image: "/blueshorts.png" },
          ]
        },
      ]
    } catch {
      return []
    }
  })

  const [allOrders, setAllOrders] = useState<Order[]>([])

  const [adminAuthenticated, setAdminAuthenticated] = useState(false)
  const [adminTab, setAdminTab] = useState<"orders" | "products">("orders")
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [showProductModal, setShowProductModal] = useState(false)

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem("kaos-cart")
      return saved? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [showCart, setShowCart] = useState(false)
  const [showProductsDropdown, setShowProductsDropdown] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string>("All")
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [showSearch, setShowSearch] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem("kaos-user")
      return saved? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const shopRef = useRef<HTMLDivElement>(null)
  const aboutRef = useRef<HTMLDivElement>(null)
  const contactRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (selectedProduct && selectedProduct.variants.length > 0) {
      const firstVariant = selectedProduct.variants[0]
      setSelectedColor(firstVariant.color)
      setSelectedSize(firstVariant.sizes[0])
      setCurrentImageIndex(0)
    }
  }, [selectedProduct])

  const currentVariant = selectedProduct?.variants.find(v => v.color === selectedColor)
  const availableSizes = currentVariant?.sizes || []
  const productImages = selectedProduct?.variants.map(v => v.image || selectedProduct.image) || []

  useEffect(() => {
    if (selectedColor && availableSizes.length > 0) {
      if (!availableSizes.includes(selectedSize)) {
        setSelectedSize(availableSizes[0])
      }
      const variantIndex = selectedProduct?.variants.findIndex(v => v.color === selectedColor)
      if (variantIndex!== undefined && variantIndex >= 0) {
        setCurrentImageIndex(variantIndex)
      }
    }
  }, [selectedColor, availableSizes, selectedSize, selectedProduct])

  useEffect(() => {
  try {
    // Don’t strip Cloudinary URLs — only strip base64 data URLs
    const productsToSave = products.map(p => ({
     ...p,
      image: p.image.startsWith('data:')? '' : p.image,
      variants: p.variants.map(v => ({
       ...v,
        image: v.image?.startsWith('data:')? '' : v.image
      }))
    }))
    localStorage.setItem("kaos-products", JSON.stringify(productsToSave))
  } catch (err) {
    console.error("Failed to save products:", err)
    if (err instanceof Error && err.name === 'QuotaExceededError') {
      alert("Storage full! Delete an old product or use smaller images.")
    }
  }
}, [products])

  useEffect(() => {
    localStorage.setItem("kaos-cart", JSON.stringify(cartItems))
  }, [cartItems])

  useEffect(() => {
    if (lastOrder) {
      try {
        localStorage.setItem("kaos-last-order", JSON.stringify(lastOrder))
      } catch (err) {
        console.error("Could not save last order to storage")
      }
    }
  }, [lastOrder])

  useEffect(() => {
    try {
      const productsWithoutImages = products.map(p => ({
      ...p,
        image: p.image.startsWith('data:')? '' : p.image,
        variants: p.variants.map(v => ({
        ...v,
          image: v.image?.startsWith('data:')? '' : v.image
        }))
      }))
      localStorage.setItem("kaos-products", JSON.stringify(productsWithoutImages))
    } catch (err) {
      console.error("Failed to save products:", err)
    }
  }, [products])

  useEffect(() => {
    if (user) {
      localStorage.setItem("kaos-user", JSON.stringify(user))
    }
  }, [user])

  const categories: string[] = ["All",...CATEGORIES]

  const filteredProducts = products.filter(p =>
  p.featured === true && // only featured
  (selectedCategory === "All" || p.category === selectedCategory) &&
  (searchQuery === "" || p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.category.toLowerCase().includes(searchQuery.toLowerCase()))
)

  const handleQuickAdd = (product: Product, color: string, size: string) => {
    setIsAddingToCart(true)
    setTimeout(() => {
      const itemId = `${product.id}-${color}-${size}`
      const existingIndex = cartItems.findIndex(
        item => `${item.id}-${item.selectedColor}-${item.selectedSize}` === itemId
      )

      if (existingIndex >= 0) {
        const newCart = [...cartItems]
        newCart[existingIndex].quantity += 1
        setCartItems(newCart)
      } else {
        const cartItem: CartItem = {
        ...product,
          selectedColor: color,
          selectedSize: size,
          quantity: 1
        }
        setCartItems(prev => [...prev, cartItem])
      }
      setShowCart(true)
      setIsAddingToCart(false)
    }, 400)
  }

  const removeItem = (index: number) => {
    setCartItems(prev => prev.filter((_, i) => i!== index))
  }

  const increaseQty = (index: number) => {
    const newCart = [...cartItems]
    newCart[index].quantity += 1
    setCartItems(newCart)
  }

  const decreaseQty = (index: number) => {
    const newCart = [...cartItems]
    if (newCart[index].quantity > 1) {
      newCart[index].quantity -= 1
      setCartItems(newCart)
    } else {
      removeItem(index)
    }
  }

  const totalPrice = cartItems.reduce((t, item) => t + item.price * item.quantity, 0)

  const handleLogout = () => {
    setUser(null)
    localStorage.removeItem("kaos-user")
    setShowAuthModal(false)
  }

  const scrollToShop = () => {
    setPage("home")
    setShowProductsDropdown(true)
    setTimeout(() => {
      shopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 100)
  }

  const scrollToAbout = () => {
    setPage("home")
    setTimeout(() => {
      aboutRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 100)
  }

  const scrollToContact = () => {
    setPage("home")
    setTimeout(() => {
      contactRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 100)
  }

  const goToProduct = (product: Product) => {
    setSelectedProduct(product)
    setPage("product")
    window.history.pushState({}, "", `/product/${product.slug}`)
  }

  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    setAllOrders(prev => prev.map(order =>
      order.id === orderId? {...order, status } : order
    ))
  }

  const handleManualCheckout = () => {
    if (!user) {
      setShowAuthModal(true)
      return
    }
    if (cartItems.length === 0) return

    const subtotal = totalPrice
    const grandTotal = subtotal + PAXI_FEE
    const orderId = `KAOS-${Date.now()}`

    const lightweightItems: OrderItem[] = cartItems.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      selectedColor: item.selectedColor,
      selectedSize: item.selectedSize,
      quantity: item.quantity,
    }))

    const newOrder: Order = {
      id: orderId,
      items: lightweightItems,
      total: grandTotal,
      subtotal: subtotal,
      paxiFee: PAXI_FEE,
      user: user,
      date: new Date().toLocaleDateString('en-ZA'),
      status: "pending"
    }

    setAllOrders(prev => [newOrder,...prev].slice(0, 20))
    setLastOrder(newOrder)
    setPendingOrder(newOrder)
    setPage("success")
    setCartItems([])
    setShowCart(false)
  }

  const saveProduct = (product: Product) => {
    if (editingProduct) {
      setProducts(prev => prev.map(p => p.id === product.id? product : p))
    } else {
      setProducts(prev => [...prev, {...product, id: Date.now().toString() }])
    }
    setShowProductModal(false)
    setEditingProduct(null)
  }

  const deleteProduct = (id: string) => {
    if (window.confirm("Delete this product?")) {
      setProducts(prev => prev.filter(p => p.id!== id))
    }
  }

  if (page === "admin") {
    if (!adminAuthenticated) {
      return (
        <div className="admin-login">
          <div className="admin-login-box">
            <Lock size={48} />
            <h1>KAOS Admin</h1>
            <form onSubmit={(e) => {
              e.preventDefault()
              const form = e.currentTarget
              const pwd = (form.elements.namedItem('password') as HTMLInputElement).value
              if (pwd === ADMIN_PASSWORD) {
                setAdminAuthenticated(true)
              } else {
                alert("Wrong password")
              }
            }}>
              <input
                name="password"
                type="password"
                placeholder="Enter password"
              />
              <button type="submit">Login</button>
            </form>
            <button
              className="back-home"
              onClick={() => {
                setPage("home")
                window.history.pushState({}, "", "/")
              }}
            >
              Back to Site
            </button>
          </div>
        </div>
      )
    }

    const totalRevenue = allOrders.reduce((sum, order) => sum + order.total, 0)
    const paidOrders = allOrders.filter(o => o.status === "paid").length

    return (
      <div className="admin-dashboard">
        <div className="admin-header">
          <h1>KAOS Admin Dashboard</h1>
          <button onClick={() => {
            setAdminAuthenticated(false)
            setPage("home")
            window.history.pushState({}, "", "/")
          }}>Logout</button>
        </div>

        <div className="admin-tabs">
          <button className={adminTab === "orders"? "active" : ""} onClick={() => setAdminTab("orders")}>Orders</button>
          <button className={adminTab === "products"? "active" : ""} onClick={() => setAdminTab("products")}>Products</button>
        </div>

        {adminTab === "orders" && (
          <>
            <div className="admin-stats">
              <div className="stat-card">
                <h3>Total Orders</h3>
                <p className="stat-number">{allOrders.length}</p>
              </div>
              <div className="stat-card">
                <h3>Paid Orders</h3>
                <p className="stat-number">{paidOrders}</p>
              </div>
              <div className="stat-card">
                <h3>Total Revenue</h3>
                <p className="stat-number">R{totalRevenue.toFixed(2)}</p>
              </div>
            </div>

            <div className="admin-orders">
              <h2>All Orders</h2>
              {allOrders.length === 0? (
                <p className="no-orders">No orders yet</p>
              ) : (
                <div className="orders-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>PEP Store</th>
                        <th>Paxi Code</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allOrders.map((order) => (
                        <tr key={order.id}>
                          <td>{order.id}</td>
                          <td>{order.date}</td>
                          <td>
                            <div>{order.user.fullName}</div>
                            <div className="small">{order.user.email}</div>
                            <div className="small">{order.user.phone}</div>
                          </td>
                          <td>
                            {order.items.map((item, i) => (
                              <div key={i} className="admin-item">
                                {item.name} — {item.selectedColor}/{item.selectedSize}
                              </div>
                            ))}
                          </td>
                          <td>R{order.total.toFixed(2)}</td>
                          <td>{order.user.pepStore}</td>
                          <td><strong>{order.user.paxiCode}</strong></td>
                          <td>
                            <span className={`status status-${order.status}`}>
                              {order.status}
                            </span>
                          </td>
                          <td>
                            <select
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order.id, e.target.value as Order['status'])}
                            >
                              <option value="pending">Pending</option>
                              <option value="paid">Paid</option>
                              <option value="shipped">Shipped</option>
                              <option value="completed">Completed</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
        {adminTab === "products" && (
          <div className="admin-products">
            <div className="admin-products-header">
              <h2>Manage Products</h2>
              <button className="add-product-btn" onClick={() => {
                setEditingProduct(null)
                setShowProductModal(true)
              }}>
                <Plus size={16} /> Add Product
              </button>
            </div>

            <div className="products-admin-grid">
              {products.map((product) => (
                <div key={product.id} className="product-admin-card">
                  {product.featured && <div className="featured-badge">HOT</div>}
                  <img src={product.variants[0]?.image || product.image} alt={product.name} />
                  <h3>{product.name}</h3>
                  <p className="admin-category">{product.category}</p>
                  <p className="admin-price">R{product.price.toFixed(2)}</p>
                  <div className="admin-variants">
                    {product.variants.map((v, i) => (
                      <div key={i} className="admin-variant">
                        <span style={{ backgroundColor: v.hex }} className="admin-color-dot"></span>
                        {v.color}: {v.sizes.join(", ")}
                      </div>
                    ))}
                  </div>
                  <div className="admin-product-actions">
                    <button onClick={() => {
                      setEditingProduct(product)
                      setShowProductModal(true)
                    }}>
                      <Edit2 size={14} /> Edit
                    </button>
                    <button className="delete" onClick={() => deleteProduct(product.id)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showProductModal && (
          <ProductModal
            product={editingProduct}
            onSave={saveProduct}
            onClose={() => {
              setShowProductModal(false)
              setEditingProduct(null)
            }}
          />
        )}
      </div>
    )
  }

  if (page === "success") {
    return (
      <div className="order-success">
        <div className="success-content">
          <div className="success-icon">✓</div>
          <h1>Order Confirmed</h1>
          <p className="success-subtitle">LE DESORDRE</p>

          {lastOrder && (
            <>
              <div className="order-details">
                <div className="order-line">
                  <span>Order ID:</span>
                  <strong>{lastOrder.id}</strong>
                </div>
                <div className="order-line">
                  <span>Total:</span>
                  <strong>R{lastOrder.total.toFixed(2)}</strong>
                </div>
                <div className="order-line">
                  <span>Delivery To:</span>
                  <strong>{lastOrder.user.pepStore}</strong>
                </div>
                <div className="order-line">
                  <span>Paxi Code:</span>
                  <strong>{lastOrder.user.paxiCode}</strong>
                </div>
                <div className="order-line">
                  <span>Email:</span>
                  <strong>{lastOrder.user.email}</strong>
                </div>
              </div>

              <div className="eft-payment-box">
                <h1>Pay via EFT</h1>
                <p className="order-id">Order ID: <strong>{lastOrder.id}</strong></p>
                <p className="eft-total">Amount: R{lastOrder.total.toFixed(2)}</p>

                <div className="bank-details">
                  <h3>Bank Details:</h3>
                  <div className="bank-info">
                    <img src="/capitec.webp" alt="Capitec Bank" className="bank-logo" />
                    <div>
                      <p><strong>Bank:</strong> Capitec Bank</p>
                      <p><strong>Account Name:</strong> KAOS CLOTHING PTY LTD</p>
                      <p><strong>Account Number:</strong> {BANK_ACCOUNT_NUMBER}</p>
                      <p><strong>Branch Code:</strong> 470010</p>
                      <p><strong>Account Type:</strong> Business Account</p>
                      <p><strong>Reference:</strong> <span style={{wordBreak: 'break-all'}}>{lastOrder.id}</span></p>
                    </div>
                  </div>
                </div>

                <div className="eft-instructions">
                  <p><strong>IMPORTANT:</strong></p>
                  <p>1. Use <strong>{lastOrder.id}</strong> as your payment reference</p>
                  <p>2. Pay the exact amount: R{lastOrder.total.toFixed(2)}</p>
                  <p>3. Email proof of payment to: <strong>{ADMIN_EMAIL}</strong></p>
                  <p>4. Include your order ID in the email subject</p>
                  <p>5. We'll confirm payment within 24 hours and ship to {lastOrder.user.pepStore}</p>
                </div>

                <a
                  href={`mailto:${ADMIN_EMAIL}?subject=Payment Proof - ${lastOrder.id}&body=Hi KAOS,%0D%0A%0D%0AI have paid for order ${lastOrder.id}.%0D%0AAmount: R${lastOrder.total.toFixed(2)}%0D%0A%0D%0AProof of payment attached.`}
                  className="email-proof-btn"
                >
                  <FaEnvelope /> Email Proof of Payment
                </a>

                <button onClick={() => {
                  setPage("home")
                  window.history.pushState({}, "", "/")
                }}>
                  Back to Shop
                </button>
              </div>

              <div className="order-items">
                <h3>Items Ordered</h3>
                {lastOrder.items.map((item, i) => {
                  const product = products.find(p => p.id === item.id)
                  const variant = product?.variants.find(v => v.color === item.selectedColor)
                  const imgSrc = variant?.image || product?.image || '/placeholder.png'
                  
                  return (
                    <div key={i} className="order-item">
                      <img src={imgSrc} alt={item.name} />
                      <div>
                        <p>{item.name}</p>
                        <p className="cart-variant">{item.selectedColor} / {item.selectedSize}</p>
                        <span>R{item.price.toFixed(2)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="success-note">
                <p><strong>What's next?</strong></p>
                <p>1. You'll get an email confirmation at {lastOrder.user.email}</p>
                <p>2. We ship via Paxi in 5-7 days after payment clears</p>
                <p>3. PEP will SMS you when your parcel arrives at {lastOrder.user.pepStore}</p>
                <p>4. Collect with your ID + Paxi code: {lastOrder.user.paxiCode}</p>
              </div>
            </>
          )}

          <button
            className="back-home-btn"
            onClick={() => {
              setPage("home")
              window.history.pushState({}, "", "/")
            }}
          >
            Continue Shopping
          </button>

          <a href="https://wa.me/27795755129" target="_blank" className="support-link">
            Questions? WhatsApp us
          </a>
        </div>
      </div>
    )
  }
  if (page === "checkout") {
    const subtotal = totalPrice
    const grandTotal = subtotal + PAXI_FEE

    return (
      <div className="checkout">
        <h1>Checkout</h1>

        {cartItems.map((item, i) => (
          <div key={i} className="checkout-item">
            <img src={item.image} alt={item.name} />
            <div>
              <p>{item.name}</p>
              <p className="cart-variant">{item.selectedColor} / {item.selectedSize}</p>
              <span>R{item.price.toFixed(2)}</span>
            </div>
          </div>
        ))}

        <div className="checkout-summary">
          <div className="checkout-line">
            <span>Subtotal:</span>
            <span>R{subtotal.toFixed(2)}</span>
          </div>
          <div className="checkout-line">
            <span>Paxi Delivery (5-7 days):</span>
            <span>R{PAXI_FEE.toFixed(2)}</span>
          </div>
          <div className="checkout-total">
            <span>Total:</span>
            <strong>R{grandTotal.toFixed(2)}</strong>
          </div>
        </div>

        <div className="paxi-notice">
          <p><strong>Payment Method:</strong> Manual EFT. You'll get bank details after placing order.</p>
        </div>

        <button
          className="place-order-btn"
          onClick={handleManualCheckout}
          disabled={cartItems.length === 0}
        >
          PLACE ORDER R{grandTotal.toFixed(2)}
        </button>

        <button onClick={() => {
          setPage("home")
          window.history.pushState({}, "", "/")
        }}>Back to Shop</button>
      </div>
    )
  }

  if (page === "product" && selectedProduct) {
    return (
      <div className="product-detail">
        <nav>
          <div className="leftside">
            <Menu className="mobile-menu-icon" onClick={() => setShowMobileMenu(true)} />
            <h1
              onClick={() => {
                setPage("home")
                window.history.pushState({}, "", "/")
                window.scrollTo({ top: 0, behavior: 'smooth' })
                setShowProductsDropdown(false)
              }}
              style={{ cursor: 'pointer' }}
            >
              KAOS
            </h1>
          </div>

          <div className="centerside desktop-only">
            <a href="#" onClick={(e) => { e.preventDefault(); scrollToShop() }}>SHOP</a>
            <a href="#" onClick={(e) => { e.preventDefault(); scrollToAbout() }}>ABOUT</a>
            <a href="#" onClick={(e) => { e.preventDefault(); scrollToContact() }}>CONTACT</a>
          </div>

          <div className="rightside">
            <Search onClick={() => setShowSearch(!showSearch)} />
            {user?.email === ADMIN_EMAIL && (
              <button className="icon-link" onClick={() => {
                setPage("admin")
                window.history.pushState({}, "", "/admin")
              }}>
                <Settings />
              </button>
            )}
            <button className="icon-link" onClick={() => setShowAuthModal(true)}>
              {user? <div className="user-initials">{user.fullName.charAt(0)}</div> : <User />}
            </button>
            <button className="icon-link" onClick={() => setShowCart(true)}>
              <ShoppingBag />
              <span className="cart-count">{cartItems.length}</span>
            </button>
          </div>

          {showSearch && (
            <div className="search-overlay" onClick={() => setShowSearch(false)}>
              <div className="search-container" onClick={(e) => e.stopPropagation()}>
                <Search className="search-icon" />
                <input
                  type="text"
                  placeholder="SEARCH PRODUCTS..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  className="search-input"
                />
                <button className="search-close" onClick={() => {setShowSearch(false); setSearchQuery('')}}>
                  ×
                </button>
              </div>
              {searchQuery && (
                <div className="search-results">
                  {products
                  .filter(p =>
                      p.name.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                  .map((p, i) => (
                      <div
                        key={i}
                        className="search-result-item"
                        onClick={() => {
                          goToProduct(p);
                          setShowSearch(false);
                          setSearchQuery('');
                        }}
                      >
                        <img src={p.image} alt={p.name} />
                        <div>
                          <p className="result-name">{p.name}</p>
                          <p className="result-price">R{p.price.toFixed(2)}</p>
                        </div>
                      </div>
                    ))
                  }
                  {products.filter(p =>
                    p.name.toLowerCase().includes(searchQuery.toLowerCase())
                  ).length === 0 && (
                    <p className="no-results">No products found for "{searchQuery}"</p>
                  )}
                </div>
              )}
            </div>
          )}
        </nav>

        {showMobileMenu && (
          <>
            <div className="modal-overlay" onClick={() => setShowMobileMenu(false)} />
            <div className="mobile-menu">
              <div className="mobile-menu-header">
                <h2>KAOS</h2>
                <ArrowLeft onClick={() => setShowMobileMenu(false)} />
              </div>
              <a onClick={() => {scrollToShop(); setShowMobileMenu(false)}}>SHOP</a>
              <a onClick={() => {scrollToAbout(); setShowMobileMenu(false)}}>ABOUT</a>
              <a onClick={() => {scrollToContact(); setShowMobileMenu(false)}}>CONTACT</a>
            </div>
          </>
        )}

        <div className="product-detail-content">
          <div className="product-gallery">
            <div className="main-image">
              <img src={productImages[currentImageIndex]} alt={selectedProduct.name} />
            </div>
            {productImages.length > 1 && (
              <div className="thumbnail-row">
                {productImages.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    className={currentImageIndex === i? 'active' : ''}
                    onClick={() => setCurrentImageIndex(i)}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="product-detail-info">
            <p className="product-category">{selectedProduct.category}</p>
            <h1>{selectedProduct.name}</h1>
            <p className="product-price">R{selectedProduct.price.toFixed(2)}</p>
            <p className="product-description">{selectedProduct.description}</p>

            <div className="variant-selectors">
              <div className="variant-group">
                <label>Color: <strong>{selectedColor}</strong></label>
                <div className="color-swatches">
                  {selectedProduct.variants.map((v, i) => (
                    <button
                      key={v.color}
                      className={`color-swatch ${selectedColor === v.color? 'active' : ''}`}
                      style={{ backgroundColor: v.hex || '#ccc' }}
                      onClick={() => {
                        setSelectedColor(v.color)
                        setCurrentImageIndex(i)
                      }}
                      title={v.color}
                    />
                  ))}
                </div>
              </div>

              <div className="variant-group">
                <label>Size:</label>
                <div className="size-buttons">
                  {AVAILABLE_SIZES.map((size) => (
                    <button
                      key={size}
                      className={`size-btn ${selectedSize === size? 'active' : ''}`}
                      disabled={!availableSizes.includes(size)}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {availableSizes.length === 0 && (
                  <p className="text-sm text-red-500 mt-2">Out of stock in {selectedColor}</p>
                )}
              </div>
            </div>

            <div className="product-meta">
              <p>✓ Heavyweight cotton</p>
              <p>✓ Oversized fit</p>
              <p>✓ Limited drop</p>
              <p>✓ Paxi delivery R{PAXI_FEE}</p>
            </div>

            <button
              className="add-to-cart-btn"
              disabled={!selectedSize || availableSizes.length === 0 || isAddingToCart}
              onClick={() => handleQuickAdd(selectedProduct, selectedColor, selectedSize)}
            >
              {isAddingToCart
            ? 'Adding...'
                : selectedSize
            ? `Add to Cart — R${selectedProduct.price.toFixed(2)}`
                  : 'Select Size'
              }
            </button>

            <div className="product-shipping">
              <p><strong>Shipping:</strong> Paxi to PEP Store, 3-5 business days</p>
              <p><strong>Returns:</strong> 7 days if unworn with tags</p>
            </div>
          </div>
        </div>

        {showCart && <div className="cart-overlay" onClick={() => setShowCart(false)} />}
        <div className={`cart-drawer ${showCart? "open" : ""}`}>
          <div className="cart-header">
            <h2>Cart</h2>
            <button onClick={() => setShowCart(false)}>✕</button>
          </div>
          <ul className="cart-items">
            {cartItems.length === 0? (
              <p className="empty-cart">Your cart is empty</p>
            ) : (
              cartItems.map((item, i) => (
                <li key={i}>
                  <img src={item.image} alt={item.name} />
                  <div>
                    <p>{item.name}</p>
                    <p className="cart-variant">{item.selectedColor} / {item.selectedSize}</p>
                    <span>R{(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                  <div className="qty-controls">
                    <button type="button" onClick={() => decreaseQty(i)}>-</button>
                    <span className="qty-num">{item.quantity}</span>
                    <button type="button" onClick={() => increaseQty(i)}>+</button>
                  </div>
                  <button type="button" onClick={() => removeItem(i)}><Trash2 /></button>
                </li>
              ))
            )}
          </ul>
          <div className="cart-footer">
            <div className="cart-total">
              <span>Total</span>
              <strong>R{totalPrice.toFixed(2)}</strong>
            </div>
            <button
              className="checkout-btn"
              onClick={() => {
                if (!user) {
                  setShowAuthModal(true)
                  return
                }
                setShowCart(false)
                setPage("checkout")
              }}
              disabled={cartItems.length === 0}
            >
              Checkout
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ===== HOME PAGE =====
  return (
    <div className="app">
      <nav>
        <div className="leftside">
          <Menu className="mobile-menu-icon" onClick={() => setShowMobileMenu(true)} />
          <h1
            onClick={() => {
              setPage("home")
              window.history.pushState({}, "", "/")
              window.scrollTo({ top: 0, behavior: 'smooth' })
              setShowProductsDropdown(false)
            }}
            style={{ cursor: 'pointer' }}
          >
            KAOS
          </h1>
        </div>

        <div className="centerside desktop-only">
          <a href="#" onClick={(e) => { e.preventDefault(); scrollToShop() }}>SHOP</a>
          <a href="#" onClick={(e) => { e.preventDefault(); scrollToAbout() }}>ABOUT</a>
          <a href="#" onClick={(e) => { e.preventDefault(); scrollToContact() }}>CONTACT</a>
        </div>

        <div className="rightside">
          <Search onClick={() => setShowSearch(!showSearch)} />
          {user?.email === ADMIN_EMAIL && (
            <button className="icon-link" onClick={() => {
              setPage("admin")
              window.history.pushState({}, "", "/admin")
            }}>
              <Settings />
            </button>
          )}
          <button className="icon-link" onClick={() => setShowAuthModal(true)}>
            {user? (
              <div className="user-initials">{user.fullName.charAt(0)}</div>
            ) : (
              <User />
            )}
          </button>
          <button className="icon-link" onClick={() => setShowCart(true)}>
            <ShoppingBag />
            <span className="cart-count">{cartItems.length}</span>
          </button>
        </div>

        {showSearch && (
          <div className="search-overlay" onClick={() => setShowSearch(false)}>
            <div className="search-container" onClick={(e) => e.stopPropagation()}>
              <Search className="search-icon" />
              <input
                type="text"
                placeholder="SEARCH PRODUCTS..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="search-input"
              />
              <button className="search-close" onClick={() => {setShowSearch(false); setSearchQuery('')}}>
                ×
              </button>
            </div>
            {searchQuery && (
              <div className="search-results">
                {products
              .filter(p =>
                    p.name.toLowerCase().includes(searchQuery.toLowerCase())
                  )
              .map((p, i) => (
                    <div
                      key={i}
                      className="search-result-item"
                      onClick={() => {
                        goToProduct(p);
                        setShowSearch(false);
                        setSearchQuery('');
                      }}
                    >
                      <img src={p.image} alt={p.name} />
                      <div>
                        <p className="result-name">{p.name}</p>
                        <p className="result-price">R{p.price.toFixed(2)}</p>
                      </div>
                    </div>
                  ))
                }
                {products.filter(p =>
                  p.name.toLowerCase().includes(searchQuery.toLowerCase())
                ).length === 0 && (
                  <p className="no-results">No products found for "{searchQuery}"</p>
                )}
              </div>
            )}
          </div>
        )}
      </nav>
      {showMobileMenu && (
        <>
          <div className="modal-overlay" onClick={() => setShowMobileMenu(false)} />
          <div className="mobile-menu">
            <div className="mobile-menu-header">
              <h2>KAOS</h2>
              <ArrowLeft onClick={() => setShowMobileMenu(false)} />
            </div>
            <a onClick={() => {scrollToShop(); setShowMobileMenu(false)}}>SHOP</a>
            <a onClick={() => {scrollToAbout(); setShowMobileMenu(false)}}>ABOUT</a>
            <a onClick={() => {scrollToContact(); setShowMobileMenu(false)}}>CONTACT</a>
          </div>
        </>
      )}

      <section className="hero">
        <img src="/kaosmodel.jpeg" alt="model" />
        <div className="hero-overlay">
          <h1 className="hero-title">KAOS</h1>
          <p className="hero-subtitle">LE DESORDRE</p>
        </div>
      </section>

      <section className="shop-cta" ref={shopRef}>
        <button onClick={() => setShowProductsDropdown(prev =>!prev)}>
          SHOP THE DROP
        </button>
      </section>

      {showProductsDropdown && (
        <div className="products-dropdown">
          <div className="category-filter">
            {categories.map((cat, i) => (
              <button
                key={i}
                onClick={() => setSelectedCategory(cat)}
                className={selectedCategory === cat? "active" : ""}
              >
                {cat}
              </button>
            ))}
          </div>
          <ul>
            {filteredProducts.map((p, i) => (
              <li key={i} onClick={() => goToProduct(p)}>
                <img src={p.image} className="dropdown-img" alt={p.name} />
                <p>{p.name}</p>
                <p>R{p.price.toFixed(2)}</p>
                <button onClick={(e) => {
                  e.stopPropagation()
                  goToProduct(p)
                }}>VIEW</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <section className="shop-section">
        <div className="products-grid">
          {filteredProducts.map((p, i) => (
            <div key={i} className="product-card" onClick={() => goToProduct(p)}>
              <div className="product-img-wrap">
                <img src={p.image} alt={p.name} />
                {p.tag && (
                  <div className={`tag-badge tag-${p.tag}`}>
                    {p.tag === "new" && "NEW"}
                    {p.tag === "hot" && "HOT 🔥"}
                    {p.tag === "attractive" && "TRENDING"}
                  </div>
                )}
                {p.variants.every(v => v.sizes.length === 0) && (
                  <div className="sold-out-badge">SOLD OUT</div>
                )}
              </div>
              <p>{p.name}</p>
              <p>R{p.price.toFixed(2)}</p>
            </div>
          ))}
        </div>
      </section>

      {showCart && <div className="cart-overlay" onClick={() => setShowCart(false)} />}

      <div className={`cart-drawer ${showCart? "open" : ""}`}>
        <div className="cart-header">
          <h2>Cart</h2>
          <button onClick={() => setShowCart(false)}>✕</button>
        </div>
        <ul className="cart-items">
          {cartItems.length === 0? (
            <p className="empty-cart">Your cart is empty</p>
          ) : (
            cartItems.map((item, i) => (
              <li key={i}>
                <img src={item.image} alt={item.name} />
                <div>
                  <p>{item.name}</p>
                  <p className="cart-variant">{item.selectedColor} / {item.selectedSize}</p>
                  <span>R{(item.price * item.quantity).toFixed(2)}</span>
                </div>
                <div className="qty-controls">
                  <button type="button" onClick={() => decreaseQty(i)}>-</button>
                  <span className="qty-num">{item.quantity}</span>
                  <button type="button" onClick={() => increaseQty(i)}>+</button>
                </div>
                <button type="button" onClick={() => removeItem(i)}><Trash2 /></button>
              </li>
            ))
          )}
        </ul>
        <div className="cart-footer">
          <div className="cart-total">
            <span>Total</span>
            <strong>R{totalPrice.toFixed(2)}</strong>
          </div>
          <button
            className="checkout-btn"
            onClick={() => {
              if (!user) {
                setShowAuthModal(true)
                return
              }
              setShowCart(false)
              setPage("checkout")
            }}
            disabled={cartItems.length === 0}
          >
            Checkout
          </button>
        </div>
      </div>

      {showAuthModal && (
        <>
          <div className="modal-overlay" onClick={() => setShowAuthModal(false)} />
          <div className="auth-modal">
            <div className="auth-box">
              <div className="auth-header">
                <h2>{user? "Your Account" : "Sign Up / Sign In"}</h2>
                <button onClick={() => setShowAuthModal(false)}>✕</button>
              </div>
              {user? (
                <div className="user-profile">
                  <p><strong>Name:</strong> {user.fullName}</p>
                  <p><strong>Email:</strong> {user.email}</p>
                  <p><strong>Phone:</strong> {user.phone}</p>
                  <p><strong>Paxi Store:</strong> {user.pepStore}</p>
                  <p><strong>Code:</strong> {user.paxiCode}</p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="logout-btn"
                    style={{
                      cursor: 'pointer',
                      pointerEvents: 'auto',
                      opacity: 1,
                      zIndex: 9999,
                      position: 'relative',
                      background: '#000',
                      color: '#fff',
                      padding: '12px 24px',
                      border: 'none',
                      width: '100%',
                      marginTop: '16px'
                    }}
                  >
                    LOG OUT
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const formData = new FormData(e.currentTarget)
                    const newUser = {
                      fullName: formData.get("fullName") as string,
                      email: formData.get("email") as string,
                      phone: formData.get("phone") as string,
                      province: formData.get("province") as string,
                      town: formData.get("town") as string,
                      pepStore: formData.get("pepStore") as string,
                      paxiCode: formData.get("paxiCode") as string,
                    }
                    setUser(newUser)
                    setShowAuthModal(false)
                  }}
                >
                  <input name="fullName" placeholder="Full Name" required />
                  <input name="email" type="email" placeholder="Email" required />
                  <input name="phone" placeholder="Contact Number" required />
                  <input name="province" placeholder="Province" required />
                  <input name="town" placeholder="Town/City" required />
                  <input name="pepStore" placeholder="PEP Store Name" required />
                  <input name="paxiCode" placeholder="Paxi Code" required />
                  
                  <div className="paxi-locator-box">
                    <p>Find your PEP store code here:</p>
                    <button
                      type="button"
                      onClick={() => setShowPaxiLocator(!showPaxiLocator)}
                      className="verify-store-btn"
                    >
                      {showPaxiLocator? 'Hide' : 'Open'} Paxi Store Locator
                    </button>

                    {showPaxiLocator && (
                      <iframe
                        src="https://www.paxi.co.za/paxi-points"
                        width="100%"
                        height="600px"
                        style={{ border: '1px solid #000', marginTop: '12px' }}
                        title="Paxi Store Locator"
                      />
                    )}
                  </div>

                  <button type="submit">Save & Continue</button>
                </form>
              )}
            </div>
          </div>
        </>
      )}

      <section className="editorial">
        <div className="qoute-box">
          <h3>"Disorder is not the absence of order"</h3>
          <p>NIVE</p>
        </div>
        <div className="editorial-img">
          <img src="/collage.jpeg" alt="collage" />
        </div>
      </section>

      <section className="about" ref={aboutRef}>
        <div className="about-content">
          <h2>ABOUT KAOS</h2>
          <p>
            Born from the streets of Burgersfort, KAOS is more than streetwear. It's controlled chaos.
            We design for the ones who move different. Who find order in disorder.
          </p>
          <p>
            Every piece is limited. Every drop is intentional. We don't chase trends — we create moments.
          </p>
          <p className="about-tagline">LE DESORDRE</p>
        </div>
      </section>

      <section className="contact" ref={contactRef}>
        <div className="contact-content">
          <h2>CONTACT</h2>
          <div className="contact-grid">
            <a href="https://wa.me/27795755129" target="_blank" className="contact-card">
              <FaWhatsapp className="contact-icon" />
              <h3>WhatsApp</h3>
              <p>079 575 5129</p>
              <span>Chat with us</span>
            </a>

            <a href="mailto:mohlalakagisho881@gmail.com" className="contact-card">
              <FaEnvelope className="contact-icon" />
              <h3>Email</h3>
              <p>mohlalakagisho881@gmail.com</p>
              <span>Send inquiry</span>
            </a>

            <a href="https://tiktok.com/@kaos_clothing" target="_blank" className="contact-card">
              <FaTiktok className="contact-icon" />
              <h3>TikTok</h3>
              <p>@kaos_clothing</p>
              <span>Follow us</span>
            </a>

            <a href="https://www.facebook.com/profile.php?id=100070261122331" target="_blank" className="contact-card">
              <FaFacebookF className="contact-icon" />
              <h3>Facebook</h3>
              <p>Kaos Le Desordre</p>
              <span>Join community</span>
            </a>
          </div>
          <div className="contact-note">
            <p>Paxi delivery via PEP stores nationwide. 5-7 business days. R{PAXI_FEE} delivery fee.</p>
          </div>
        </div>
      </section>

      <footer className="footer">
        <button className="footer-link" onClick={scrollToShop}>SHOP</button>
        <button className="footer-link" onClick={scrollToAbout}>ABOUT</button>
        <button className="footer-link" onClick={scrollToContact}>CONTACT</button>
      </footer>
    </div>
  )
}

function ProductModal({ product, onSave, onClose }: {
  product: Product | null
  onSave: (p: Product) => void
  onClose: () => void
}) {
  const [formData, setFormData] = useState<Product>(
    product || {
      id: "",
      name: "",
      price: 0,
      image: "",
      slug: "",
      category: CATEGORIES[0],
      description: "",
      featured: false,
      variants: [{ color: AVAILABLE_COLORS[0].name, sizes: ["M", "L"], hex: AVAILABLE_COLORS[0].hex, image: "" }]
    }
  )
  const [imagePreview, setImagePreview] = useState(formData.image)
  const [isUploading, setIsUploading] = useState(false)

const uploadToCloudinary = async (file: File): Promise<string> => {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', 'kaos_unsigned') // must match your preset name
  formData.append('folder', 'kaos_products')

  const res = await fetch(`https://api.cloudinary.com/v1_1/dbqyknsdl/image/upload`, {
    method: 'POST',
    body: formData
  })

  if (!res.ok) {
    const errData = await res.json()
    console.error("Cloudinary error:", errData) // this will show in F12 console
    throw new Error(errData.error?.message || 'Upload failed')
  }
  const data = await res.json()
  return data.secure_url
}

const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0]
  if (!file) return

  if (file.size > 10 * 1024 * 1024) {
    alert("Image too large. Max 10MB.")
    return
  }

  setIsUploading(true)
  try {
    const cloudinaryUrl = await uploadToCloudinary(file)
    setImagePreview(cloudinaryUrl)
    setFormData({...formData, image: cloudinaryUrl })
  } catch (err) {
    console.error(err)
    alert("Failed to upload image. Check console for details.")
  }
  setIsUploading(false)
}

const handleVariantImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0]
  if (!file) return

  if (file.size > 10 * 1024 * 1024) {
    alert("Image too large. Max 10MB.")
    return
  }

  try {
    const cloudinaryUrl = await uploadToCloudinary(file)
    updateVariant(index, 'image', cloudinaryUrl)
  } catch (err) {
    console.error(err)
    alert("Failed to upload image")
  }
}

  const updateVariant = (index: number, field: string, value: any) => {
    const newVariants = [...formData.variants]
    newVariants[index] = {...newVariants[index], [field]: value }
    setFormData({...formData, variants: newVariants })
  }

  const addVariant = () => {
    setFormData({
  ...formData,
      variants: [...formData.variants, { color: AVAILABLE_COLORS[0].name, sizes: ["M"], hex: AVAILABLE_COLORS[0].hex, image: "" }]
    })
  }

  const removeVariant = (index: number) => {
    setFormData({
  ...formData,
      variants: formData.variants.filter((_, i) => i!== index)
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name ||!formData.price) {
      alert("Please fill in name and price")
      return
    }
    const slug = formData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

    try {
      onSave({...formData, slug})
    } catch (err) {
      if (err instanceof Error && err.name === 'QuotaExceededError') {
        alert("Storage full! Delete old products or use smaller images. Each image should be under 200KB after compression.")
      } else {
        alert("Failed to save product")
      }
    }
  }

  return (
    <>
      <div className="modal-overlay" onClick={onClose} />
      <div className="product-modal">
        <div className="product-modal-header">
          <h2>{product? "Edit Product" : "Add New Product"}</h2>
          <button onClick={onClose} className="close-modal-btn">×</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Product Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Price (R)</label>
            <input
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({...formData, price: Number(e.target.value) })}
              required
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value })}
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Main Product Image (Max 5MB, auto-compresses to ~200KB)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
            />
            {imagePreview && (
              <img src={imagePreview} alt="Preview" style={{ maxWidth: '200px', marginTop: '10px' }} />
            )}
            {isUploading && <p style={{color: '#666', fontSize: '12px', marginTop: '8px'}}>Uploading image...</p>}
            {/*{isUploading && <p style={{color: '#666', fontSize: '12px', marginTop: '8px'}}>Compressing image...</p>}*/}
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="form-group">
            <label>Tag</label>
            <select
              value={formData.tag || ''}
              onChange={(e) => setFormData({...formData, tag: e.target.value as any || undefined })}
            >
              <option value="">None</option>
              <option value="new">NEW</option>
              <option value="hot">HOT</option>
              <option value="attractive">TRENDING</option>
            </select>
          </div>

          <div className="form-group">
            <label>Featured (show on homepage)</label>
            <input
              type="checkbox"
              checked={formData.featured || false}
              onChange={(e) => setFormData({...formData, featured: e.target.checked })}
            />
          </div>

          <div className="form-group">
            <label>Color Variants + Images (Max 5MB each, auto-compresses)</label>
            {formData.variants.map((variant, i) => (
              <div key={i} className="variant-row" style={{ border: '1px solid #ddd', padding: '16px', margin: '12px 0', borderRadius: '4px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12px', marginBottom: '4px', display: 'block' }}>Color</label>
                    <select
                      value={variant.color}
                      onChange={(e) => {
                        const color = AVAILABLE_COLORS.find(c => c.name === e.target.value)
                        const newVariants = [...formData.variants]
                        newVariants[i] = {
                      ...newVariants[i],
                          color: e.target.value,
                          hex: color?.hex || '#000'
                        }
                        setFormData({...formData, variants: newVariants})
                      }}
                    >
                      {AVAILABLE_COLORS.map(c => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', marginBottom: '4px', display: 'block' }}>Sizes (comma separated)</label>
                    <input
                      type="text"
                      placeholder="S, M, L, XL"
                      defaultValue={variant.sizes.join(', ')}
                      onBlur={(e) => {
                        const newVariants = [...formData.variants]
                        newVariants[i] = {
                      ...newVariants[i],
                          sizes: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                        }
                        setFormData({...formData, variants: newVariants})
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '12px', marginBottom: '4px', display: 'block' }}>Image for {variant.color}</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleVariantImageUpload(i, e)}
                  />
                  {variant.image && (
                    <img src={variant.image} alt={variant.color} style={{ width: '80px', height: '80px', objectFit: 'cover', marginTop: '8px' }} />
                  )}
                </div>
                {formData.variants.length > 1 && (
                  <button type="button" onClick={() => removeVariant(i)} style={{ marginTop: '8px', background: '#ff4444', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}>
                    Remove Color
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={addVariant} style={{ background: '#000', color: 'white', border: 'none', padding: '10px 16px', borderRadius: '4px', cursor: 'pointer' }}>
              + Add Color Variant
            </button>
          </div>
          <button type="submit" className="save-product-btn" disabled={isUploading}>
            {isUploading? "Uploading..." : "Save Product"}
          </button>
        </form>
      </div>
    </>
  )
}