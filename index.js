const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.PORT || 5000;

// ---------------- Mongo URI CHECK ----------------
if (!process.env.MONGO_URI) {
  console.error("❌ MONGO_URI is missing");
  process.exit(1);
}

const uri = process.env.MONGO_URI;

// ---------------- Mongo Client ----------------
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let servicesCollection;
let bookingsCollection;
let orderCollection;

// ---------------- Connect DB ----------------
async function connectDB() {
  try {
    await client.connect();
    const db = client.db("PawMart");

    servicesCollection = db.collection("services");
    bookingsCollection = db.collection("bookings");
    orderCollection = db.collection("orders");

    console.log("✅ MongoDB connected successfully");
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error.message);
    process.exit(1);
  }
}

// ---------------- Routes ----------------
app.get("/", (req, res) => {
  res.send("Hello Developer! Server is running...");
});

// ---------- GET all services ----------
app.get("/services", async (req, res) => {
  try {
    if (!servicesCollection) {
      return res.status(500).send({ error: "Database not ready" });
    }

    const { category } = req.query;
    const query = category ? { category } : {};
    const services = await servicesCollection.find(query).toArray();

    res.status(200).send(services);
  } catch (error) {
    console.error("Services fetch error:", error);
    res.status(500).send({ error: "Failed to fetch services" });
  }
});

// ---------- GET single service ----------
app.get("/services/:id", async (req, res) => {
  try {
    const service = await servicesCollection.findOne({
      _id: new ObjectId(req.params.id),
    });

    if (!service) {
      return res.status(404).send({ message: "Service not found" });
    }

    res.send(service);
  } catch (error) {
    res.status(500).send({ error: "Failed to fetch service" });
  }
});

// ---------- POST new service ----------
app.post("/services", async (req, res) => {
  try {
    const service = req.body;

    if (!service.productName || !service.category) {
      return res.status(400).send({ error: "Missing required fields" });
    }

    service.createdAt = new Date();
    const result = await servicesCollection.insertOne(service);

    res.status(201).send(result);
  } catch (error) {
    res.status(500).send({ error: "Failed to add service" });
  }
});

// ---------- UPDATE service ----------
app.put("/update-service/:id", async (req, res) => {
  try {
    const result = await servicesCollection.updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: req.body }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ message: "Service not found" });
    }

    res.send({ message: "Service updated successfully" });
  } catch (error) {
    res.status(500).send({ error: "Failed to update service" });
  }
});

// ---------- DELETE service ----------
app.delete("/services/:id", async (req, res) => {
  try {
    const result = await servicesCollection.deleteOne({
      _id: new ObjectId(req.params.id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).send({ message: "Service not found" });
    }

    res.send({ message: "Service deleted successfully" });
  } catch (error) {
    res.status(500).send({ error: "Failed to delete service" });
  }
});

// ---------- BOOKINGS ----------
app.post("/bookings", async (req, res) => {
  try {
    const booking = req.body;

    if (!booking.email || !booking.productId) {
      return res.status(400).send({ error: "Missing required fields" });
    }

    booking.createdAt = new Date();
    const result = await bookingsCollection.insertOne(booking);

    res.status(201).send({
      message: "Booking successful",
      bookingId: result.insertedId,
    });
  } catch (error) {
    res.status(500).send({ error: "Booking failed" });
  }
});

// ---------- GET bookings by user email ----------
app.get("/bookings", async (req, res) => {
  try {
    if (!bookingsCollection) {
      return res.status(500).send({ error: "Database not ready" });
    }

    const { email } = req.query;

    // Validation
    if (!email) {
      return res.status(400).send({ error: "Email query is required" });
    }

    const orders = await bookingsCollection
      .find({ email })
      .sort({ createdAt: -1 }) // latest orders first
      .toArray();

    res.status(200).send(orders);
  } catch (error) {
    console.error("Bookings fetch error:", error);
    res.status(500).send({ error: "Failed to fetch bookings" });
  }
});


// ---------- ORDERS ----------
app.get("/orders", async (req, res) => {
  try {
    const orders = await orderCollection.find().toArray();
    res.send(orders);
  } catch (error) {
    res.status(500).send({ error: "Failed to fetch orders" });
  }
});

// ---------------- Start Server AFTER DB ----------------
async function startServer() {
  await connectDB();

  app.listen(port, () => {
    console.log(`🚀 Server running on port ${port}`);
  });
}

startServer();
