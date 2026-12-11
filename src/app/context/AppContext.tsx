"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  location: string;
  rating: number;
  isCluster: boolean;
  clusterRemainingPercent?: number;
  description?: string;
  stockUnit?: string;
  tag?: "standard" | "cluster" | "distress";
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Review {
  id?: string;
  name: string;
  stars: number;
  comment: string;
  date: string;
}

export interface MonthlyRevenue {
  month: string;
  amount: number;
}

export interface OrderTrack {
  id: string;
  buyer: string;
  items: string;
  amount: number;
  status: "Processing" | "In-Transit" | "Delivered" | "Verified";
  date: string;
}

type UserRole = "guest" | "consumer" | "vendor";

/** The logged-in person, as returned by /api/auth/me and /api/auth/login */
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "consumer" | "vendor";
  farmName?: string;
}

interface AppContextType {
  theme: string;
  setTheme: (theme: string) => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  userName: string;
  setUserName: (name: string) => void;
  vendorName: string;
  setVendorName: (name: string) => void;
  userId: string;
  userEmail: string;
  /** true until the first "who am I?" check finishes */
  isAuthLoading: boolean;
  setSessionUser: (user: SessionUser | null) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  showVendorLoginModal: boolean;
  setShowVendorLoginModal: (show: boolean) => void;
  products: Product[];
  isLoadingProducts: boolean;
  refreshProducts: () => Promise<void>;
  addProduct: (product: Product) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, qty: number) => void;
  clearCart: () => void;
  globalSearch: string;
  setGlobalSearch: (search: string) => void;
  reviews: Review[];
  addReview: (review: Review) => Promise<void>;
  showAuthModal: boolean;
  setShowAuthModal: (show: boolean) => void;
  monthlyRevenue: MonthlyRevenue[];
  orders: OrderTrack[];
  setOrders: React.Dispatch<React.SetStateAction<OrderTrack[]>>;
  createOrder: (order: Omit<OrderTrack, "id" | "date"> & { id?: string; date?: string }) => Promise<OrderTrack | null>;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState("light");
  // PHASE 2: who is logged in now comes from the server session (cookies), not localStorage
  const [userRole, setUserRoleState] = useState<UserRole>("guest");
  const [userName, setUserNameState] = useState("");
  const [vendorName, setVendorNameState] = useState("");
  const [userId, setUserId] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [showVendorLoginModal, setShowVendorLoginModal] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [globalSearch, setGlobalSearch] = useState("");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  const [monthlyRevenue] = useState<MonthlyRevenue[]>([
    { month: "Jan", amount: 420000 },
    { month: "Feb", amount: 580000 },
    { month: "Mar", amount: 710000 },
    { month: "Apr", amount: 930000 },
    { month: "May", amount: 1250000 },
    { month: "Jun", amount: 1840000 },
  ]);

  const [orders, setOrdersState] = useState<OrderTrack[]>([]);

  // ─── SESSION ───
  const setSessionUser = useCallback((user: SessionUser | null) => {
    if (user) {
      setUserRoleState(user.role);
      setUserNameState(user.name);
      setVendorNameState(user.farmName ?? "");
      setUserId(user.id);
      setUserEmail(user.email);
    } else {
      setUserRoleState("guest");
      setUserNameState("");
      setVendorNameState("");
      setUserId("");
      setUserEmail("");
      setOrdersState([]); // never keep one person's orders on screen for the next
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setSessionUser(data?.user ?? null);
    } catch (error) {
      console.error("Could not check login status:", error);
      setSessionUser(null);
    } finally {
      setIsAuthLoading(false);
    }
  }, [setSessionUser]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Logout request failed:", error);
    }
    setSessionUser(null);
  }, [setSessionUser]);

  const refreshProducts = async () => {
    setIsLoadingProducts(true);
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      if (!response.ok) throw new Error(`Failed to fetch products (${response.status})`);
      const data = await response.json();
      if (Array.isArray(data.products)) {
        setProducts(data.products);
        localStorage.setItem("farmly_products", JSON.stringify(data.products));
      }
    } catch (error) {
      console.error("Error loading products from DynamoDB:", error);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const refreshOrders = async () => {
    try {
      const response = await fetch("/api/orders", { cache: "no-store" });
      if (!response.ok) throw new Error(`Failed to fetch orders (${response.status})`);
      const data = await response.json();
      if (Array.isArray(data.orders)) {
        setOrdersState(data.orders);
      }
    } catch (error) {
      console.error("Error loading orders from DynamoDB:", error);
    }
  };

  const refreshReviews = async () => {
    try {
      const response = await fetch("/api/reviews", { cache: "no-store" });
      if (!response.ok) throw new Error(`Failed to fetch reviews (${response.status})`);
      const data = await response.json();
      if (Array.isArray(data.reviews)) {
        setReviews(data.reviews);
        localStorage.setItem("farmly_reviews", JSON.stringify(data.reviews));
      }
    } catch (error) {
      console.error("Error loading reviews from DynamoDB:", error);
    }
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem("farmly_theme") || "light";
    const savedCart = localStorage.getItem("farmly_cart");
    const savedProducts = localStorage.getItem("farmly_products");
    const savedFavs = localStorage.getItem("farmly_favs");
    const savedReviews = localStorage.getItem("farmly_reviews");

    // Old fake-login values are no longer used: clean them up
    localStorage.removeItem("farmly_role");
    localStorage.removeItem("farmly_name");
    localStorage.removeItem("farmly_vendor_name");
    localStorage.removeItem("farmly_orders"); // orders are private now, so they are no longer cached

    setThemeState(savedTheme);

    if (savedFavs) {
      try { setFavorites(JSON.parse(savedFavs)); } catch (e) { console.error(e); }
    }
    if (savedCart) {
      try { setCart(JSON.parse(savedCart)); } catch (e) { console.error(e); }
    }
    if (savedReviews) {
      try { setReviews(JSON.parse(savedReviews)); } catch (e) { console.error(e); }
    }
    if (savedProducts) {
      try {
        setProducts(JSON.parse(savedProducts));
      } catch {
        setProducts([]);
      }
    }

    // Who is logged in? Then sync products, orders and reviews from AWS DynamoDB
    refreshSession();
    refreshProducts();
    refreshReviews();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Orders belong to a person, so load them once we know who is logged in (and again after login or logout)
  useEffect(() => {
    if (isAuthLoading) return;
    refreshOrders();
  }, [isAuthLoading, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keeps the `dark` class on <html> in sync with the theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const setTheme = (newTheme: string) => {
    setThemeState(newTheme);
    localStorage.setItem("farmly_theme", newTheme);
  };

  // These three only change what the screen shows. The real role comes from the server session.
  const setUserRole = (role: UserRole) => setUserRoleState(role);
  const setUserName = (name: string) => setUserNameState(name);
  const setVendorName = (name: string) => setVendorNameState(name);

  const addProduct = (newProduct: Product) => {
    setProducts((prev) => {
      const updatedList = [newProduct, ...prev];
      localStorage.setItem("farmly_products", JSON.stringify(updatedList));
      return updatedList;
    });
  };

  const updateProduct = (updatedProduct: Product) => {
    setProducts((prev) => {
      const updatedList = prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p));
      localStorage.setItem("farmly_products", JSON.stringify(updatedList));
      return updatedList;
    });
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => {
      const filtered = prev.filter((p) => p.id !== id);
      localStorage.setItem("farmly_products", JSON.stringify(filtered));
      return filtered;
    });
  };

  const addToCart = (product: Product) => {
    if (userRole === "guest") {
      setShowAuthModal(true);
      return;
    }
    setCart((prevCart) => {
      const exists = prevCart.find((item) => item.product.id === product.id);
      let newCart;
      if (exists) {
        newCart = prevCart.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        newCart = [...prevCart, { product, quantity: 1 }];
      }
      localStorage.setItem("farmly_cart", JSON.stringify(newCart));
      return newCart;
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => {
      const newCart = prev.filter((item) => item.product.id !== productId);
      localStorage.setItem("farmly_cart", JSON.stringify(newCart));
      return newCart;
    });
  };

  const updateCartQuantity = (productId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) => {
      const newCart = prev.map((item) => (item.product.id === productId ? { ...item, quantity: qty } : item));
      localStorage.setItem("farmly_cart", JSON.stringify(newCart));
      return newCart;
    });
  };

  const addReview = async (newReview: Review) => {
    // Optimistically update UI right away
    setReviews((prev) => {
      const updated = [newReview, ...prev];
      localStorage.setItem("farmly_reviews", JSON.stringify(updated));
      return updated;
    });

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newReview),
      });
      const data = await res.json();
      if (res.ok && data?.review) {
        setReviews((prev) => {
          const synced = prev.map((r, i) => (i === 0 ? data.review : r));
          localStorage.setItem("farmly_reviews", JSON.stringify(synced));
          return synced;
        });
      }
    } catch (error) {
      console.error("Failed to save review to DynamoDB:", error);
    }
  };

  const createOrder = async (
    orderInput: Omit<OrderTrack, "id" | "date"> & { id?: string; date?: string }
  ): Promise<OrderTrack | null> => {
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderInput),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to create order");

      const savedOrder: OrderTrack = data.order;
      setOrdersState((prev) => [savedOrder, ...prev]);
      return savedOrder;
    } catch (error) {
      console.error("Error creating order in DynamoDB:", error);
      return null;
    }
  };

  const setOrders: React.Dispatch<React.SetStateAction<OrderTrack[]>> = (action) => {
    setOrdersState((prev) => {
      const next = typeof action === "function" ? action(prev) : action;

      // Automatically persist newly added orders when existing components call setOrders([newOrder, ...prev])
      const prevIds = new Set(prev.map((o) => o.id));
      const newlyAdded = next.filter((o) => !prevIds.has(o.id));
      for (const order of newlyAdded) {
        fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(order),
        }).catch((err) => console.error("Error syncing order to DynamoDB:", err));
      }

      return next;
    });
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        userRole,
        setUserRole,
        userName,
        setUserName,
        vendorName,
        setVendorName,
        userId,
        userEmail,
        isAuthLoading,
        setSessionUser,
        refreshSession,
        logout,
        showVendorLoginModal,
        setShowVendorLoginModal,
        products,
        isLoadingProducts,
        refreshProducts,
        addProduct,
        updateProduct,
        deleteProduct,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart: () => { setCart([]); localStorage.removeItem("farmly_cart"); },
        globalSearch,
        setGlobalSearch,
        reviews,
        addReview,
        showAuthModal,
        setShowAuthModal,
        monthlyRevenue,
        orders,
        setOrders,
        createOrder,
        favorites,
        toggleFavorite: (id) => {
          setFavorites((prev) => {
            const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
            localStorage.setItem("farmly_favs", JSON.stringify(next));
            return next;
          });
        }
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside an AppProvider");
  return context;
}