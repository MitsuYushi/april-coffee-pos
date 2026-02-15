# April Coffee POS System

A Point of Sale (POS) system built with Nuxt.js, Prisma, and SQLite for managing a coffee shop menu and orders.

## Features

- **Menu Management**: Add new menu items with name, price, category, and image
- **POS Interface**: Browse menu by category, add items to cart, and checkout
- **Table Management**: Assign orders to tables and track table orders
- **Reports**: View sales statistics and earnings
- **Database**: Persistent storage using Prisma ORM with SQLite

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Database

The `.env` file is already created with the database URL. Now initialize Prisma:

```bash
# Generate Prisma Client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate
```

This will create the SQLite database file (`dev.db`) and set up the schema.

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Project Structure

```
├── pages/
│   ├── index.vue          # Main POS interface
│   └── add-menu.vue        # Add menu item form
├── server/
│   ├── api/
│   │   └── menu/
│   │       ├── index.get.ts   # GET /api/menu - Fetch all menu items
│   │       └── index.post.ts  # POST /api/menu - Create new menu item
│   └── utils/
│       └── prisma.ts          # Prisma client singleton
├── prisma/
│   └── schema.prisma          # Database schema
└── public/
    └── uploads/                # Uploaded menu item images
```

## API Endpoints

### GET /api/menu
Returns all menu items from the database.

### POST /api/menu
Creates a new menu item. Accepts multipart form data with:
- `name` (string, required)
- `price` (number, required)
- `category` (string, required)
- `image` (file, optional)

## Database Schema

The `MenuItem` model includes:
- `id`: Auto-incrementing integer ID
- `name`: Item name
- `price`: Item price (float)
- `category`: Item category
- `imagePath`: Optional path to uploaded image
- `createdAt`: Timestamp
- `updatedAt`: Timestamp

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio (database GUI)

## Notes

- Menu items are stored in SQLite database (`dev.db`)
- Images are stored in `public/uploads/` directory
- The database file and uploads directory are excluded from git (see `.gitignore`)
