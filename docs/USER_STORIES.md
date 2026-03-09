# User Stories & Acceptance Criteria

## Product Catalogue

### US-1: List Products
**As a** customer or back-office operative,
**I want to** list all products with current stock information,
**So that** I can see what is available for purchase or management.

**Acceptance Criteria:**
- `GET /products` returns an array of all products
- Each product includes `id`, `name`, `description`, `price`, `stock`
- Stock reflects real-time available quantity (total minus reserved)
- Returns `200 OK` with empty array when no products exist

---

### US-2: Get Product Details
**As a** customer,
**I want to** view a single product's full details including stock,
**So that** I can decide whether to add it to my cart.

**Acceptance Criteria:**
- `GET /products/:id` returns the product with all fields
- Stock reflects real-time availability
- Returns `404 Not Found` if the product does not exist

---

### US-3: Create Product
**As a** back-office operative,
**I want to** add a new product to the catalogue,
**So that** customers can browse and purchase it.

**Acceptance Criteria:**
- `POST /products` with `name`, `price`, `stock` (and optional `description`) creates a product
- Returns `201 Created` with the full product object including generated `id`
- Returns `400 Bad Request` if required fields are missing or invalid (negative price, negative stock)

---

### US-4: Update Product
**As a** back-office operative,
**I want to** update product information and stock levels,
**So that** the catalogue stays accurate.

**Acceptance Criteria:**
- `PATCH /products/:id` updates only the provided fields
- Returns `200 OK` with the updated product
- Returns `404 Not Found` if the product does not exist
- Returns `400 Bad Request` if values are invalid

---

## Shopping Cart

### US-5: Create Cart
**As a** customer,
**I want to** create a new shopping cart,
**So that** I can start adding items.

**Acceptance Criteria:**
- `POST /carts` creates a new empty cart with status `ACTIVE`
- Returns `201 Created` with cart `id`, empty `items`, and `status`
- Cart inactivity timer starts from creation

---

### US-6: Get Cart Details
**As a** customer,
**I want to** view my cart with item details and calculated totals,
**So that** I can review before checkout.

**Acceptance Criteria:**
- `GET /carts/:id` returns cart with all items, quantities, unit prices
- Response includes `subtotal` (before discounts), applicable `discounts`, and `total` (after discounts)
- Returns `404 Not Found` if cart does not exist
- Returns `410 Gone` (or appropriate status) if cart has expired

---

### US-7: Add Item to Cart
**As a** customer,
**I want to** add a product to my cart with a specified quantity,
**So that** I can purchase it.

**Acceptance Criteria:**
- `POST /carts/:cartId/items` with `productId` and `quantity` adds the item
- Stock is reserved immediately upon adding
- If the product is already in the cart, the quantity is incremented
- Returns `400 Bad Request` if quantity exceeds available stock
- Returns `404 Not Found` if cart or product does not exist
- Returns `409 Conflict` or `400` if cart is not `ACTIVE`
- Cart `lastActivityAt` is updated

---

### US-8: Update Cart Item Quantity
**As a** customer,
**I want to** change the quantity of an item in my cart,
**So that** I can adjust my order.

**Acceptance Criteria:**
- `PATCH /carts/:cartId/items/:productId` with `quantity` updates the item
- Stock reservations are adjusted accordingly (reserve more or release excess)
- Returns `400 Bad Request` if new quantity exceeds available stock
- Returns `404 Not Found` if cart or item does not exist
- Setting quantity to `0` removes the item (equivalent to US-9)
- Cart `lastActivityAt` is updated

---

### US-9: Remove Item from Cart
**As a** customer,
**I want to** remove an item from my cart,
**So that** I no longer intend to purchase it.

**Acceptance Criteria:**
- `DELETE /carts/:cartId/items/:productId` removes the item
- Reserved stock for that item is released
- Returns `204 No Content` on success
- Returns `404 Not Found` if cart or item does not exist
- Cart `lastActivityAt` is updated

---

### US-10: Checkout Cart
**As a** customer,
**I want to** checkout my cart,
**So that** my purchase is finalized.

