import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toINR } from "../context/StoreContext.jsx";
import "./StripePaymentModal.css";

const MERCHANT_UPI_ID = import.meta.env.VITE_UPI_ID || "gocart.demo@upi";
const STRIPE_CHECKOUT_ENDPOINT = import.meta.env.VITE_STRIPE_CHECKOUT_ENDPOINT || "";
const QR_DURATION_SECONDS = 300;

const CONFETTI_PIECES = [
  { angle: "0deg", dist: "62px", color: "#22c55e", delay: "0.18s" },
  { angle: "38deg", dist: "70px", color: "#635bff", delay: "0.22s" },
  { angle: "76deg", dist: "58px", color: "#f59e0b", delay: "0.20s" },
  { angle: "112deg", dist: "68px", color: "#06b6d4", delay: "0.24s" },
  { angle: "152deg", dist: "60px", color: "#10b981", delay: "0.19s" },
  { angle: "188deg", dist: "72px", color: "#8b5cf6", delay: "0.23s" },
  { angle: "224deg", dist: "62px", color: "#f43f5e", delay: "0.21s" },
  { angle: "262deg", dist: "66px", color: "#eab308", delay: "0.25s" },
  { angle: "298deg", dist: "58px", color: "#3b82f6", delay: "0.18s" },
  { angle: "330deg", dist: "68px", color: "#22c55e", delay: "0.22s" },
];

