const express = require('express');
const db = require('./db');

const app = express();
const port = 3000;

const cors = require("cors");
app.use(cors());

app.use(express.json());
const path = require('path');

app.use(express.static(path.join(__dirname, '../frontend')));

app.get("/test-db", async (req, res) => {
    try {
        const [rows] = await db.execute("SELECT * FROM CLIENT");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/clients', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM CLIENT');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ORDERS ---
app.get('/orders', async (req, res) => {
  try {
    const { client_id, cargo_type } = req.query;
    let query = 'SELECT * FROM ORDERS WHERE 1=1';
    const params = [];

    if (client_id && client_id !== "") {
      query += ' AND client_id = ?';
      params.push(client_id);
    }
    if (cargo_type && cargo_type !== "" && cargo_type !== "All") {
      query += ' AND LOWER(TRIM(cargo_type)) = LOWER(TRIM(?))';
      params.push(cargo_type.trim());
    }

    query += ' ORDER BY order_id DESC';
    console.log("Query:", query);
    console.log("Params:", params);

    const [rows] = await db.execute(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ORDERS FILTER (POST) ---
app.post('/orders/filter', async (req, res) => {
  try {
    const { client_id, cargo_type } = req.body || {};
    let query = 'SELECT * FROM ORDERS WHERE 1=1';
    const params = [];

    if (client_id && client_id !== "") {
      query += ' AND client_id = ?';
      params.push(client_id);
    }
    if (cargo_type && cargo_type !== "" && cargo_type !== "All") {
      query += ' AND LOWER(TRIM(cargo_type)) = LOWER(TRIM(?))';
      params.push(cargo_type.trim());
    }

    query += ' ORDER BY order_id DESC';

    const [rows] = await db.execute(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SHIPMENTS ---
app.get('/shipments', async (req, res) => {
  try {
    const { status, date } = req.query;
    let query = `
      SELECT
        shipment_id,
        s_date,
        DATE_FORMAT(ETD, '%Y-%m-%d') AS ETD,
        order_id,
        reg_no,
        driver_id,
        status
      FROM SHIPMENT
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== "") {
      query += ' AND status = ?';
      params.push(status);
    }
    if (date && date !== "") {
      query += ' AND ETD = ?';
      params.push(date);
    }

    query += ' ORDER BY shipment_id DESC';
    console.log("Query:", query);
    console.log("Params:", params);

    const [rows] = await db.execute(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SHIPMENTS FILTER (POST) ---
app.post('/shipments/filter', async (req, res) => {
  try {
    const { status, date } = req.body || {};
    let query = `
      SELECT
        shipment_id,
        s_date,
        DATE_FORMAT(ETD, '%Y-%m-%d') AS ETD,
        order_id,
        reg_no,
        driver_id,
        status
      FROM SHIPMENT
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== "" && status !== "All") {
      query += ' AND status = ?';
      params.push(status);
    }
    if (date && date !== "") {
      query += ' AND ETD = ?';
      params.push(date);
    }

    query += ' ORDER BY shipment_id DESC';

    const [rows] = await db.execute(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/orders/unassigned', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT o.*
      FROM ORDERS o
      LEFT JOIN SHIPMENT s ON o.order_id = s.order_id
      WHERE s.order_id IS NULL
      ORDER BY o.order_id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/shipments', async (req, res) => {
  const { order_id, reg_no, driver_id, ETD} = req.body;

  if (!order_id || !reg_no || !driver_id || !ETD) {
    return res.status(400).json({ error: 'order_id, reg_no, driver_id, ETD are required' });
  }

  try {
    const [[order]] = await db.execute('SELECT order_id FROM `ORDERS` WHERE order_id = ?', [order_id]);
    if (!order) {
      return res.status(400).json({ error: `Order ${order_id} does not exist` });
    }

    const [[truck]] = await db.execute('SELECT reg_no FROM TRUCK WHERE reg_no = ?', [reg_no]);
    if (!truck) {
      return res.status(400).json({ error: `Truck ${reg_no} does not exist` });
    }

    const [[driver]] = await db.execute('SELECT driver_id FROM DRIVER WHERE driver_id = ?', [driver_id]);
    if (!driver) {
      return res.status(400).json({ error: `Driver ${driver_id} does not exist` });
    }

    // Check if truck is busy
    const [[busyTruck]] = await db.execute('SELECT 1 FROM SHIPMENT WHERE reg_no = ? AND status = "In Transit"', [reg_no]);
    if (busyTruck) {
      return res.status(400).json({ error: 'Truck is currently in transit and unavailable' });
    }

    // Check if driver is busy
    const [[busyDriver]] = await db.execute('SELECT 1 FROM SHIPMENT WHERE driver_id = ? AND status = "In Transit"', [driver_id]);
    if (busyDriver) {
      return res.status(400).json({ error: 'Driver is currently in transit and unavailable' });
    }

    const s_date = new Date().toISOString().slice(0, 10);

    // Set status to 'Initiated'
    const [result] = await db.execute(
      'INSERT INTO SHIPMENT (s_date, ETD, order_id, reg_no, driver_id,status) VALUES (?, ?, ?, ?, ?, ?)',
      [s_date, ETD, order_id, reg_no, driver_id, 'Initiated']
    );

    const [rows] = await db.execute('SELECT * FROM SHIPMENT WHERE shipment_id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/trucks', async (req, res) => {
  try {
    const { status, capacity } = req.query;
    let query = `
      SELECT t.*, 
        CASE WHEN EXISTS (
          SELECT 1 FROM SHIPMENT s WHERE s.reg_no = t.reg_no AND s.status = 'In Transit'
        ) THEN 'Busy' ELSE 'Available' END AS status
      FROM TRUCK t
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== "" && status !== "All") {
      query += ' AND (CASE WHEN EXISTS (SELECT 1 FROM SHIPMENT s WHERE s.reg_no = t.reg_no AND s.status = "In Transit") THEN "Busy" ELSE "Available" END) = ?';
      params.push(status);
    }
    if (capacity && capacity !== "") {
      query += ' AND t.capacity >= ?';
      params.push(Number(capacity));
    }

    query += ' ORDER BY t.reg_no DESC';
    console.log("Query:", query);
    console.log("Params:", params);

    const [rows] = await db.execute(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DRIVERS ---
app.get('/drivers', async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT d.*, 
        CASE WHEN EXISTS (
          SELECT 1 FROM SHIPMENT s WHERE s.driver_id = d.driver_id AND s.status = 'In Transit'
        ) THEN 'Busy' ELSE 'Available' END AS status
      FROM DRIVER d
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== "" && status !== "All") {
      query += ' AND (CASE WHEN EXISTS (SELECT 1 FROM SHIPMENT s WHERE s.driver_id = d.driver_id AND s.status = "In Transit") THEN "Busy" ELSE "Available" END) = ?';
      params.push(status);
    }

    query += ' ORDER BY d.driver_id DESC';
    console.log("Query:", query);
    console.log("Params:", params);

    const [rows] = await db.execute(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



app.post('/orders', async (req, res) => {
  const { pickup_location, delivery_location, cargo_type, weight, client_id } = req.body;
  const order_date = new Date();

  if (!pickup_location || !delivery_location || !cargo_type || !weight || !client_id) {
    return res.status(400).json({ error: 'Missing required order fields' });
  }

  try {
    const [result] = await db.execute(
      'INSERT INTO `ORDERS` (order_date, pickup_location, delivery_location, cargo_type, weight, client_id) VALUES (?, ?, ?, ?, ?, ?)',
      [order_date, pickup_location, delivery_location, cargo_type, weight, client_id]
    );

    const [rows] = await db.execute('SELECT * FROM `ORDERS` WHERE order_id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/shipments/:id/status', async (req, res) => {
  const shipmentId = req.params.id;
  const { status } = req.body;

  const validStatuses = ['Initiated', 'In Transit', 'Completed'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be Initiated, In Transit, or Completed.' });
  }

  try {
    const [result] = await db.execute(
      'UPDATE SHIPMENT SET status = ? WHERE shipment_id = ?',
      [status, shipmentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Shipment not found' });
    }

    const [rows] = await db.execute('SELECT * FROM SHIPMENT WHERE shipment_id = ?', [shipmentId]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// --- DELETE ENDPOINTS ---

// Delete order (also deletes corresponding shipment)
app.delete('/orders/:id', async (req, res) => {
  const orderId = req.params.id;
  try {
   
    // Delete order
    const [result] = await db.execute('DELETE FROM ORDERS WHERE order_id = ?', [orderId]);

    if (result.affectedRows === 0) {
      await db.execute('ROLLBACK');
      return res.status(404).json({ error: 'Order not found' });
    }

    await db.execute('COMMIT');
    res.json({ message: 'Order and associated shipment deleted successfully' });
  } catch (err) {
    await db.execute('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

app.delete('/clients/:id', async (req, res) => {
  const clientId = req.params.id;
  try {
    // Check if client has orders
    const [orderCheck] = await db.execute('SELECT 1 FROM ORDERS WHERE client_id = ? LIMIT 1', [clientId]);

    if (orderCheck.length > 0) {
      return res.status(400).json({ error: 'Cannot delete client with existing orders' });
    }

    // Delete client
    const [result] = await db.execute('DELETE FROM CLIENT WHERE client_id = ?', [clientId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json({ message: 'Client deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/shipments/:id', async (req, res) => {
  const shipmentId = req.params.id;
  try {
    const [result] = await db.execute('DELETE FROM SHIPMENT WHERE shipment_id = ?', [shipmentId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Shipment not found' });
    }

    res.json({ message: 'Shipment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete truck (only if not busy)
app.delete('/trucks/:reg_no', async (req, res) => {
  const regNo = req.params.reg_no;
  try {
    // Check if truck is busy (has shipment in transit)
    const [busyCheck] = await db.execute(
      'SELECT 1 FROM SHIPMENT WHERE reg_no = ? AND status = "In Transit" LIMIT 1',
      [regNo]
    );

    if (busyCheck.length > 0) {
      return res.status(400).json({ error: 'Cannot delete truck that is currently busy' });
    }

    // Delete truck
    const [result] = await db.execute('DELETE FROM TRUCK WHERE reg_no = ?', [regNo]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Truck not found' });
    }

    res.json({ message: 'Truck deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete driver (only if not busy)
app.delete('/drivers/:id', async (req, res) => {
  const driverId = req.params.id;
  try {
    // Check if driver is busy (has shipment in transit)
    const [busyCheck] = await db.execute(
      'SELECT 1 FROM SHIPMENT WHERE driver_id = ? AND status = "In Transit" LIMIT 1',
      [driverId]
    );

    if (busyCheck.length > 0) {
      return res.status(400).json({ error: 'Cannot delete driver that is currently busy' });
    }

    // Delete driver
    const [result] = await db.execute('DELETE FROM DRIVER WHERE driver_id = ?', [driverId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    res.json({ message: 'Driver deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});