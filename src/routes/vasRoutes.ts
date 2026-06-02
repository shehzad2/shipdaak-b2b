import { Router } from "express"
import { getVas, createVas, filterVas } from "../controllers/vasController"
import { auth } from "../middleware/auth"

const router = Router()

router.get("/", auth, getVas)
router.post("/", auth, createVas)
router.post("/filter", auth, filterVas)

export default router