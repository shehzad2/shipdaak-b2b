import express from "express"
import upload from "../middleware/upload"
import { uploadPincodeZone } from "../controllers/uploadExcelController"

const router = express.Router()

router.post("/pincode", upload.single("file"), uploadPincodeZone)
router.get("/test", (req, res) => {
  res.send("Upload route working")
})
export default router