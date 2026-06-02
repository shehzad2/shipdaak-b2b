import express from "express"
import { getCouriers } from "../controllers/courierController"
import { auth } from "../middleware/auth"
import { checkPermission } from "../middleware/checkPermission"
import { downloadPincodeZone } from "../controllers/pincodeZoneController"

const router = express.Router()

router.get(
  "/",
  auth,
  checkPermission("view_couriers"),
  getCouriers
)

router.get("/pincode-zone/download", downloadPincodeZone)


export default router