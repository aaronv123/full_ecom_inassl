import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";
import productsRoutes from "./routes/productsRoutes.js";
import customersRoutes from "./routes/customersRoutes.js";
import ordersRoutes from "./routes/ordersRoutes.js";
import appointmentsRoutes from "./routes/appointmentsRoutes.js";
import Appointment from "./models/appointments.js";
import usersRoutes from "./routes/usersRoutes.js";
import { requireAuth } from "./middleware/requireAuth.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "API is running" });
});

app.use("/api/products", requireAuth, productsRoutes);
app.use("/api/customers", requireAuth, customersRoutes);
app.use("/api/orders", requireAuth, ordersRoutes);
app.use("/api/appointments", requireAuth, appointmentsRoutes);
app.use("/api/users", usersRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found." });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (
    error.name === "ValidationError" ||
    error.name === "CastError" ||
    error.type === "entity.parse.failed"
  ) {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: "A record with that email already exists." });
  }

  console.error(error);
  res.status(500).json({ message: "An unexpected server error occurred." });
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    await Appointment.createIndexes();
    console.log("Connected to MongoDB");
    app.listen(port, () => {
      console.log(`Server started on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
