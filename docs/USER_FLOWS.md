# User Flow Diagrams — API

## 1. Product Management Flow (Back-office Operative)

```
┌─────────────────────────────────────────────────────┐
│                 BACK-OFFICE OPERATIVE                │
└─────────────────┬───────────────────────────────────┘
                  │
        ┌─────────▼─────────┐
        │  POST /products   │──── 201: Product Created
        │  (Create Product) │──── 400: Validation Error
        └─────────┬─────────┘
                  │
        ┌─────────▼──────────┐
        │ PATCH /products/:id│──── 200: Product Updated
        │ (Update Product)   │──── 404: Not Found
        └─────────┬──────────┘──── 400: Validation Error
                  │
        ┌─────────▼──────────────┐
        │ DELETE /products/:id   │──── 204: Product Deleted
        │ (Delete Product)       │──── 404: Not Found
        └─────────┬──────────────┘
                  │
        ┌─────────▼──────────┐
        │  GET /products     │──── 200: Product List
        │  (Verify Changes)  │
        └────────────────────┘
```

---

## 2. Customer Shopping Flow (Happy Path)

```
┌──────────────────────────────────────────────────────────────────┐
│                          CUSTOMER                                 │
└────────┬─────────────────────────────────────────────────────────┘
         │
         │  ① Browse
         ▼
┌─────────────────┐     ┌──────────────────────┐
│  GET /products  │────▶│  View product list    │
│                 │     │  with stock & prices  │
└────────┬────────┘     └──────────────────────┘
         │
         │  ② Create Cart
         ▼
┌─────────────────┐     ┌──────────────────────┐
│  POST /carts    │────▶│  Cart created (ACTIVE)│
│                 │     │  Timer starts: 2 min  │
└────────┬────────┘     └──────────────────────┘
         │
         │  ③ Add Items
         ▼
┌──────────────────────┐     ┌──────────────────────────┐
│ POST /carts/:id/items│────▶│ Item added, stock reserved│
│ {productId, quantity}│     │ lastActivityAt updated    │
└────────┬─────────────┘     └──────────────────────────┘
         │
         │  ④ Review Cart (repeat as needed)
         ▼
┌─────────────────┐     ┌──────────────────────────────┐
│ GET /carts/:id  │────▶│ Items, subtotal, discounts,  │
│                 │     │ total displayed              │
└────────┬────────┘     └──────────────────────────────┘
         │
         │  ⑤ Adjust (optional)
         ▼
┌──────────────────────────┐     ┌────────────────────────┐
│ PATCH /carts/:id/items/  │────▶│ Quantity updated,      │
│       :productId         │     │ reservations adjusted  │
│ DELETE /carts/:id/items/ │     │ lastActivityAt updated │
│       :productId         │     └────────────────────────┘
└────────┬─────────────────┘
         │
         │  ⑥ Checkout
         ▼
┌────────────────────────┐     ┌─────────────────────────────────┐
│POST /carts/:id/checkout│────▶│ 201: Purchase Summary           │
│                        │     │  - Items + line totals          │
│                        │     │  - Discounts applied            │
│                        │     │  - Subtotal / Total             │
│                        │     │  - Stock permanently deducted   │
│                        │     │  - Cart → CHECKED_OUT           │
└────────────────────────┘     └─────────────────────────────────┘
```

---

## 3. Checkout — Insufficient Stock Flow

```
┌────────────────────────┐
│POST /carts/:id/checkout│
└────────┬───────────────┘
         │
         ▼
┌────────────────────────┐     ┌──────────┐
│ Validate stock for     │────▶│ All OK?  │
│ each cart item         │     └────┬─────┘
└────────────────────────┘          │
                              YES   │   NO
                            ┌───────┘   └────────┐
                            ▼                    ▼
                  ┌──────────────────┐  ┌───────────────────────┐
                  │ Apply discounts  │  │ 409 Conflict          │
                  │ Deduct stock     │  │ {                     │
                  │ Cart → CHECKED_OUT│  │   items: [            │
                  │ Return summary   │  │     { productId,      │
                  │ (201 Created)    │  │       requested: 5,   │
                  └──────────────────┘  │       available: 2 }  │
                                        │   ]                   │
                                        │ }                     │
                                        │ Cart stays ACTIVE     │
                                        └───────────────────────┘
```

