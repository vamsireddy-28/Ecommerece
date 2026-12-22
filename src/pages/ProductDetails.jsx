import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toINR, useStore } from "../context/StoreContext.jsx";
import "./ProductDetails.css";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, addToCart } = useStore();

  const cachedProduct = products.find((p) => String(p.id) === String(id));
  const [product, setProduct] = useState(cachedProduct || null);
  const [loading, setLoading] = useState(!cachedProduct);
  const [addedMessage, setAddedMessage] = useState("");

  useEffect(() => {
    if (cachedProduct) {
      setProduct(cachedProduct);
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function fetchProduct() {
      setLoading(true);
      try {
        const res = await fetch(`https://dummyjson.com/products/${id}`);
        if (!res.ok) throw new Error("Product not found");
        const data = await res.json();
        if (!cancelled) setProduct(data);
      } catch {
        if (!cancelled) setProduct(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchProduct();
    return () => {
      cancelled = true;
    };
  }, [id, cachedProduct]);

  function handleAddToCart() {
    if (!product) return;
    addToCart(product);
    setAddedMessage("Product added to cart successfully!");
    setTimeout(() => setAddedMessage(""), 2500);
  }

  if (loading) {
    return (
      <div className="product-details-page">
        <p className="details-message">Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-details-page">
        <div className="details-message">
          <p>Product Not Available</p>
          <button type="button" className="btn-home" onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const reviews = Array.isArray(product.reviews) ? product.reviews : [];

  return (
    <div className="product-details-page">
      <main className="details-card">
        <div className="details-image">
          <img src={product.thumbnail} alt={product.title} />
        </div>

        <div className="details-info">
          <h3>{product.title}</h3>
          <span className="detail-row"><b>Category:</b> {product.category}</span>
          {product.brand && (
            <span className="detail-row"><b>Brand:</b> {product.brand}</span>
          )}
          <span className="detail-row detail-description">
            <b>Description:</b> {product.description}
          </span>
          <span className="detail-price">
            <b>Price:</b> ₹ {toINR(product.price)}
          </span>

          <div className="details-actions">
            <button type="button" className="btn-add-cart" onClick={handleAddToCart}>
              Add to Cart
            </button>
            <button type="button" className="btn-home" onClick={() => navigate("/")}>
              Back to Home
            </button>
          </div>

          {addedMessage && (
            <p className="added-feedback" role="status">
              {addedMessage}
            </p>
          )}
        </div>

        <section className="details-review">
          <h1>Customer Reviews</h1>
          <hr />
          {reviews.length === 0 ? (
            <p className="no-reviews">No reviews yet.</p>
          ) : (
            reviews.map((review, index) => {
              const rating = Math.max(0, Math.min(5, Math.round(review.rating || 0)));
              return (
                <div className="review-box" key={`${review.reviewerName}-${index}`}>
                  <div className="ratings">
                    {"💛".repeat(rating)}
                    {"❤️".repeat(5 - rating)}
                  </div>
                  <p className="comment">{review.comment}</p>
                  <p className="name">
                    By <strong>{review.reviewerName}</strong> on{" "}
                    {new Date(review.date).toLocaleDateString()}
                  </p>
                </div>
              );
            })
          )}
        </section>
      </main>
    </div>
  );
}

export default ProductDetails;
