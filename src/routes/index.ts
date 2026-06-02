import express from 'express';
import authRoutes from './authRoutes';
import shipmentRoutes from './shipmentRoutes';
import adminRoutes from './adminRoutes'
import pricingRoutes from './pricingRoutes'
import courierRoutes from "./courierRoutes"
import vasRoutes from "./vasRoutes"
import uploadRoutes from "./uploadRoutes"
import serviceabilityRoutes from "./serviceabilityRoutes"
import rateRoutes from "./rateRoutes"
const router = express.Router();

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes)
router.use('/pricing', pricingRoutes)
router.use('/shipments', shipmentRoutes);
router.use("/couriers", courierRoutes)
router.use("/vas", vasRoutes)
router.use("/upload", uploadRoutes)
router.use("/serviceability", serviceabilityRoutes)
router.use("/rate", rateRoutes)
export default router;