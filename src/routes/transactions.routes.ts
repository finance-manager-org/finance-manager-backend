import { Router } from "express";
import {
  createTransaction,
  getAllTransactions,
  getTransactionById,
  getTransactionsByDate,
  getTransactionsByTypeAndDate,
  updateTransaction,
  deleteTransaction
} from "../controllers/transactions.controller";
import {
  signupValidation,
  loginValidation,
  validate,
} from "../validators/auth.validator";
import verifyToken from "../middlewares/auth.middleware";

const router = Router();

router.post("/",createTransaction,verifyToken);
router.get("/", getAllTransactions,verifyToken);
router.get("/:id",getTransactionById,verifyToken);
router.get("/byDate",getTransactionsByDate,verifyToken);
router.get("/byTypeDate",getTransactionsByTypeAndDate, verifyToken);
router.put("/",updateTransaction,verifyToken);
router.delete("/",deleteTransaction,verifyToken);

/*
router.post("/signup", signupValidation, validate, signup);
router.post("/login", loginValidation, validate, login);
router.post("/logout", verifyToken, logout);
router.get("/profile", verifyToken, getProfile);
router.post("/recover", recoverPass);
router.post("/reset/:token", resetPass);
*/

export default router;
