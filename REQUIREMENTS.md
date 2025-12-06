# API Requirements

## Project Overview

The company stakeholders want to create an online storefront to showcase their great product ideas. Users need to be able to browse an index of all products, see the specifics of a single product, and add products to an order that they can view in a cart page. You have been tasked with building the API that will support this application, and your coworker is building the frontend.

These are the notes from a meeting with the frontend developer that describe what endpoints the API needs to supply, as well as data shapes the frontend and backend have agreed meet the requirements of the application.

---

## API Endpoints

### Products Endpoints

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| `GET` | `/api/products` | Get all products | Not required |
| `GET` | `/api/products/id/:id` | Get a specific product by ID | Not required |
| `GET` | `/api/products/category/:category` | Get products by category (optional) | Not required |
| `POST` | `/api/products` | Create a new product | **Required** |

**Request Body for Create Product:**
```json
{
  "name": "string",
  "price": "number",
  "category": "string (optional)"
}
```

### Users Endpoints

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| `GET` | `/api/users` | Get all users | **Required** |
| `GET` | `/api/users/:id` | Get a specific user by ID | **Required** |
| `POST` | `/api/users` | Register a new user | Not required |
| `POST` | `/api/users/login` | Authenticate user (login) | Not required |
| `PUT` | `/api/users/:id` | Update user information | **Required** |
| `DELETE` | `/api/users/:id` | Delete a user | **Required** |

**Request Body for Register:**
```json
{
  "firstName": "string",
  "lastName": "string",
  "password": "string"
}
```

**Request Body for Login:**
```json
{
  "firstName": "string",
  "lastName": "string",
  "password": "string"
}
```

**Response for Register/Login:**
```json
{
  "token": "JWT token string"
}
```

### Orders Endpoints

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| `GET` | `/api/orders/user/:userId/current` | Get current (active) order for a user | **Required** |
| `GET` | `/api/orders/user/:userId/completed` | Get completed orders for a user (optional) | **Required** |
| `POST` | `/api/orders` | Create a new order | **Required** |
| `POST` | `/api/orders/:id/products` | Add a product to an order | **Required** |
| `PUT` | `/api/orders/:id` | Update order status | **Required** |

**Request Body for Create Order:**
```json
{
  "user_id": "number",
  "status": "active | complete"
}
```

**Request Body for Add Product to Order:**
```json
{
  "product_id": "number",
  "quantity": "number"
}
```

---

## Data Schema

### Database Tables

#### 1. Users Table

**Table Name:** `users`

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `firstName` | `VARCHAR(255)` | `NOT NULL` |
| `lastName` | `VARCHAR(255)` | `NOT NULL` |
| `password` | `VARCHAR(255)` | `NOT NULL` (bcrypt hashed) |

**SQL Definition:**
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  "firstName" VARCHAR(255) NOT NULL,
  "lastName" VARCHAR(255) NOT NULL,
  "password" VARCHAR(255) NOT NULL
);
```

#### 2. Products Table

**Table Name:** `products`

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `name` | `VARCHAR(255)` | `NOT NULL` |
| `price` | `INTEGER` | `NOT NULL` |
| `category` | `VARCHAR(255)` | `NULL` |

**SQL Definition:**
```sql
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  price INTEGER NOT NULL,
  category VARCHAR(255)
);
```

#### 3. Orders Table

**Table Name:** `orders`

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `status` | `VARCHAR(255)` | `NULL` (values: 'active' or 'complete') |
| `user_id` | `INTEGER` | `FOREIGN KEY` references `users(id)` |

**SQL Definition:**
```sql
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  status VARCHAR(255),
  user_id INTEGER,
  CONSTRAINT fk_user
    FOREIGN KEY(user_id)
    REFERENCES users(id)
    ON DELETE CASCADE
);
```

#### 4. Order Items Table (Junction Table)

**Table Name:** `orderitem`

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `quantity` | `INTEGER` | `NOT NULL` |
| `order_id` | `INTEGER` | `FOREIGN KEY` references `orders(id)` |
| `product_id` | `INTEGER` | `FOREIGN KEY` references `products(id)` |

**SQL Definition:**
```sql
CREATE TABLE orderitem (
  id SERIAL PRIMARY KEY,
  quantity INTEGER NOT NULL,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  CONSTRAINT fk_order
    FOREIGN KEY(order_id)
    REFERENCES orders(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_product
    FOREIGN KEY(product_id)
    REFERENCES products(id)
    ON DELETE CASCADE
);
```

---

## Entity Relationships

### Relationship Diagram

```
┌─────────┐       ┌──────────┐       ┌──────────────┐       ┌──────────┐
│  users  │──────<│  orders  │──────<│  orderitem   │>──────│ products │
└─────────┘  1:N  └──────────┘  1:N  └──────────────┘  N:1  └──────────┘
```

### Relationships Explained

- **Users to Orders**: One-to-Many (1:N)
  - One user can have multiple orders
  - Each order belongs to one user

- **Orders to Order Items**: One-to-Many (1:N)
  - One order can contain multiple order items
  - Each order item belongs to one order

- **Products to Order Items**: One-to-Many (1:N)
  - One product can appear in multiple order items
  - Each order item references one product

- **Orders to Products**: Many-to-Many (M:N) through `orderitem` junction table
  - Orders can have multiple products
  - Products can be in multiple orders
  - The `orderitem` table manages this relationship and stores quantity

---

## Authentication

- **JWT Token Required**: Endpoints marked as "Required" need a valid JWT token in the request header
- **Header Format**: `Authorization: Bearer <token>`
- **Token Generation**: Tokens are generated upon successful registration or login
- **Rate Limiting**: Login endpoint includes rate limiting for security

---

## Notes

- All passwords are hashed using bcrypt before storage
- Price is stored as an INTEGER (cents) to avoid floating-point precision issues
- Order status can be 'active' or 'complete'
- Foreign key constraints include CASCADE deletion for data integrity
- Optional endpoints are marked and can be implemented as needed

