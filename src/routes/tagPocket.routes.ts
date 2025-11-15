import { Router } from "express";

import {
  createTagPocket,
  getTagsByAccount,
  getAllUserTags,
  updateTagPocket,
  deleteTagPocket,
} from "../controllers/tagPocket.controller";

import verifyToken from "../middlewares/auth.middleware";

const router = Router();

router.post("/", verifyToken, createTagPocket);
router.get("/", verifyToken, getAllUserTags);
router.get("/account/:accountId", verifyToken, getTagsByAccount);
router.put("/:id", verifyToken, updateTagPocket);
router.delete("/:id", verifyToken, deleteTagPocket);

export default router;