function formatTimer(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function formatCardNumber(value) {
  return value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

function generateTxId() {
  return `pi_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

function StripePaymentModal({ product, onClose }) {
  const unitPrice = toINR(product.price);
  const maxStock = Math.max(1, Number(product.stock) || 1);
  const isDemo = !STRIPE_CHECKOUT_ENDPOINT;

  const [quantity, setQuantity] = useState(1);
  const [paymentTab, setPaymentTab] = useState("qr");
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QR_DURATION_SECONDS);

  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [cardError, setCardError] = useState("");

  const [status, setStatus] = useState("pending"); // pending | processing | success | failed
  const [processingStep, setProcessingStep] = useState("");
  const [failureReason, setFailureReason] = useState("");
  const [txId, setTxId] = useState(generateTxId);
  const timersRef = useRef([]);

  const totalAmount = unitPrice * quantity;
  const formattedTotal = totalAmount.toLocaleString("en-IN");
  const methodLabel = paymentTab === "qr" ? "QR / UPI Instant" : "Stripe Card";

  function clearTimers() {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }

  useEffect(() => clearTimers, []);

  const qrPayload = useMemo(() => {
    const note = product.title.replace(/[^a-zA-Z0-9 ]/g, "").trim().slice(0, 40) || "Go Cart Order";
    return `upi://pay?pa=${MERCHANT_UPI_ID.trim()}&pn=${encodeURIComponent(
      "Go Cart"
    )}&am=${totalAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
  }, [totalAmount, product.title]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (paymentTab !== "qr" || status !== "pending" || timeLeft <= 0) return;

    const id = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(id);
  }, [paymentTab, status, timeLeft]);

  function changeQuantity(delta) {
    setQuantity((q) => Math.min(maxStock, Math.max(1, q + delta)));
    setTimeLeft(QR_DURATION_SECONDS);
  }

  async function handleCopyUpi() {
    try {
      await navigator.clipboard.writeText(qrPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function simulatePayment(outcome, reason = "") {
    clearTimers();
    setTxId(generateTxId());
    setFailureReason(reason);
    setProcessingStep(
      paymentTab === "qr" ? "Waiting for UPI confirmation..." : "Connecting to Stripe gateway..."
    );
    setStatus("processing");

    timersRef.current.push(
      setTimeout(() => setProcessingStep(`Verifying ₹${formattedTotal}.00...`), 750),
      setTimeout(() => setStatus(outcome), 1600)
    );
  }

  function resetToPending(nextTab) {
    clearTimers();
    setFailureReason("");
    setCardError("");
    if (nextTab) setPaymentTab(nextTab);
    setTimeLeft(QR_DURATION_SECONDS);
    setStatus("pending");
  }

  async function handleCardSubmit(e) {
    e.preventDefault();
    setCardError("");

    if (STRIPE_CHECKOUT_ENDPOINT) {
      try {
        setProcessingStep("Creating secure Stripe session...");
        setStatus("processing");
        const res = await fetch(STRIPE_CHECKOUT_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product.id,
            title: product.title,
            unitAmountINR: unitPrice,
            quantity,
          }),
        });
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
          return;
        }
        throw new Error(data.error || "Unable to create Stripe checkout session.");
      } catch (err) {
        setStatus("failed");
        setFailureReason(err.message || "Stripe checkout session failed.");
        return;
      }
    }

    const digits = cardNumber.replace(/\D/g, "");
    if (!cardName.trim()) return setCardError("Please enter the cardholder name.");
    if (digits.length < 12) return setCardError("Please enter a valid card number.");
    if (cardExpiry.replace(/\D/g, "").length !== 4) {
      return setCardError("Please enter expiry as MM / YY.");
    }
    if (cardCvc.replace(/\D/g, "").length < 3) return setCardError("Please enter a valid CVC.");

    if (digits.endsWith("0000")) {
      simulatePayment("failed", "Your card was declined by the issuing bank (test decline).");
      return;
    }

    simulatePayment("success");
  }

  return (
    <div
      className="stripe-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Checkout for ${product.title}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="stripe-modal-shell">
        <button
          type="button"
          className="stripe-modal-close"
          onClick={onClose}
          aria-label="Close payment modal"
        >
          <i className="fa-solid fa-xmark"></i>
        </button>

        <aside className="stripe-summary-panel">
          <div className="stripe-brand-row">
            <span className="stripe-brand-mark">
              <i className="fa-brands fa-stripe-s"></i>
            </span>
            <div>
              <div className="stripe-brand-title">Go cart Checkout</div>
              <div className="stripe-brand-sub">
                Powered by <strong>stripe</strong>
              </div>
            </div>
            {isDemo && <span className="stripe-test-badge">TEST</span>}
          </div>

          <div className="stripe-amount-hero">
            <span className="stripe-amount-label">Amount to Pay</span>
            <h2 className="stripe-amount-value">₹{formattedTotal}.00</h2>
          </div>

          <div className="stripe-product-preview">
            <div className="stripe-product-thumb">
              <img src={product.thumbnail} alt={product.title} />
            </div>
            <div className="stripe-product-meta">
              <h3>{product.title}</h3>
              <p className="stripe-product-cat">{product.category}</p>
              <p className="stripe-unit-price">₹{unitPrice.toLocaleString("en-IN")} each</p>
            </div>
          </div>

          <div className="stripe-qty-row">
            <span>Quantity</span>
            <div className="stripe-qty-control">
              <button
                type="button"
                onClick={() => changeQuantity(-1)}
                disabled={quantity <= 1 || status !== "pending"}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => changeQuantity(1)}
                disabled={quantity >= maxStock || status !== "pending"}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <div className="stripe-breakdown">
            <div>
              <span>Subtotal</span>
              <span>₹{formattedTotal}.00</span>
            </div>
            <div>
              <span>Platform Fee</span>
              <span className="stripe-free">Free</span>
            </div>
            <div className="stripe-breakdown-total">
              <span>Total due</span>
              <span>₹{formattedTotal}.00</span>
            </div>
          </div>

          <div className="stripe-security-note">
            <i className="fa-solid fa-lock"></i>
            <span>Encrypted checkout &bull; Instant QR amount sync</span>
          </div>
        </aside>

        <section className="stripe-payment-panel">
          {status === "processing" && (
            <div className="stripe-status-view stripe-processing-view" role="status">
              <div className="stripe-orbital-wrap">
                <div className="stripe-orbital-ring outer" />
                <div className="stripe-orbital-ring inner" />
                <div className="stripe-orbital-core">
                  <i className={paymentTab === "qr" ? "fa-solid fa-qrcode" : "fa-solid fa-shield-halved"}></i>
                </div>
              </div>
              <h3>Processing Payment</h3>
              <p className="stripe-status-subtitle">{processingStep}</p>
              <div className="stripe-progress-track">
                <div className="stripe-progress-fill" />
              </div>
              <p className="stripe-status-footnote">Please do not close or refresh this window.</p>
            </div>
          )}

          {status === "success" && (
            <div className="stripe-status-view stripe-success-state" role="status">
              <div className="stripe-badge-stage">
                <div className="stripe-halo success" aria-hidden="true" />
                <div className="stripe-confetti-burst" aria-hidden="true">
                  {CONFETTI_PIECES.map((piece, idx) => (
                    <span
                      key={idx}
                      style={{
                        "--confetti-angle": piece.angle,
                        "--confetti-dist": piece.dist,
                        "--confetti-color": piece.color,
                        "--confetti-delay": piece.delay,
                      }}
                    />
                  ))}
                </div>
                <svg className="stripe-animated-svg success" viewBox="0 0 80 80" aria-hidden="true">
                  <circle className="svg-circle" cx="40" cy="40" r="35" />
                  <path className="svg-check" d="M24 41 L35 52 L57 29" />
                </svg>
              </div>

              <h3 className="stagger-1">Payment Successful!</h3>
              <p className="stripe-status-subtitle stagger-2">
                Your order for <strong>{product.title}</strong> is confirmed.
              </p>

              <div className="stripe-receipt stagger-3">
                <div><span>Transaction ID</span><code>{txId}</code></div>
                <div><span>Status</span><span className="status-pill success">Paid</span></div>
                <div><span>Method</span><span>{methodLabel}</span></div>
                <div><span>Quantity</span><span>{quantity}</span></div>
                <div><span>Amount Paid</span><strong>₹{formattedTotal}.00</strong></div>
              </div>

              <button type="button" className="stripe-primary-btn stagger-4" onClick={onClose}>
                <i className="fa-solid fa-bag-shopping"></i> Done &amp; Continue Shopping
              </button>
            </div>
          )}

          {status === "failed" && (
            <div className="stripe-status-view stripe-failed-state" role="alert">
              <div className="stripe-badge-stage">
                <div className="stripe-halo failed" aria-hidden="true" />
                <svg className="stripe-animated-svg failed" viewBox="0 0 80 80" aria-hidden="true">
                  <circle className="svg-circle" cx="40" cy="40" r="35" />
                  <path className="svg-cross line-1" d="M28 28 L52 52" />
                  <path className="svg-cross line-2" d="M52 28 L28 52" />
                </svg>
              </div>

              <h3 className="stagger-1">Payment Failed</h3>
              <p className="stripe-status-subtitle stagger-2">
                {failureReason || "We could not complete your payment. No amount was deducted."}
              </p>

              <div className="stripe-receipt failed stagger-3">
                <div><span>Transaction ID</span><code>{txId}</code></div>
                <div><span>Status</span><span className="status-pill failed">Declined</span></div>
                <div><span>Method</span><span>{methodLabel}</span></div>
                <div><span>Attempted Amount</span><strong>₹{formattedTotal}.00</strong></div>
              </div>

              <div className="stripe-failed-actions stagger-4">
                <button
                  type="button"
                  className="stripe-primary-btn retry"
                  onClick={() => resetToPending()}
                >
                  <i className="fa-solid fa-rotate-right"></i> Try Again
                </button>
                <button
                  type="button"
                  className="stripe-secondary-btn"
                  onClick={() => resetToPending(paymentTab === "qr" ? "card" : "qr")}
                >
                  {paymentTab === "qr" ? "Pay with Card" : "Pay with QR Code"}
                </button>
              </div>
            </div>
          )}

          {status === "pending" && (
            <>
              <div className="stripe-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={paymentTab === "qr"}
                  className={`stripe-tab ${paymentTab === "qr" ? "active" : ""}`}
                  onClick={() => setPaymentTab("qr")}
                >
                  <i className="fa-solid fa-qrcode"></i> Scan QR Code
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={paymentTab === "card"}
                  className={`stripe-tab ${paymentTab === "card" ? "active" : ""}`}
                  onClick={() => setPaymentTab("card")}
                >
                  <i className="fa-regular fa-credit-card"></i> Stripe Card
                </button>
              </div>

              {paymentTab === "qr" ? (
                <div className="stripe-qr-section">
                  <div className="stripe-qr-header">
                    <h4>Scan &amp; Pay ₹{formattedTotal}</h4>
                    <span className={`stripe-timer ${timeLeft <= 30 ? "expiring" : ""}`}>
                      <i className="fa-regular fa-clock"></i> {formatTimer(timeLeft)}
                    </span>
                  </div>

                  <p className="stripe-qr-helper">
                    Open any UPI or QR payment app to scan — the exact amount of{" "}
                    <strong>₹{formattedTotal}.00</strong> is pre-filled automatically.
                  </p>

                  <div className="stripe-qr-card">
                    <div className={`stripe-qr-frame ${timeLeft === 0 ? "expired" : ""}`}>
                      <QRCodeSVG
                        value={qrPayload}
                        size={196}
                        level="H"
                        includeMargin={false}
                        fgColor="#0a2540"
                        bgColor="#ffffff"
                      />
                      {timeLeft === 0 ? (
                        <div className="stripe-qr-overlay">
                          <button type="button" onClick={() => setTimeLeft(QR_DURATION_SECONDS)}>
                            <i className="fa-solid fa-rotate-right"></i> Refresh QR
                          </button>
                        </div>
                      ) : (
                        <div className="stripe-scan-line" aria-hidden="true" />
                      )}
                    </div>

                    <div className="stripe-qr-amount-pill">₹{formattedTotal}.00</div>

                    <div className="stripe-upi-apps">
                      <span>GPay</span>
                      <span>PhonePe</span>
                      <span>Paytm</span>
                      <span>BHIM</span>
                    </div>
                  </div>

                  <div className="stripe-upi-meta">
                    <div className="stripe-upi-row">
                      <span>UPI ID: <strong>{MERCHANT_UPI_ID}</strong></span>
                      <button type="button" className="stripe-link-btn" onClick={handleCopyUpi}>
                        {copied ? "Copied!" : "Copy QR Link"}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="stripe-primary-btn"
                    onClick={() => simulatePayment("success")}
                  >
                    <i className="fa-solid fa-circle-check"></i> I Have Paid ₹{formattedTotal}.00
                  </button>

                  {isDemo && (
                    <>
                      <button
                        type="button"
                        className="stripe-fail-test-btn"
                        onClick={() =>
                          simulatePayment(
                            "failed",
                            "UPI confirmation timed out or was declined by your bank."
                          )
                        }
                      >
                        <i className="fa-solid fa-circle-xmark"></i> Test Failed Payment
                      </button>
                      <p className="stripe-demo-disclaimer">
                        {import.meta.env.VITE_UPI_ID ? (
                          <>
                            Test UPI QR active for <code>{MERCHANT_UPI_ID}</code> — verify the amount
                            in your UPI app before confirming.
                          </>
                        ) : (
                          <>
                            Demo QR uses <code>{MERCHANT_UPI_ID}</code>. Set{" "}
                            <code>VITE_UPI_ID</code> or connect a Stripe backend (
                            <code>VITE_STRIPE_CHECKOUT_ENDPOINT</code>) to accept real payments.
                          </>
                        )}
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <form className="stripe-card-form" onSubmit={handleCardSubmit}>
                  <div className="stripe-form-field">
                    <label htmlFor="card-name">Cardholder name</label>
                    <input
                      id="card-name"
                      type="text"
                      placeholder="Full name on card"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                    />
                  </div>

                  <div className="stripe-form-field">
                    <label htmlFor="card-number">Card number</label>
                    <div className="stripe-card-input-wrap">
                      <input
                        id="card-number"
                        type="text"
                        inputMode="numeric"
                        placeholder="4242 4242 4242 4242"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      />
                      <span className="stripe-card-icons" aria-hidden="true">
                        <i className="fa-brands fa-cc-visa"></i>
                        <i className="fa-brands fa-cc-mastercard"></i>
                      </span>
                    </div>
                  </div>

                  <div className="stripe-form-split">
                    <div className="stripe-form-field">
                      <label htmlFor="card-expiry">Expiry</label>
                      <input
                        id="card-expiry"
                        type="text"
                        inputMode="numeric"
                        placeholder="MM / YY"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                      />
                    </div>
                    <div className="stripe-form-field">
                      <label htmlFor="card-cvc">CVC</label>
                      <input
                        id="card-cvc"
                        type="text"
                        inputMode="numeric"
                        placeholder="424"
                        maxLength={4}
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      />
                    </div>
                  </div>

                  {cardError && <p className="stripe-inline-error">{cardError}</p>}

                  <button type="submit" className="stripe-primary-btn">
                    <i className="fa-solid fa-lock"></i> Pay ₹{formattedTotal}.00
                  </button>

                  {isDemo && (
                    <>
                      <button
                        type="button"
                        className="stripe-fail-test-btn"
                        onClick={() =>
                          simulatePayment(
                            "failed",
                            "Your card was declined by the issuing bank (test decline)."
                          )
                        }
                      >
                        <i className="fa-solid fa-circle-xmark"></i> Test Failed Payment
                      </button>
                      <p className="stripe-demo-disclaimer">
                        Test UI only — never enter real card details without a live Stripe backend session.
                      </p>
                    </>
                  )}
                </form>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default StripePaymentModal;
