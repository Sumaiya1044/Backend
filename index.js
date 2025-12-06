
const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.PORT || 5000;


const uri = process.env.MONGO_URI;
  

const client = new MongoClient(uri, { serverApi: ServerApiVersion.v1 });

let servicesCollection;
let bookingsCollection;
let orderCollection; // <-- Added orders collection


async function run() {
  try {
    await client.connect();
    const db = client.db("PawMart");
    servicesCollection = db.collection("services");
    bookingsCollection = db.collection("bookings");
    orderCollection = db.collection("orders"); // <-- Added orders collection
    console.log("Successfully connected to MongoDB!");
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
  }
}

run();


app.get("/", (req, res) => {
  res.send("Hello Developer! Server is running...");
});



// GET all services + category filter
app.get("/services", async (req, res) => {
  try {
    const { category } = req.query;
    const query = category ? { category } : {};
    const result = await servicesCollection.find(query).toArray();
    res.send(result);
  } catch (err) {
    res.status(500).send({ error: "Failed to fetch services" });
  }
});

// GET single service
app.get("/services/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const result = await servicesCollection.findOne({ _id: new ObjectId(id) });
    if (!result) return res.status(404).send({ message: "Service not found" });
    res.send(result);
  } catch (err) {
    res.status(500).send({ error: "Failed to fetch service" });
  }
});

// POST new service
app.post("/services", async (req, res) => {
  try {
    const service = req.body;
    if (!service.productName || !service.category) {
      return res.status(400).send({ error: "Missing required fields" });
    }
    service.createdAt = new Date();
    const result = await servicesCollection.insertOne(service);
    res.status(201).send(result);
  } catch (err) {
    res.status(500).send({ error: "Failed to add service" });
  }
});

// UPDATE service
app.put("/update-service/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const updatedData = req.body;
    const result = await servicesCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updatedData }
    );
    if (result.matchedCount === 0) return res.status(404).send({ message: "Service not found" });
    res.send({ message: "Service updated successfully" });
  } catch (err) {
    res.status(500).send({ error: "Failed to update service" });
  }
});

// DELETE service
app.delete("/services/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const result = await servicesCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) return res.status(404).send({ message: "Service not found" });
    res.send({ message: "Service deleted successfully" });
  } catch (err) {
    res.status(500).send({ error: "Failed to delete service" });
  }
});

// GET services by user email
app.get("/my-services", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) return res.status(400).send({ error: "Email is required" });
    const result = await servicesCollection.find({ email }).toArray();
    res.send(result);
  } catch (err) {
    res.status(500).send({ error: "Failed to fetch user's services" });
  }
});

// ------------------- Bookings Routes -------------------

// POST new booking with percentage-based price adjustment
app.post("/bookings", async (req, res) => {
  try {
    const booking = req.body;

    // Validate required fields
    if (
      !booking.buyerName ||
      !booking.email ||
      !booking.productId ||
      !booking.address ||
      !booking.date ||
      !booking.phone
    ) {
      return res.status(400).send({ error: "Missing required fields" });
    }

    // ---------- Price adjustment ----------
    const taxPercent = 10; // 10% tax
    const discountPercent = 5; // 5% discount
    let originalPrice = parseFloat(booking.price);
    if (isNaN(originalPrice)) originalPrice = 0;

    // Apply tax
    let finalPrice = originalPrice + (originalPrice * taxPercent) / 100;

    // Apply discount
    finalPrice = finalPrice - (finalPrice * discountPercent) / 100;

    booking.price = finalPrice.toFixed(2); // save as string with 2 decimals
    // -------------------------------------

    booking.createdAt = new Date();

    const result = await bookingsCollection.insertOne(booking);
    console.log("New booking inserted:", result);
    res.status(201).send({
      message: "Booking saved successfully",
      bookingId: result.insertedId,
      finalPrice: booking.price,
    });
  } catch (err) {
    console.error("Booking error:", err);
    res.status(500).send({ error: "Failed to save booking" });
  }
});

// GET all bookings (for admin)
app.get("/bookings", async (req, res) => {
  try {
    const bookings = await bookingsCollection.find({}).toArray();
    res.send(bookings);
  } catch (err) {
    res.status(500).send({ error: "Failed to fetch bookings" });
  }
});


app.get("/my-bookings", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) return res.status(400).send({ error: "Email is required" });
    const bookings = await bookingsCollection.find({ email }).toArray();
    res.send(bookings);
  } catch (err) {
    res.status(500).send({ error: "Failed to fetch user's bookings" });
  }
});


app.get("/orders", async (req, res) => {
  try {
    const result = await orderCollection.find().toArray();
    res.status(200).send(result);
  } catch (err) {
    res.status(500).send({ error: "Failed to fetch orders" });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Server is listening on port ${port}`);
});
