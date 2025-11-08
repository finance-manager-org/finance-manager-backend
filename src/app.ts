import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes";
import transactionRoutes from "./routes/transactions.routes";
import accountRoutes from "./routes/account.routes";
import tagPocketRoutes from "./routes/tagPocket.routes";
import categoryRoutes from "./routes/category.routes";
import "./jobs/cleanupSessions";


const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas
app.use("/api/auth", authRoutes);
app.use("/api/transaction",transactionRoutes);
app.use("/api/account",accountRoutes);
app.use("/api/tag",tagPocketRoutes);
app.use("/api/category",categoryRoutes);

// Ruta de prueba
app.get("/", (req, res) => {
  res.json({ message: "API de Autenticación funcionando" });
});

// Manejo de errores 404
app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

export default app;
