import { Router } from "express";

import {
  createAccount,
  getAccountsByUser,
  updateAccount,
  deleteAccount,
} from "../controllers/account.controller";

import verifyToken from "../middlewares/auth.middleware";

const router = Router();

router.post("/", verifyToken, createAccount);
router.get("/:id", verifyToken, getAccountsByUser);
router.put("/", verifyToken, updateAccount);
router.delete("/", verifyToken, deleteAccount);

export default router;
