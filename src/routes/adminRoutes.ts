import express from "express"
import { auth } from "@/middleware/auth"
import { checkPermission } from "@/middleware/checkPermission"
import upload from "../middleware/upload"

import * as role from "@/controllers/admin/roleController"
import * as permission from "@/controllers/admin/permissionController"
import * as user from "@/controllers/admin/userController"
import * as dp from "@/controllers/admin/deliveryPartnerController"
import * as mode from "@/controllers/admin/modeController"
import * as zone from "@/controllers/admin/zoneController"

import * as rateChart from "@/controllers/admin/rateChartController"
import * as vas from "@/controllers/admin/vasController"

import * as userMapping from "@/controllers/admin/userMappingController"

const router = express.Router()

// ROLES
router.post("/roles", auth, role.createRole)
router.get("/roles", auth, role.getRoles)
router.get("/roles/:id", auth, role.getRoleById)
router.delete("/roles/:id", auth, role.deleteRole)

// PERMISSIONS
router.post("/permissions", auth, permission.createPermission)
router.get("/permissions", auth, permission.getPermissions)
router.get("/permissions/grouped", auth, permission.getPermissionsGrouped)
router.delete("/permissions/:id", auth, permission.deletePermission)

// USERS
router.post("/users", auth, user.createUser)
router.get("/users", auth, user.getUsers)
router.get("/users/:id", auth, user.getUserById)
router.delete("/users/:id", auth, user.deleteUser)

// ASSIGN
router.post("/role/assign-permissions", auth, role.assignPermissionsToRole)

// DELIVERY PARTNER
router.post("/delivery-partner", auth, dp.createDeliveryPartner)
router.get("/delivery-partner", auth, dp.getDeliveryPartners)
router.get("/delivery-partner/:id", auth, dp.getDeliveryPartnerById)
router.put("/delivery-partner/:id", auth, dp.updateDeliveryPartner)
router.delete("/delivery-partner/:id", auth, dp.deleteDeliveryPartner)

// MODE
router.post("/mode", auth, mode.createMode)
router.get("/mode", auth, mode.getModes)
router.put("/mode/:id", auth, mode.updateMode)
router.delete("/mode/:id", auth, mode.deleteMode)

// ZONE
router.post("/zone", auth, checkPermission("zone.create"), zone.createZone)
router.get("/zones", auth, zone.getZones)
router.put("/zone/:id", auth, zone.updateZone)
router.delete("/zone/:id", auth, zone.deleteZone)

router.post("/zone/validate",auth,upload.single("file"),zone.validateZones)
router.post("/zone/import", auth, upload.single("file"), zone.importZones)

router.get("/zone/sample", zone.sampleZoneFile)


// RATE CHART

router.post("/rate-chart",auth,upload.fields([{name: "rateFile",maxCount: 1},{name: "vasFile",maxCount: 1}]),rateChart.createRateChart)
router.get("/rate-chart",auth,rateChart.getRateCharts)
router.get("/rate-chart/:id",auth,rateChart.getRateChartById)
router.put("/rate-chart/:id",auth,upload.fields([{name: "rateFile",maxCount: 1},{name: "vasFile",maxCount: 1}]),rateChart.updateRateChart)
router.delete("/rate-chart/:id",auth,rateChart.deleteRateChart)
router.post("/rate-chart/validate",auth,upload.fields([
    {
      name: "rateFile",
      maxCount: 1
    },
    {
      name: "vasFile",
      maxCount: 1
    }
  ]),
  rateChart.validateRateChart
)
router.get("/rate-chart/:id/download",rateChart.downloadRateChart)
// VAS MASTER
router.post("/vas",auth,vas.createVasMaster)
router.get("/vas",auth,vas.getVasMasters)
router.get("/vas/:id",auth,vas.getVasMasterById)
router.put("/vas/:id",auth,vas.updateVasMaster)
router.delete("/vas/:id",auth,vas.deleteVasMaster)


// USER MAPPING

router.post(
  "/user-mapping",
  auth,
  userMapping.createUserMapping
)

router.get(
  "/user-mapping",
  auth,
  userMapping.getUserMappings
)

router.put(
  "/user-mapping/:id",
  auth,
  userMapping.updateUserMapping
)

router.delete(
  "/user-mapping/:id",
  auth,
  userMapping.deleteUserMapping
)
export default router