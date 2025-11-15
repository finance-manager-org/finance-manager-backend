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
router.get("/date/:date", verifyToken, getTransactionsByDate);
router.get("/type/:type/date/:date", verifyToken, getTransactionsByTypeAndDate);
router.get("/:id", verifyToken, getTransactionById);
router.put("/:id", verifyToken, updateTransaction);
router.delete("/:id", verifyToken, deleteTransaction);

/*
router.post("/signup", signupValidation, validate, signup);
router.post("/login", loginValidation, validate, login);
router.post("/logout", verifyToken, logout);
router.get("/profile", verifyToken, getProfile);
router.post("/recover", recoverPass);
router.post("/reset/:token", resetPass);
*/

export default router;
