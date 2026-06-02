import express from 'express'
import { calculatePrice, getRateChart } from '@/controllers/pricingController'
import { auth } from '@/middleware/auth'
import { checkPermission } from '@/middleware/checkPermission'


const router = express.Router()

router.post(
  '/calculate',
  auth,
  checkPermission('calculate_price'),
  calculatePrice
)

router.post(
  '/rate-chart',
  auth,
  checkPermission('view_rate_chart'),
  getRateChart
)

export default router