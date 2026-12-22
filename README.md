# Go Cart

A lightweight e-commerce storefront built with React and Vite. Browse products from DummyJSON, search by name or category, view product details and customer reviews, manage a persistent shopping cart, and try out the checkout modal with UPI QR code and card payment flows.

## Features

- **Product catalog**: Fetches live products from [DummyJSON](https://dummyjson.com/products) with prices converted to INR and cached in `localStorage`.
- **Search**: Real-time filtering by product title or category from the navbar.
- **Product details**: Full product description, brand, pricing, reviews, and add-to-cart feedback.
- **Shopping cart**: Persistent cart backed by `localStorage` with item removal and total bill calculation.
- **Checkout modal**: Quantity selector, live UPI QR code generation (with 5-minute countdown and copy link), card payment form with validation, and animated processing / success / failure states.
- **Optional live Stripe hook**: Connects to a backend checkout endpoint when `VITE_STRIPE_CHECKOUT_ENDPOINT` is configured.

## Tech Stack

- React 19
- Vite 6
- React Router DOM 7
- `qrcode.react`
- Font Awesome (CDN icons)

## Project Structure

```text
src/
├── components/
│   ├── Navbar.jsx
│   ├── Navbar.css
│   ├── StripePaymentModal.jsx
│   └── StripePaymentModal.css
├── context/
│   └── StoreContext.jsx
├── pages/
│   ├── About.jsx
│   ├── Cart.jsx
│   ├── Cart.css
│   ├── Home.jsx
│   ├── Home.css
│   ├── ProductDetails.jsx
│   └── ProductDetails.css
├── App.jsx
├── index.css
└── main.jsx
```

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables (optional)**

   Copy `.env.example` to `.env` and fill in any values you need:

   ```bash
   cp .env.example .env
   ```

   | Variable | Description | Default |
   | --- | --- | --- |
   | `VITE_UPI_ID` | UPI ID used when generating the checkout QR code | `gocart.demo@upi` |
   | `VITE_STRIPE_CHECKOUT_ENDPOINT` | Backend `POST` URL that returns `{ url }` for a Stripe Checkout session | *(empty — demo mode)* |

3. **Run the dev server**

   ```bash
   npm run dev
   ```

4. **Build for production**

   ```bash
   npm run build
   npm run preview
   ```

## Demo Payment Notes

- Without `VITE_STRIPE_CHECKOUT_ENDPOINT`, the checkout modal runs in **test mode** — no real payments are processed.
- To test a declined card in demo mode, enter a card number ending in `0000`.
- Both the QR and card tabs also include a **Test Failed Payment** button so you can preview the error state.
