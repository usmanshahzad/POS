# ⚡ SwiftPOS — Full Stack Point of Sale System

Built with **Next.js 14 (JavaScript)**, **MongoDB**, and **React**.

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Edit `.env.local`:
```env
MONGODB_URI=mongodb://localhost:27017/swiftpos
JWT_SECRET=your-secret-key-change-this
```

### 3. Start the dev server
```bash
npm run dev
```

### 4. Open http://localhost:3000
- Click **"Initialize Database & Create Admin"** on the login page
- Login: `admin@pos.com` / `admin123`

---

## ✅ Features

| Module | Features |
|--------|----------|
| 🛒 POS / Sales | Cart, barcode scan, discounts, multi-payment, change calc |
| 📦 Products | CRUD, categories, SKU/barcode, stock tracking |
| 🗃️ Inventory | Stock adjustments, low stock alerts, stock value |
| 👤 Customers | Profiles, purchase history, loyalty points, credit |
| 📋 Purchase Orders | PO creation, supplier management |
| 🔄 Returns | Invoice lookup, partial refunds, stock restoration |
| 📊 Reports | Revenue charts, top products, inventory report |
| 👥 Users | Admin/Manager/Cashier roles, permissions |
| ⚙️ Settings | Store config, categories, receipt settings |

---

## 📁 Project Structure

```
src/
├── app/
│   ├── api/              # All API routes (.js)
│   │   ├── auth/         # login, setup
│   │   ├── products/     # CRUD
│   │   ├── categories/   # CRUD
│   │   ├── sales/        # Create, list
│   │   ├── customers/    # CRUD
│   │   ├── inventory/    # Stock adjustments
│   │   ├── reports/      # Dashboard, sales, products, inventory
│   │   ├── returns/      # Process returns
│   │   ├── suppliers/    # Supplier CRUD
│   │   ├── purchase-orders/ # PO management
│   │   └── users/        # User management
│   ├── dashboard/        # Dashboard with charts
│   ├── sales/            # POS billing interface
│   ├── products/         # Product management
│   ├── inventory/        # Inventory & stock
│   ├── customers/        # Customer management
│   ├── reports/          # Reports & analytics
│   ├── returns/          # Returns & refunds
│   ├── purchase-orders/  # Purchase orders
│   ├── users/            # User management (admin only)
│   ├── settings/         # Store settings & categories (admin)
│   └── login/            # Authentication
├── components/layout/    # Sidebar, AppLayout
├── hooks/useAuth.jsx     # Auth context + API helper
├── lib/                  # mongodb.js, auth.js
└── models/               # All Mongoose models (.js)
```

---

## 🔧 Environment Variables

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for JWT tokens (change in production!) |

---

## 🚀 Production Build

```bash
npm run build
npm start
```

---

## 🔑 Default Credentials

| Role  | Email           | Password |
|-------|-----------------|----------|
| Admin | admin@pos.com   | admin123 |

> ⚠️ Change these immediately after first login in production!
