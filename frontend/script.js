const apiBase = "http://localhost:3000";

const sections = {
  client: document.getElementById("section-client"),
  operator: document.getElementById("section-operator"),
  admin: document.getElementById("section-admin"),
};

const buttons = {
  client: document.getElementById("btn-client"),
  operator: document.getElementById("btn-operator"),
  admin: document.getElementById("btn-admin"),
};

function setActive(view) {
  Object.keys(sections).forEach((key) => {
    sections[key].classList.toggle("active", key === view);
    buttons[key].classList.toggle("active", key === view);
  });

  if (view === "client") loadClientDashboard();
  if (view === "operator") loadOperatorDashboard();
  if (view === "admin") loadAdminDashboard();
}

buttons.client.addEventListener("click", () => setActive("client"));
buttons.operator.addEventListener("click", () => setActive("operator"));
buttons.admin.addEventListener("click", () => setActive("admin"));

// --- Helper for building query strings ---
function toQueryString(params = {}) {
  return Object.entries(params)
    .filter(
      ([_, value]) =>
        value !== undefined &&
        value !== null &&
        value !== "" &&
        value !== "All",
    )
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value.toString().trim())}`,
    )
    .join("&");
}

// --- Fetch with params and log ---
async function fetchJsonWithParams(path, params = {}) {
  const query = toQueryString(params);
  const url = `${apiBase}${path}${query ? `?${query}` : ""}`;
  console.log("Fetching URL:", url);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Request failed with ${response.status}`);
  const data = await response.json();
  console.log("Data received:", data);
  return data;
}

async function fetchJson(path) {
  const response = await fetch(`${apiBase}${path}`);
  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }
  return response.json();
}