**Acceptance Criteria:**
- `POST /carts/:cartId/checkout` processes the cart
- **Success path:**
  - All items have sufficient stock
  - Stock is permanently deducted from the catalogue
  - Applicable discounts are automatically applied
  - Cart status changes to `CHECKED_OUT`
  - Returns `201 Created` with a purchase summary:
    - Items list (name, quantity, unit price, line total)
    - Discounts applied (name, type, savings amount)
    - Subtotal (before discounts)
    - Total discount amount
    - Total (after discounts)
- **Failure path:**
  - One or more items have insufficient stock
  - Returns `409 Conflict` with details: which items are short, requested vs. available quantities
  - No stock is deducted; cart remains `ACTIVE`
- Returns `404 Not Found` if cart does not exist
- Returns `400 Bad Request` if cart is not `ACTIVE`

---

### US-11: Cart Expiry
**As a** system,
**I want to** automatically expire carts inactive for 2 minutes,
**So that** reserved stock is released for other customers.

**Acceptance Criteria:**
- A cart with no mutations (add/update/remove) for 2 minutes is marked `EXPIRED`
- All stock reservations for that cart are released
- Expired carts cannot be checked out or modified
- Expiry check runs periodically (interval-based or lazy on access)

---

### US-12: Concurrent Cart Sessions
**As a** system,
**I want to** support multiple customers shopping simultaneously,
**So that** the system behaves like a real retail environment.

**Acceptance Criteria:**
- Multiple carts can exist and operate in parallel
- Stock reservations are atomic — no double-booking
- If 3 units remain and Customer A reserves 2, Customer B can only reserve 1
- Race conditions on checkout are handled gracefully (one succeeds, the other gets an actionable error)

---

## Discount Catalogue

### US-13: List Active Discounts
**As a** customer or back-office operative,
**I want to** view all active discounts,
**So that** I can see current promotions.

**Acceptance Criteria:**
- `GET /discounts` returns all discounts where `active` is `true`
- Each discount includes `id`, `name`, `type`, `rule`, `active`
- Returns `200 OK` with empty array if no active discounts

---

### US-14: Get Discount Details
**As a** customer or back-office operative,
**I want to** view a specific discount's full configuration,
**So that** I understand the promotion rules.

**Acceptance Criteria:**
- `GET /discounts/:id` returns the full discount object
- Returns `404 Not Found` if discount does not exist

---

### US-15: Create Discount
**As a** back-office operative,
**I want to** create a new discount rule,
**So that** customers can benefit from promotions.

**Acceptance Criteria:**
- `POST /discounts` with `name`, `type`, and `rule` creates a discount
- Returns `201 Created` with the full discount object
- Returns `400 Bad Request` if rule configuration is invalid for the given type

---

### US-16: Update Discount
**As a** back-office operative,
**I want to** update or deactivate a discount,
**So that** I can manage promotions over time.

**Acceptance Criteria:**
- `PATCH /discounts/:id` updates only the provided fields
- Setting `active: false` deactivates the discount (no longer applied at checkout)
- Returns `200 OK` with updated discount
- Returns `404 Not Found` if discount does not exist

---

## Error Handling

### US-17: Consistent Error Responses
**As a** API consumer,
**I want to** receive consistent, structured error responses,
**So that** I can handle failures programmatically.

**Acceptance Criteria:**
- All success responses are wrapped in `{ success: true, data, timestamp }`
- All errors return a JSON body with: `{ success: false, statusCode, error, message, timestamp }`
- Checkout conflict errors include a `details` field with `shortages` array for actionable client-side handling
- HTTP status codes are semantically correct (400, 404, 409, 410, 500)
- Validation errors include field-level detail where applicable

---

### US-18: Delete Product
**As a** back-office operative,
**I want to** remove a product from the catalogue,
**So that** discontinued items are no longer listed.

**Acceptance Criteria:**
- `DELETE /products/:id` removes the product from the catalogue
- Returns `204 No Content` on success
- Returns `404 Not Found` if the product does not exist

---

### US-19: API Documentation (Swagger)
**As a** reviewer or developer,
**I want to** browse interactive API documentation,
**So that** I can explore and test endpoints without external tools.

**Acceptance Criteria:**
- Swagger UI is available at `/api` when the application is running
- All endpoints, request/response schemas, and status codes are documented
- DTOs and entities include property descriptions and examples
- Domain-specific exception classes provide clear error semantics: `InsufficientStockException` (400), `CartExpiredException` (410), `CartCheckedOutException` (400), `CheckoutConflictException` (409)