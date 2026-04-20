# Fleet and Logistics Management System

A comprehensive web application for managing fleet operations, logistics, and supply chain activities. Built with Node.js, Express.js, MySQL, and vanilla JavaScript.

## Features

### User Dashboards
- **Client Dashboard**: View orders and shipment status
- **Operator Dashboard**: Manage shipments, assign trucks and drivers, update shipment status
- **Admin Dashboard**: Full CRUD operations for orders, shipments, trucks, drivers, and clients

### Core Functionality
- **Order Management**: Create, view, and filter orders by client and cargo type
- **Shipment Management**: Create shipments, assign resources, track status updates
- **Fleet Management**: Manage trucks with capacity and availability tracking
- **Driver Management**: Track driver availability and assignments
- **Client Management**: Maintain client information and relationships
- **Real-time Filtering**: Filter data across all dashboards with instant updates

## Technology Stack

- **Backend**: Node.js, Express.js, MySQL2
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Database**: MySQL 8.0
- **Containerization**: Docker & Docker Compose
- **API**: RESTful endpoints with CORS support

## Project Structure

```
fleet-logistics-app/
├── backend/
│   ├── server.js          # Express server with API routes
│   ├── db.js              # Database connection configuration
│   ├── package.json       # Backend dependencies
│   └── Dockerfile         # Backend container configuration
├── frontend/
│   ├── index.html         # Main application interface
│   ├── script.js          # Frontend logic and API calls
│   └── style.css          # Application styling
├── docker-compose.yml     # Multi-container setup
└── README.md
```

## API Endpoints

### Orders
- `GET /orders` - Get orders with optional filtering
- `POST /orders` - Create new order
- `DELETE /orders/:id` - Delete order

### Shipments
- `GET /shipments` - Get shipments with optional filtering
- `POST /shipments` - Create new shipment
- `PUT /shipments/:id/status` - Update shipment status

### Trucks
- `GET /trucks` - Get trucks with optional filtering
- `DELETE /trucks/:reg_no` - Delete truck

### Drivers
- `GET /drivers` - Get drivers with optional filtering
- `DELETE /drivers/:id` - Delete driver

### Clients
- `GET /clients` - Get all clients

## Getting Started

### Prerequisites
- Docker and Docker Compose
- Node.js (for local development)
- MySQL (for local development)

### Quick Start with Docker

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd fleet-logistics-app
   ```

2. Start the application:
   ```bash
   docker-compose up --build
   ```

3. Access the application:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3000/api/*

### Local Development Setup

1. Start MySQL database:
   ```bash
   docker-compose up mysql
   ```

2. Install backend dependencies:
   ```bash
   cd backend
   npm install
   ```

3. Start the backend server:
   ```bash
   npm start
   ```

4. Open `frontend/index.html` in your browser or serve it with a local server.

## Database Schema

The application uses MySQL with the following main tables:
- `CLIENT` - Client information
- `ORDERS` - Order details
- `SHIPMENT` - Shipment tracking
- `TRUCK` - Fleet vehicles
- `DRIVER` - Driver information

## Usage

### Client Dashboard
- View personal orders and their shipment status
- Track delivery progress

### Operator Dashboard
- Monitor available trucks and drivers
- Create shipments by assigning orders to trucks and drivers
- Update shipment status (Initiated → In Transit → Completed)
- Filter resources by status and capacity

### Admin Dashboard
- Full management of all entities
- Create, read, update, and delete operations
- Advanced filtering and data management

## Development

### Adding New Features
1. Update backend API routes in `backend/server.js`
2. Add frontend functionality in `frontend/script.js`
3. Update UI in `frontend/index.html` and styles in `frontend/style.css`

### Database Changes
- Modify database schema as needed
- Update API endpoints to handle new data structures
- Ensure frontend components can handle new data formats

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.