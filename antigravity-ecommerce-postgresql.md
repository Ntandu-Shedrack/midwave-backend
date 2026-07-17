# Antigravity Project Bootstrap: Midwave Store Backend

## Objective

Create a production-ready Node.js backend using:

- Node.js (latest LTS)
- Express.js
- PostgreSQL
- Sequelize ORM
- JWT Authentication
- RBAC (Admin, Vendor, Customer, Delivery Agent)
- Docker Support
- Swagger Documentation
- Winston Logging
- Jest Testing
- Redis Caching
- Mobile Money Payment Integration Ready (M-Pesa, Tigo Pesa, Airtel Money, HaloPesa)

---

## Project Structure

```text
src/
├── config/
├── database/
│   ├── migrations/
│   ├── seeders/
│   └── models/
├── modules/
│   ├── auth/
│   ├── users/
│   ├── vendors/
│   ├── categories/
│   ├── brands/
│   ├── products/
│   ├── inventory/
│   ├── carts/
│   ├── orders/
│   ├── payments/
│   ├── shipments/
│   ├── coupons/
│   ├── reviews/
│   ├── wishlists/
│   └── notifications/
├── middleware/
├── controllers/
├── services/
├── utils/
├── routes/
├── app.js
└── server.js
```

---

## Required Packages

### Runtime

```bash
npm install express sequelize pg pg-hstore dotenv cors helmet morgan bcrypt jsonwebtoken express-validator multer uuid redis winston swagger-ui-express yamljs
```

### Development

```bash
npm install -D nodemon sequelize-cli jest supertest eslint prettier
```

---

## Environment Variables

Create:

```env
NODE_ENV=development

PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecommerce_db
DB_USER=postgres
DB_PASSWORD=password

JWT_SECRET=change_me

REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## Sequelize Setup

Initialize:

```bash
npx sequelize-cli init
```

Configure PostgreSQL connection.

---

## Core Database Tables

Generate Sequelize models and migrations for:

### Users

```text
users
```

Fields:

- id UUID PK
- first_name
- last_name
- email
- phone
- password_hash
- role
- status
- email_verified_at
- last_login_at

---

### Addresses

```text
addresses
```

Fields:

- id UUID PK
- user_id FK
- region
- district
- ward
- street
- house_number
- postal_code
- latitude
- longitude
- is_default

---

### Vendors

```text
vendors
```

Fields:

- id UUID PK
- user_id FK
- business_name
- tin_number
- vrn_number
- business_license
- contact_phone
- contact_email
- status

---

### Categories

Supports hierarchical categories.

Fields:

- id UUID PK
- parent_id FK nullable
- name
- slug
- description
- image_url

---

### Brands

Fields:

- id UUID PK
- name
- slug
- logo
- description

---

### Products

Fields:

- id UUID PK
- vendor_id FK
- category_id FK
- brand_id FK
- name
- slug
- sku
- description
- short_description
- price
- sale_price
- cost_price
- weight
- status
- featured

---

### Product Images

Fields:

- id UUID PK
- product_id FK
- image_url
- sort_order

---

### Product Variants

Fields:

- id UUID PK
- product_id FK
- sku
- color
- size
- price
- sale_price
- stock_quantity

---

### Inventory

Fields:

- id UUID PK
- product_id FK
- variant_id FK nullable
- quantity_available
- reorder_level
- last_stock_update

---

### Carts

Fields:

- id UUID PK
- user_id FK

---

### Cart Items

Fields:

- id UUID PK
- cart_id FK
- product_id FK
- variant_id FK nullable
- quantity
- unit_price

---

### Orders

Fields:

- id UUID PK
- order_number
- user_id FK
- address_id FK
- subtotal
- discount_amount
- tax_amount
- shipping_amount
- total_amount
- payment_status
- order_status
- notes

---

### Order Items

Fields:

- id UUID PK
- order_id FK
- product_id FK
- variant_id FK nullable
- product_name
- sku
- quantity
- unit_price
- total_price

---

### Payments

Fields:

- id UUID PK
- order_id FK
- payment_method
- transaction_reference
- amount
- status
- paid_at
- gateway_response

---

### Mobile Money Transactions

Fields:

- id UUID PK
- payment_id FK
- provider
- phone_number
- transaction_id
- reference_number
- amount
- status
- raw_response

---

### Shipments

Fields:

- id UUID PK
- order_id FK
- courier_name
- tracking_number
- shipping_status
- pickup_date
- delivery_date

---

### Delivery Zones

Fields:

- id UUID PK
- region
- base_fee
- estimated_days
- active

---

### Coupons

Fields:

- id UUID PK
- code
- discount_type
- discount_value
- minimum_order_amount
- starts_at
- expires_at
- usage_limit
- times_used
- status

---

### Coupon Usage

Fields:

- id UUID PK
- coupon_id FK
- user_id FK
- order_id FK
- used_at

---

### Reviews

Fields:

- id UUID PK
- product_id FK
- user_id FK
- rating
- comment
- approved

---

### Wishlists

Fields:

- id UUID PK
- user_id FK
- product_id FK

---

### Notifications

Fields:

- id UUID PK
- user_id FK
- title
- message
- channel
- is_read

---

### Audit Logs

Fields:

- id UUID PK
- user_id FK
- action
- entity
- entity_id
- old_values JSONB
- new_values JSONB
- ip_address

---

### TRA Invoices

Fields:

- id UUID PK
- order_id FK
- invoice_number
- tin_number
- vrn_number
- invoice_date
- tax_amount

---

### SMS Logs

Fields:

- id UUID PK
- phone_number
- message
- provider
- status
- sent_at

---

## API Modules

Implement REST APIs for:

- Authentication
- Users
- Vendors
- Categories
- Brands
- Products
- Inventory
- Cart
- Orders
- Payments
- Shipments
- Reviews
- Coupons
- Wishlists
- Notifications

---

## Authentication

Implement:

- JWT Access Tokens
- Refresh Tokens
- Password Reset
- Email Verification

---

## RBAC

Roles:

```text
Admin
Vendor
Customer
DeliveryAgent
```

---

## Production Requirements

- Dockerfile
- docker-compose.yml
- Swagger Docs
- Central Error Handling
- Request Validation
- Rate Limiting
- Winston Logging
- PostgreSQL Indexes
- Soft Deletes
- Audit Trails

---

## Deliverables

Generate:

1. Sequelize Models
2. Sequelize Migrations
3. Seeders
4. REST Controllers
5. Services Layer
6. Validation Layer
7. Swagger Documentation
8. Docker Configuration
9. PostgreSQL Database Initialization
10. Unit Tests