function renderTable(bodyId, items, rowBuilder) {
  const tbody = document.getElementById(bodyId);
  if (!items || items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="100%" style="text-align:center; color:#888; padding:16px;">No data found</td></tr>`;
    return;
  }
  tbody.innerHTML = items.map(rowBuilder).join("");
}

function formatNumber(value) {
  return Number(value).toFixed(2);
}

function formatDate(dateString) {
  if (!dateString) return "";
  if (typeof dateString !== "string") return String(dateString);

  const [year, month, day] = dateString.slice(0, 10).split("-");
  return `${day}-${month}-${year}`;
}

async function loadClientDashboard() {
  const today = new Date().toISOString().split("T")[0];  
  document.getElementById("order-date").setAttribute("min", today);


  try {
    const [orders, shipments] = await Promise.all([
      fetchJson("/orders"),
      fetchJson("/shipments"),
    ]);

    orders.sort((a, b) => Number(b.order_id) - Number(a.order_id));

    const shipmentMap = new Map(shipments.map((item) => [item.order_id, item]));

    renderTable(
      "client-orders-body",
      orders,
      (order) => `
      <tr>
        <td>${order.order_id}</td>
        <td>${formatDate(order.order_date)}</td>
        <td>${order.pickup_location}</td>
        <td>${order.delivery_location}</td>
        <td>${order.cargo_type}</td>
        <td>${formatNumber(order.weight)}</td>
        <td>${order.client_id}</td>
        <td><button class="delete-btn" onclick="deleteOrder(${order.order_id})">Delete</button></td>
      </tr>`,
    );

    renderTable("client-shipments-body", orders, (order) => {
      const shipment = shipmentMap.get(order.order_id);
      let status = shipment ? shipment.status : "Pending";
      let statusClass = "pending";
      if (shipment) {
        if (status === "Initiated") statusClass = "initiated";
        else if (status === "In Transit") statusClass = "in-transit";
        else if (status === "Completed") statusClass = "completed";
      }
      return `
      <tr>
        <td>${order.order_id}</td>
        <td>${shipment ? shipment.shipment_id : "N/A"}</td>
        <td>${shipment ? shipment.reg_no : "Pending"}</td>
        <td>${shipment ? shipment.driver_id : "Pending"}</td>
        <td>${shipment ? formatDate(shipment.ETD) : "TBD"}</td>
        <td><span class="status ${statusClass}">${status}</span></td>
      </tr>`;
    });
  } catch (error) {
    console.error("Client load error:", error);
  }
}

async function loadOperatorDashboard() {
  try {
    const truckStatus = document.getElementById(
      "filter-operator-truck-status",
    ).value;
    const truckCapacity = document.getElementById(
      "filter-operator-truck-capacity",
    ).value;
    const driverStatus = document.getElementById(
      "filter-operator-driver-status",
    ).value;
    const shipmentStatus = document.getElementById(
      "filter-operator-shipment-status",
    ).value;
    const shipmentDate = document.getElementById(
      "filter-operator-shipment-date",
    ).value;

    // Always fetch the latest data from the backend
    const [trucks, shipments, drivers, unassignedOrders] = await Promise.all([
      fetchJsonWithParams("/trucks", {
        status: truckStatus,
        capacity: truckCapacity,
      }),
      fetchJsonWithParams("/shipments", {
        status: shipmentStatus,
        date: shipmentDate,
      }),
      fetchJsonWithParams("/drivers", { status: driverStatus }),
      fetchJson("/orders/unassigned"),
    ]);

    renderTable(
      "operator-trucks-body",
      trucks,
      (truck) => `
      <tr>
        <td>${truck.reg_no}</td>
        <td>${truck.model}</td>
        <td>${formatNumber(truck.capacity)}</td>
        <td>${truck.owner_id}</td>
        <td>${truck.operator_id}</td>
        <td><span class="status ${truck.status.toLowerCase()}">${truck.status}</span></td>
        <td><button class="delete-btn" onclick="deleteTruck('${truck.reg_no}')">Delete</button></td>
      </tr>`,
    );

    renderTable(
      "operator-drivers-body",
      drivers,
      (driver) => `
      <tr>
        <td>${driver.driver_id}</td>
        <td>${driver.driver_name}</td>
        <td>${driver.license_no}</td>
        <td>${driver.d_phone}</td>
        <td>${driver.address}</td>
        <td><span class="status ${driver.status.toLowerCase()}">${driver.status}</span></td>
        <td><button class="delete-btn" onclick="deleteDriver(${driver.driver_id})">Delete</button></td>
      </tr>`,
    );

    renderTable(
      "operator-shipments-body",
      shipments,
      (shipment) => `
      <tr>
        <td>${shipment.shipment_id}</td>
        <td>${shipment.order_id}</td>
        <td>${shipment.reg_no}</td>
        <td>${shipment.driver_id}</td>
        <td>${formatDate(shipment.ETD)}</td>
        <td>
          <select class="status-select" data-id="${shipment.shipment_id}">
            <option value="Initiated" ${shipment.status === "Initiated" ? "selected" : ""}>Initiated</option>
            <option value="In Transit" ${shipment.status === "In Transit" ? "selected" : ""}>In Transit</option>
            <option value="Completed" ${shipment.status === "Completed" ? "selected" : ""}>Completed</option>
          </select>
        </td>
        <td><button class="delete-btn" onclick="deleteShipment(${shipment.shipment_id})">Delete</button></td>
      </tr>`,
    );

    if (unassignedOrders.length === 0) {
      document.getElementById("operator-unassigned-orders-body").innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center; padding:16px;">All orders are assigned</td>
        </tr>`;
    } else {
      renderTable(
        "operator-unassigned-orders-body",
        unassignedOrders,
        (order) => `
        <tr>
          <td>${order.order_id}</td>
          <td>${formatDate(order.order_date)}</td>
          <td>${order.pickup_location}</td>
          <td>${order.delivery_location}</td>
          <td>${order.cargo_type}</td>
          <td>${formatNumber(order.weight)}</td>
          <td>${order.client_id}</td>
          <td>
            <button 
              type="button" 
              class="assign-order-btn" 
              data-order-id="${order.order_id}" 
              onclick="scrollToShipment()">
              Create Shipment
            </button>
          </td>
        </tr>`,
      );
    }

    const availableTrucks = trucks.filter(
      (truck) => truck.status === "Available",
    );
    const truckSelect = document.getElementById("shipment-truck");
    truckSelect.innerHTML =
      '<option value="">Select Truck</option>' +
      (availableTrucks.length
        ? availableTrucks
            .map(
              (truck) =>
                `<option value="${truck.reg_no}">${truck.reg_no} - ${truck.model}</option>`,
            )
            .join("")
        : '<option value="">No trucks available</option>');

    const availableDrivers = drivers.filter(
      (driver) => driver.status === "Available",
    );
    const driverSelect = document.getElementById("shipment-driver");
    driverSelect.innerHTML =
      '<option value="">Select Driver</option>' +
      (availableDrivers.length
        ? availableDrivers
            .map(
              (driver) =>
                `<option value="${driver.driver_id}">${driver.driver_id} - ${driver.driver_name}</option>`,
            )
            .join("")
        : '<option value="">No drivers available</option>');

    document.querySelectorAll(".status-select").forEach((select) => {
      select.addEventListener("change", async (event) => {
        const shipmentId = event.target.dataset.id;
        const newStatus = event.target.value;
        await updateShipmentStatus(shipmentId, newStatus);
      });
    });

    document.querySelectorAll(".assign-order-btn").forEach((button) => {
      button.addEventListener("click", (event) => {
        const orderId = event.target.dataset.orderId;
        document.getElementById("shipment-order-id").value = orderId;
      });
    });
  } catch (error) {
    console.error("Operator load error:", error);
  }
}

