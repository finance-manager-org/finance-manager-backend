import { Router } from "express";

import {
    createTagPocket,
    getTagsByAccount,
    updateTagPocket,
    deleteTagPocket
} from "../controllers/tagPocket.controller";

import verifyToken from "../middlewares/auth.middleware";

const router = Router();

router.post("/",createTagPocket,verifyToken);
router.get("/:id",getTagsByAccount,verifyToken);
router.put("/",updateTagPocket,verifyToken);
router.delete("/",deleteTagPocket,verifyToken);


export default router;
