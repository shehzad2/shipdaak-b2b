import express from "express"
import { calculateRate,getStates,getPincode  } from "../controllers/rateCalculatorController"

const router = express.Router()

router.post("/calculate", calculateRate)
router.post("/get-states", getStates)
router.get("/pincode/:pincode", getPincode)

export default router