---

## 4. Stock Reservation & Concurrency Flow

```
                    Available Stock: 3 units
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
     ┌─────────────┐          ┌─────────────┐
     │ Customer A  │          │ Customer B  │
     │ Requests: 2 │          │ Requests: 2 │
     └──────┬──────┘          └──────┬──────┘
            │                        │
            ▼                        ▼
     ┌─────────────┐          ┌─────────────┐
     │ Reserve 2   │ (first)  │ Reserve 2?  │
     │ Stock: 3→1  │          │ Available: 1│
     │ ✓ Success   │          │ ✗ 400 Error │
     └──────┬──────┘          └─────────────┘
            │                 "Insufficient stock:
            ▼                  requested 2, available 1"
     ┌─────────────┐
     │ Checkout    │
     │ Stock: 1→1  │
     │ (permanent) │
     └─────────────┘
```

---

## 5. Cart Expiry Flow

```
┌──────────────────┐
│ Cart created     │
│ Status: ACTIVE   │
│ Timer: 0:00      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Item added       │
│ Timer resets     │──── Stock reserved
│ Timer: 0:00      │
└────────┬─────────┘
         │
         │  ... no activity ...
         │
         ▼  (2 minutes elapsed)
┌──────────────────┐
│ System check     │
│ lastActivityAt   │
│ > 2 min ago?     │
└────────┬─────────┘
         │ YES
         ▼
┌──────────────────┐
│ Cart → EXPIRED   │
│ All reserved     │──── Stock returned to catalogue
│ stock released   │
└──────────────────┘
         │
         ▼
┌──────────────────┐
│ Customer tries   │
│ to access cart   │──── 410 Gone / 400 Bad Request
│ (any mutation)   │     "Cart has expired"
└──────────────────┘
```

---

## 6. Discount Engine Flow (at Checkout)

```
┌────────────────────┐
│ Cart ready for     │
│ checkout           │
└────────┬───────────┘
         │
         ▼
┌────────────────────┐     ┌──────────────────────────┐
│ Load all active    │────▶│ Discounts:               │
│ discounts          │     │  - 10% off Electronics   │
│ GET (internal)     │     │  - Buy 2 Get 1 Free      │
└────────┬───────────┘     │  - $15 off orders > $100 │
         │                 └──────────────────────────┘
         ▼
┌────────────────────┐
│ For each discount: │
│ Does cart qualify? │
└────────┬───────────┘
         │
    ┌────┴────┐
    ▼         ▼
  YES         NO → skip
    │
    ▼
┌────────────────────┐
│ Calculate savings  │
│ per discount type: │
│                    │
│ PERCENTAGE:        │
│   item.price * %   │
│                    │
│ BUY_X_GET_Y:       │
│   free units *     │
│   unit price       │
│                    │
│ FIXED_AMOUNT:      │
│   flat deduction   │
└────────┬───────────┘
         │
         ▼
┌────────────────────┐
│ Build summary:     │
│  subtotal: $150    │
│  discounts:        │
│   - 10% off: -$10  │
│   - $15 off: -$15  │
│  total: $125       │
└────────────────────┘
```

---

## 7. Complete API Endpoint Summary

| Method | Endpoint | Actor | Description |
|--------|----------|-------|-------------|
| `GET` | `/products` | Any | List all products |
| `GET` | `/products/:id` | Any | Get product details |
| `POST` | `/products` | Back-office | Create product |
| `PATCH` | `/products/:id` | Back-office | Update product |
| `DELETE` | `/products/:id` | Back-office | Delete product |
| `POST` | `/carts` | Customer | Create cart |
| `GET` | `/carts/:id` | Customer | Get cart with totals |
| `POST` | `/carts/:id/items` | Customer | Add item to cart |
| `PATCH` | `/carts/:id/items/:productId` | Customer | Update item quantity |
| `DELETE` | `/carts/:id/items/:productId` | Customer | Remove item |
| `POST` | `/carts/:id/checkout` | Customer | Checkout cart |
| `GET` | `/discounts` | Any | List active discounts |
| `GET` | `/discounts/:id` | Any | Get discount details |
| `POST` | `/discounts` | Back-office | Create discount |
| `PATCH` | `/discounts/:id` | Back-office | Update discount |