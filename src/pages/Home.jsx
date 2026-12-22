import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import StripePaymentModal from "../components/StripePaymentModal.jsx";
import { toINR, useStore } from "../context/StoreContext.jsx";
import "./Home.css";

function Home() {
  const { products, loading, error, searchQuery } = useStore();
  const navigate = useNavigate();
  const [selectedProduct, setSelectedProduct] = useState(null);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return products;
    return products.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
  }, [products, searchQuery]);

  if (loading) {
    return (
      <section className="product-container product-status">
        <p>Loading products...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="product-container product-status">
        <p>Error: {error}</p>
      </section>
    );
  }

  return (
    <>
      <section className="product-container">
        {filteredProducts.length === 0 ? (
          <p className="no-results">No products found matching "{searchQuery}".</p>
        ) : (
          filteredProducts.map((item) => {
            const stock = Number(item.stock) || 0;
            const isLowStock = stock > 0 && stock <= 10;

            return (
              <article className="product-card" key={item.id}>
                <div className="product-image-wrap">
                  <img src={item.thumbnail} alt={item.title} />
                </div>
                <h3>{item.title}</h3>
                <div className="rating-box">
                  <p>
                    <i className="fa-solid fa-star"></i> {item.rating}
                  </p>
                  <p>Price: ₹ {toINR(item.price)}</p>
                </div>
                <div className="stock-row">
                  <span className={`stock-dot ${isLowStock ? "low" : ""}`} aria-hidden="true" />
                  <span>Instock: {item.stock}</span>
                </div>
                <div className="card-actions">
                  <button
                    type="button"
                    className="btn-details"
                    onClick={() => navigate(`/product/${item.id}`)}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    className="btn-buy"
                    onClick={() => setSelectedProduct(item)}
                  >
                    <i className="fa-solid fa-bolt"></i>
                    <span>Buy Now</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      {selectedProduct && (
        <StripePaymentModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </>
  );
}

export default Home;