function scrollToShipment() {
  document.getElementById("shipment-creation-card").scrollIntoView({
    behavior: "smooth",
  });
}

async function loadAdminDashboard() {
  try {
    // Get and trim filter values
    const orderClientId = document
      .getElementById("filter-order-client-id")
      .value.trim();
    const orderCargoType = document
      .getElementById("filter-order-cargo-type")
      .value.trim();
    const shipmentStatus = document
      .getElementById("filter-admin-shipment-status")
      .value.trim();
    const shipmentDate = document
      .getElementById("filter-admin-shipment-date")
      .value.trim();
    const truckStatus = document
      .getElementById("filter-admin-truck-status")
      .value.trim();
    const truckCapacity = document
      .getElementById("filter-admin-truck-capacity")
      .value.trim();
    const driverStatus = document
      .getElementById("filter-admin-driver-status")
      .value.trim();

    // Build params, only add if not empty/"All"
    const orderParams = {};
    if (orderClientId) orderParams.client_id = orderClientId;
    if (orderCargoType && orderCargoType !== "All")
      orderParams.cargo_type = orderCargoType;

    const shipmentParams = {};
    if (shipmentStatus && shipmentStatus !== "All")
      shipmentParams.status = shipmentStatus;
    if (shipmentDate) shipmentParams.date = shipmentDate;

    const truckParams = {};
    if (truckStatus && truckStatus !== "All") truckParams.status = truckStatus;
    if (truckCapacity) truckParams.capacity = truckCapacity;

    const driverParams = {};
    if (driverStatus && driverStatus !== "All")
      driverParams.status = driverStatus;

    // Fetch data with correct params
    const [clients, orders, shipments, trucks, drivers] = await Promise.all([
      fetchJson("/clients"),
      fetchJsonWithParams("/orders", orderParams),
      fetchJsonWithParams("/shipments", shipmentParams),
      fetchJsonWithParams("/trucks", truckParams),
      fetchJsonWithParams("/drivers", driverParams),
    ]);

    renderTable(
      "admin-clients-body",
      clients,
      (client) => `
      <tr>
        <td>${client.client_id}</td>
        <td>${client.client_name}</td>
        <td>${client.c_phone}</td>
        <td>${client.address}</td>
        <td><button class="delete-btn" onclick="deleteClient(${client.client_id})">Delete</button></td>
      </tr>`,
    );

    renderTable(
      "admin-orders-body",
      orders,
      (order) => `
      <tr>
        <td>${order.order_id}</td>
        <td>${formatDate(order.order_date)}</td>
        <td>${order.pickup_location}</td>
        <td>${order.delivery_location}</td>
        <td>${order.cargo_type}</td>
        <td>${formatNumber(order.weight)}</td>
        <td>${order.client_id}</td>
        <td><button class="delete-btn" onclick="deleteOrder(${order.order_id})">Delete</button></td>
      </tr>`,
    );

    renderTable(
      "admin-shipments-body",
      shipments,
      (shipment) => `
      <tr>
        <td>${shipment.shipment_id}</td>
        <td>${formatDate(shipment.s_date)}</td>
        <td>${formatDate(shipment.ETD)}</td>
        <td>${shipment.order_id}</td>
        <td>${shipment.reg_no}</td>
        <td>${shipment.driver_id}</td>
        <td><span class="status ${shipment.status.toLowerCase().replace(" ", "-")}">${shipment.status}</span></td>
        <td><button class="delete-btn" onclick="deleteShipment(${shipment.shipment_id})">Delete</button></td>
      </tr>`,
    );

    renderTable(
      "admin-trucks-body",
      trucks,
      (truck) => `
      <tr>
        <td>${truck.reg_no}</td>
        <td>${truck.model}</td>
        <td>${formatNumber(truck.capacity)}</td>
        <td>${truck.owner_id}</td>
        <td>${truck.operator_id}</td>
        <td><span class="status ${truck.status.toLowerCase()}">${truck.status}</span></td>
        <td><button class="delete-btn" onclick="deleteTruck('${truck.reg_no}')">Delete</button></td>
      </tr>`,
    );

    renderTable(
      "admin-drivers-body",
      drivers,
      (driver) => `
      <tr>
        <td>${driver.driver_id}</td>
        <td>${driver.driver_name}</td>
        <td>${driver.license_no}</td>
        <td>${driver.d_phone}</td>
        <td>${driver.address}</td>
        <td><span class="status ${driver.status.toLowerCase()}">${driver.status}</span></td>
        <td><button class="delete-btn" onclick="deleteDriver(${driver.driver_id})">Delete</button></td>
      </tr>`,
    );
  } catch (error) {
    console.error("Admin load error:", error);
  }
}

