import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "data", "orders.json");
const DISHES_FILE = path.join(__dirname, "data", "dishes.json");

const app = express();
app.use(cors());
app.use(express.json());

// Ensure data file exists
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, "{}", "utf-8");
}
if (!fs.existsSync(DISHES_FILE)) {
  fs.writeFileSync(DISHES_FILE, "[]", "utf-8");
}

function readOrders() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
  } catch {
    return {};
  }
}

function writeOrders(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
}

function readDishes() {
  try {
    return JSON.parse(fs.readFileSync(DISHES_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeDishes(data) {
  fs.writeFileSync(DISHES_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Get order for a date
app.get("/api/order/:date", (req, res) => {
  const orders = readOrders();
  const order = orders[req.params.date] || null;
  res.json(order);
});

// Save order for a date
app.put("/api/order/:date", (req, res) => {
  const { date } = req.params;
  const { dishes } = req.body;

  if (!dishes || !dishes.breakfast || !dishes.lunch || !dishes.dinner) {
    return res.status(400).json({ error: "Invalid order data" });
  }

  const orders = readOrders();
  orders[date] = {
    date,
    dishes,
    updatedAt: new Date().toISOString(),
  };
  writeOrders(orders);

  res.json(orders[date]);
});

// Get all dishes
app.get("/api/dishes", (_req, res) => {
  res.json(readDishes());
});

// Save all dishes
app.put("/api/dishes", (req, res) => {
  const { dishes } = req.body;
  if (!Array.isArray(dishes)) {
    return res.status(400).json({ error: "Invalid dishes data" });
  }
  writeDishes(dishes);
  res.json({ status: "ok", count: dishes.length });
});

// Reset dishes to default
app.post("/api/dishes/reset", (_req, res) => {
  try {
    const defaultDishes = JSON.parse(
      fs.readFileSync(path.join(__dirname, "data", "dishes.json"), "utf-8")
    );
    writeDishes(defaultDishes);
    res.json({ status: "ok", count: defaultDishes.length });
  } catch {
    res.status(500).json({ error: "Failed to reset dishes" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Menu server running on http://localhost:${PORT}`);
});
