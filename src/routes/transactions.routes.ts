import { Router } from "express";
import {
  createTransaction,
  getAllTransactions,
  getTransactionById,
  getTransactionsByDate,
  getTransactionsByTypeAndDate,
  updateTransaction,
  deleteTransaction,
} from "../controllers/transactions.controller";
import {
  signupValidation,
  loginValidation,
  validate,
} from "../validators/auth.validator";
import verifyToken from "../middlewares/auth.middleware";

const router = Router();

router.post("/", verifyToken, createTransaction);
router.get("/", verifyToken, getAllTransactions);
router.get("/:id", verifyToken, getTransactionById);
router.get("/byDate", verifyToken, getTransactionsByDate);
router.get("/byTypeDate", verifyToken, getTransactionsByTypeAndDate);
router.put("/", verifyToken, updateTransaction);
router.delete("/", verifyToken, deleteTransaction);

/*
router.post("/signup", signupValidation, validate, signup);
router.post("/login", loginValidation, validate, login);
router.post("/logout", verifyToken, logout);
router.get("/profile", verifyToken, getProfile);
router.post("/recover", recoverPass);
router.post("/reset/:token", resetPass);
*/

export default router;