// --- DELETE FUNCTIONS ---
async function deleteShipment(shipmentId) {
  if (!confirm(`Are you sure you want to delete shipment ${shipmentId}?`)) {
    return;
  }

  try {
    const response = await fetch(`${apiBase}/shipments/${shipmentId}`, {
      method: "DELETE",
    });

    if (response.ok) {
      showToast("Shipment deleted successfully", "success");
      // Refresh the active dashboard
      if (sections.operator.classList.contains("active")) {
        loadOperatorDashboard();
      } else if (sections.admin.classList.contains("active")) {
        loadAdminDashboard();
      }
    } else {
      const error = await response.json();
      showToast(error.error || "Failed to delete shipment", "error");
    }
  } catch (error) {
    console.error("Delete shipment error:", error);
    showToast("Failed to delete shipment", "error");
  }
}


async function deleteClient(clientId) {
  if (!confirm(`Are you sure you want to delete client ${clientId}?`)) {
    return;
  }

  try {
    const response = await fetch(`${apiBase}/clients/${clientId}`, {
      method: "DELETE",
    });

    if (response.ok) {
      showToast("Client deleted successfully", "success");
      loadAdminDashboard();
    } else {
      const error = await response.json();
      showToast(error.error || "Failed to delete client", "error");
    }
  } catch (error) {
    console.error("Delete client error:", error);
    showToast("Failed to delete client", "error");
  }
}


async function deleteOrder(orderId) {
  if (
    !confirm(
      `Are you sure you want to delete order ${orderId}? This will also delete the associated shipment.`,
    )
  ) {
    return;
  }

  try {
    const response = await fetch(`${apiBase}/orders/${orderId}`, {
      method: "DELETE",
    });

    if (response.ok) {
      showToast("Order deleted successfully", "success");
      // Refresh the active dashboard
      if (sections.client.classList.contains("active")) {
        loadClientDashboard();
      } else if (sections.admin.classList.contains("active")) {
        loadAdminDashboard();
      }
    } else {
      const error = await response.json();
      showToast(error.error || "Failed to delete order", "error");
    }
  } catch (error) {
    console.error("Delete order error:", error);
    showToast("Failed to delete order", "error");
  }
}

async function deleteTruck(regNo) {
  if (!confirm(`Are you sure you want to delete truck ${regNo}?`)) {
    return;
  }

  try {
    const response = await fetch(`${apiBase}/trucks/${regNo}`, {
      method: "DELETE",
    });

    if (response.ok) {
      showToast("Truck deleted successfully", "success");
      // Refresh the active dashboard
      if (sections.operator.classList.contains("active")) {
        loadOperatorDashboard();
      } else if (sections.admin.classList.contains("active")) {
        loadAdminDashboard();
      }
    } else {
      const error = await response.json();
      showToast(error.error || "Failed to delete truck", "error");
    }
  } catch (error) {
    console.error("Delete truck error:", error);
    showToast("Failed to delete truck", "error");
  }
}

async function deleteDriver(driverId) {
  if (!confirm(`Are you sure you want to delete driver ${driverId}?`)) {
    return;
  }

  try {
    const response = await fetch(`${apiBase}/drivers/${driverId}`, {
      method: "DELETE",
    });

    if (response.ok) {
      showToast("Driver deleted successfully", "success");
      // Refresh the active dashboard
      if (sections.operator.classList.contains("active")) {
        loadOperatorDashboard();
      } else if (sections.admin.classList.contains("active")) {
        loadAdminDashboard();
      }
    } else {
      const error = await response.json();
      showToast(error.error || "Failed to delete driver", "error");
    }
  } catch (error) {
    console.error("Delete driver error:", error);
    showToast("Failed to delete driver", "error");
  }
}

