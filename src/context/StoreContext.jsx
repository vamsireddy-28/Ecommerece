import { createContext, useContext, useEffect, useState } from "react";

const StoreContext = createContext(null);

export function toINR(price) {
  return Math.round(Number(price || 0) * 90);
}

function readStoredJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(() => readStoredJSON("allproducts", []));
  const [loading, setLoading] = useState(() => readStoredJSON("allproducts", []).length === 0);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState(() => readStoredJSON("cart", []));

  useEffect(() => {
    let cancelled = false;
    const hasCache = readStoredJSON("allproducts", []).length > 0;

    async function fetchProducts() {
      try {
        setError(null);
        const res = await fetch("https://dummyjson.com/products");
        if (!res.ok) throw new Error(`Failed to fetch products (${res.status})`);
        const data = await res.json();
        if (!cancelled) {
          const list = Array.isArray(data.products) ? data.products : [];
          setProducts(list);
          localStorage.setItem("allproducts", JSON.stringify(list));
        }
      } catch (err) {
        if (!cancelled && !hasCache) {
          setError(err.message || "Unable to load products.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  function addToCart(product) {
    setCart((prev) => [...prev, product]);
  }

  function removeFromCart(index) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  function clearCart() {
    setCart([]);
  }

  return (
    <StoreContext.Provider
      value={{
        products,
        loading,
        error,
        searchQuery,
        setSearchQuery,
        cart,
        addToCart,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside a StoreProvider");
  return ctx;
}
