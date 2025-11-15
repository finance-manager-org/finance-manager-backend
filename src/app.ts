import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes";
import transactionRoutes from "./routes/transactions.routes";
import accountRoutes from "./routes/account.routes";
import tagPocketRoutes from "./routes/tagPocket.routes";
import categoryRoutes from "./routes/category.routes";
import cookieParser from "cookie-parser";
//import "./jobs/cleanUpSeccions";


const app = express();

// Middlewares

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173", 
    credentials: true, 
    optionsSuccessStatus: 200
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logger middleware para debugging
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.path}`);
  next();
});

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