function clearOrderFilters() {
  document.getElementById("filter-order-client-id").value = "";
  document.getElementById("filter-order-cargo-type").value = "All";
  loadAdminDashboard();
}

function clearShipmentFilters() {
  document.getElementById("filter-admin-shipment-status").value = "All";
  document.getElementById("filter-admin-shipment-date").value = "";
  loadAdminDashboard();
}

function clearTruckFilters() {
  document.getElementById("filter-admin-truck-status").value = "All";
  document.getElementById("filter-admin-truck-capacity").value = "";
  loadAdminDashboard();
}

function clearDriverFilters() {
  document.getElementById("filter-admin-driver-status").value = "All";
  loadAdminDashboard();
}

function clearOperatorTruckFilters() {
  document.getElementById("filter-operator-truck-status").value = "All";
  document.getElementById("filter-operator-truck-capacity").value = "";
  loadOperatorDashboard();
}

function clearOperatorDriverFilters() {
  document.getElementById("filter-operator-driver-status").value = "All";
  loadOperatorDashboard();
}

function clearOperatorShipmentFilters() {
  document.getElementById("filter-operator-shipment-status").value = "All";
  document.getElementById("filter-operator-shipment-date").value = "";
  loadOperatorDashboard();
}

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// --- ETD min date setup ---
document.addEventListener("DOMContentLoaded", () => {
  const etdInput = document.getElementById("shipment-etd");
  if (etdInput) {
    const today = new Date().toISOString().split("T")[0];
    etdInput.setAttribute("min", today);
  }
});

document
  .getElementById("shipment-form")
  .addEventListener("submit", async (event) => {
    event.preventDefault();

    const etdInput = document.getElementById("shipment-etd");
    const selectedETD = etdInput.value;

    const payload = {
      order_id: Number(document.getElementById("shipment-order-id").value),
      reg_no: document.getElementById("shipment-truck").value,
      driver_id: Number(document.getElementById("shipment-driver").value),
      ETD: selectedETD,
    };

    try {
      const response = await fetch(`${apiBase}/shipments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorBody = await response.json();
        showToast(errorBody.error || "Unable to create shipment", "error");
        return;
      }

      const created = await response.json();
      showToast(
        `Shipment ${created.shipment_id} created successfully.`,
        "success",
      );
      document.getElementById("shipment-form").reset();
      loadOperatorDashboard();
    } catch (error) {
      showToast(`Shipment creation failed: ${error.message}`, "error");
    }
  });

document
  .getElementById("order-form")
  .addEventListener("submit", async (event) => {
    event.preventDefault();

    const orderDateInput = document.getElementById("order-date");
    const selectedDate = orderDateInput.value;
    const today = new Date().toISOString().split("T")[0];

    if (!selectedDate) {
      orderDateInput.value = today;
    }

    const payload = {
      order_date: selectedDate || today,
      pickup_location: document.getElementById("pickup-location").value.trim(),
      delivery_location: document
        .getElementById("delivery-location")
        .value.trim(),
      cargo_type: document.getElementById("cargo-type").value.trim(),
      weight: Number(document.getElementById("weight").value),
      client_id: Number(document.getElementById("client-id").value),
    };

    try {
      const response = await fetch(`${apiBase}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorBody = await response.json();
        showToast(errorBody.error || "Unable to create order", "error");
        return;
      }

      const created = await response.json();
      showToast(`Order ${created.order_id} created successfully.`, "success");
      document.getElementById("order-form").reset();
      loadClientDashboard();
    } catch (error) {
      showToast(`Order save failed: ${error.message}`, "error");
    }
  });

