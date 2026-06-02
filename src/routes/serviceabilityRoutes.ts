import express from "express"
import { checkServiceability } from "../controllers/serviceabilityController"

const router = express.Router()

router.post("/check", checkServiceability)

export default router