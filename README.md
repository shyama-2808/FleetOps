# Fleet and Logistics System

This project is a minimal Node.js application for a fleet and logistics system. It consists of a backend built with Express.js and a simple frontend.

## Folder Structure

```
fleet-logistics-app
├── backend
│   ├── server.js
│   └── package.json
├── frontend
│   └── index.html
└── README.md
```

## Backend

### `backend/server.js`

This file is the entry point of the backend application. It creates an instance of the Express app, sets up a basic GET route at the root path, and listens on port 3000.

### `backend/package.json`

This file is the configuration file for npm. It lists the dependencies (Express) and scripts for starting the server.

## Frontend

### `frontend/index.html`

This file is a placeholder for the frontend. It can be used to serve a simple HTML page.

## Getting Started

### Exact Commands to Run

1. Navigate to the backend directory:
   ```
   cd backend
   ```
2. Install dependencies:
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Test using a browser or curl:
   - Open a browser and go to `http://localhost:3000` or run:
   ```
   curl http://localhost:3000
   ``` 

You should see the message "Server running" in your browser or terminal.