// --- Shipment status update handler ---
async function updateShipmentStatus(shipmentId, status) {
  showToast("Updating status...", "success");
  try {
    const response = await fetch(`${apiBase}/shipments/${shipmentId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (!response.ok) {
      const errorBody = await response.json();
      showToast(errorBody.error || "Unable to update status", "error");
      return;
    }

    const updated = await response.json();
    showToast(
      `Status updated to ${updated.status} for shipment ${shipmentId}.`,
      "success",
    );
    loadOperatorDashboard();
  } catch (error) {
    showToast(`Status update failed: ${error.message}`, "error");
  }
}

// --- Admin Orders Filter: Trigger API on filter input change ---

// 1. Add event listeners to filter inputs
document
  .getElementById("filter-order-client-id")
  .addEventListener("change", applyOrderFilters);
document
  .getElementById("filter-order-cargo-type")
  .addEventListener("change", applyOrderFilters);
document
  .getElementById("filter-admin-shipment-status")
  .addEventListener("change", applyShipmentFilters);
document
  .getElementById("filter-admin-shipment-date")
  .addEventListener("change", applyShipmentFilters);
document
  .getElementById("filter-admin-truck-status")
  .addEventListener("change", applyTruckFilters);
document
  .getElementById("filter-admin-truck-capacity")
  .addEventListener("change", applyTruckFilters);
document
  .getElementById("filter-admin-driver-status")
  .addEventListener("change", loadAdminDashboard);

document
  .getElementById("filter-operator-truck-status")
  .addEventListener("change", loadOperatorDashboard);
document
  .getElementById("filter-operator-truck-capacity")
  .addEventListener("change", loadOperatorDashboard);
document
  .getElementById("filter-operator-driver-status")
  .addEventListener("change", loadOperatorDashboard);
document
  .getElementById("filter-operator-shipment-status")
  .addEventListener("change", loadOperatorDashboard);
document
  .getElementById("filter-operator-shipment-date")
  .addEventListener("change", loadOperatorDashboard);

// 2. Filter function
async function applyOrderFilters() {
  const client_id = document
    .getElementById("filter-order-client-id")
    .value.trim();
  const cargo_type = document
    .getElementById("filter-order-cargo-type")
    .value.trim();
  let payload = {};
  if (client_id) payload.client_id = client_id;
  if (cargo_type && cargo_type !== "All") payload.cargo_type = cargo_type;

  const response = await fetch("http://localhost:3000/orders/filter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  renderTable(
    "admin-orders-body",
    data,
    (order) => `
    <tr>
      <td>${order.order_id}</td>
      <td>${formatDate(order.order_date)}</td>
      <td>${order.pickup_location}</td>
      <td>${order.delivery_location}</td>
      <td>${order.cargo_type}</td>
      <td>${formatNumber(order.weight)}</td>
      <td>${order.client_id}</td>
      <td><button class="delete-btn" onclick="deleteOrder(${order.order_id})">Delete</button></td>
    </tr>
  `,
  );
}

document
  .getElementById("filter-admin-shipment-status")
  .addEventListener("change", applyShipmentFilters);
document
  .getElementById("filter-admin-shipment-date")
  .addEventListener("change", applyShipmentFilters);

async function applyShipmentFilters() {
  const status = document
    .getElementById("filter-admin-shipment-status")
    .value.trim();
  const date = document
    .getElementById("filter-admin-shipment-date")
    .value.trim();
  let payload = {};
  if (status && status !== "All") payload.status = status;
  if (date) payload.date = date;

  const response = await fetch("http://localhost:3000/shipments/filter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  renderTable(
    "admin-shipments-body",
    data,
    (shipment) => `
    <tr>
      <td>${shipment.shipment_id}</td>
      <td>${formatDate(shipment.s_date)}</td>
      <td>${formatDate(shipment.ETD)}</td>
      <td>${shipment.order_id}</td>
      <td>${shipment.reg_no}</td>
      <td>${shipment.driver_id}</td>
      <td><span class="status ${shipment.status.toLowerCase().replace(" ", "-")}">${shipment.status}</span></td>
    </tr>
  `,
  );
}

// --- Truck Filter Function ---
async function applyTruckFilters() {
  const status = document
    .getElementById("filter-admin-truck-status")
    .value.trim();
  const capacity = document
    .getElementById("filter-admin-truck-capacity")
    .value.trim();
  const params = {};
  if (status && status !== "All") params.status = status;
  if (capacity) params.capacity = capacity;

  const trucks = await fetchJsonWithParams("/trucks", params);
  renderTable(
    "admin-trucks-body",
    trucks,
    (truck) => `
    <tr>
      <td>${truck.reg_no}</td>
      <td>${truck.model}</td>
      <td>${formatNumber(truck.capacity)}</td>
      <td>${truck.owner_id}</td>
      <td>${truck.operator_id}</td>
      <td><span class="status ${truck.status.toLowerCase()}">${truck.status}</span></td>
      <td><button class="delete-btn" onclick="deleteTruck('${truck.reg_no}')">Delete</button></td>
    </tr>
  `,
  );
}

setActive("client");
