# Campus Store

This project has a Node.js/Express backend in `backend2` and a Vite/React frontend in the sibling `frontend2` directory.

## Requirements

- Node.js and npm
- PostgreSQL, with a database created for the app
- Cloudinary credentials for product image uploads

## Configure the backend

From this directory (`backend2`), create a `.env` file using the format below and replace the placeholder values with your own:

```env
PORT=3000
CORS_ORIGINS=http://localhost:5173
JWT_ACCESS_SECRET=replace_with_a_long_random_secret
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DATABASE_NAME

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

PRODUCT_IMAGE_MAX_BYTES=5242880
PRODUCT_IMAGE_MAX_COUNT=5
```

`DATABASE_URL` must point to a running PostgreSQL database. The backend connects to it when it starts. The Cloudinary values are used for product image uploads.

## Start the apps

Open two terminals from the project root (the directory containing `backend2` and `frontend2`). Install dependencies once in each app directory, then start both development servers:

**Terminal 1 — backend**

```bash
cd backend2
npm install
npm run dev
```

The API runs at `http://localhost:3000`.

**Terminal 2 — frontend**

```bash
cd frontend2
npm install
npm run dev
```

Vite serves the frontend at `http://localhost:5173`. The frontend defaults to the backend at `http://localhost:3000`. To use a different API URL, set `VITE_API_URL` in a `frontend2/.env` file, for example:

```env
VITE_API_URL=http://localhost:3000
```

The backend currently allows browser requests from `http://localhost:5173`.
