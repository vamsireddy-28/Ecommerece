import { Link } from "react-router-dom";
import { toINR, useStore } from "../context/StoreContext.jsx";
import "./Cart.css";

function Cart() {
  const { cart, removeFromCart } = useStore();
  const totalBill = cart.reduce((sum, item) => sum + toINR(item.price), 0);

  return (
    <div className="cart-page">
      <div className="cart-container">
        {cart.length === 0 ? (
          <div className="cart-empty">
            <p>Your cart is empty. Start shopping...</p>
            <Link to="/" className="cart-shop-link">
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="cart-content">
            {cart.map((product, index) => (
              <div className="prod-info" key={`${product.id}-${index}`}>
                <div className="prod-img-wrap">
                  <img src={product.thumbnail} alt={product.title} />
                </div>
                <div className="prod-details">
                  <h1>{product.title}</h1>
                  <span><b>Category:</b> {product.category}</span>
                  <span><b>Return Policy:</b> {product.returnPolicy || "N/A"}</span>
                  <span><b>Shipping Information:</b> {product.shippingInformation || "N/A"}</span>
                  <span><b>Stock:</b> {product.stock}</span>
                  <span><b>Warranty Information:</b> {product.warrantyInformation || "N/A"}</span>
                  <span><b>Price:</b> ₹ {toINR(product.price)}</span>
                </div>
                <button
                  type="button"
                  className="cart-remove-btn"
                  onClick={() => removeFromCart(index)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="total-price">
          <h2>Total Price: ₹ {totalBill}</h2>
        </div>
      </div>
    </div>
  );
}

export default Cart;
