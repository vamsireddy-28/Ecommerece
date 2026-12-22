import { Link, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext.jsx";
import "./Navbar.css";

function Navbar() {
  const { searchQuery, setSearchQuery, cart } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  function goHome() {
    if (location.pathname !== "/") navigate("/");
  }

  function handleSearchChange(event) {
    setSearchQuery(event.target.value);
    goHome();
  }

  return (
    <header className="navbar-wrapper">
      <nav className="go-nav">
        <div className="go-logo">
          <Link to="/" onClick={() => setSearchQuery("")}>
            <h1>Go cart</h1>
          </Link>
        </div>

        <div className="go-nav-options">
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
        </div>

        <div className="go-search-box">
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label="Search products"
          />
          <button
            type="button"
            className="go-search-logo"
            onClick={goHome}
            aria-label="Search"
          >
            <i className="fa-solid fa-magnifying-glass"></i>
          </button>
        </div>

        <div className="go-cart-link">
          <Link to="/cart" aria-label={`Cart (${cart.length} items)`}>
            <i className="fa-solid fa-cart-shopping"></i>
            {cart.length > 0 && <span className="go-cart-badge">{cart.length}</span>}
          </Link>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
