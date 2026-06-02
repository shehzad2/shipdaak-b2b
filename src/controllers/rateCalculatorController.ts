import { Request, Response } from "express"
import prisma from "../config/prisma"

export const calculateRate = async (req: Request, res: Response) => {
  try {
    const {
      fromPincode,
      toPincode,
      boxes = [],
      invoiceValue = 0,
      isCod = false,
      isAbd = false,
      isPickup = false,
    } = req.body

    if (!fromPincode || !toPincode || !boxes.length) {
      return res.status(400).json({ message: "Invalid input" })
    }

    // ✅ STEP 1: Weight calculation
    let totalWeight = 0

    for (const box of boxes) {
      const actual = Number(box.weight)

      const volumetric =
        (Number(box.length) * Number(box.width) * Number(box.height)) / 5000

      totalWeight += Math.max(actual, volumetric)
    }

    // ✅ Round up weight (industry standard)
    totalWeight = Math.ceil(totalWeight)

    // STEP 2
    const from = await prisma.pincode.findUnique({
      where: { pincode: String(fromPincode) }
    })

    const to = await prisma.pincode.findUnique({
      where: { pincode: String(toPincode) }
    })

    if (!from || !to) {
      return res.status(404).json({ message: "Invalid pincode" })
    }

    // STEP 3: fetch all services at once
    const fromServices = await prisma.pincodeService.findMany({
      where: { pincodeId: from.id }
    })

    const toServices = await prisma.pincodeService.findMany({
      where: { pincodeId: to.id }
    })

    const courierIds = fromServices.map(s => s.courierId)
    const pricingList = await prisma.zonePricing.findMany({
      where: {
        courierId: { in: courierIds }
      }
    })

    // ✅ STEP 5: fetch couriers in bulk
    const couriers = await prisma.courier.findMany({
      where: { id: { in: courierIds } }
    })

    const courierMap = new Map(
      couriers.map(c => [c.id, c.displayName])
    )

    const round = (num: number) => Math.round(num * 100) / 100

    const results = []

    for (const fromService of fromServices) {

      
      if (isCod && !fromService.cod) continue

      const toService = toServices.find(
        t => t.courierId === fromService.courierId
      )

      if (isPickup && (!fromService.pickup || !toService?.pickup)) continue

    if (isCod && (!fromService.cod || !toService?.cod)) continue

    if (isAbd && (!fromService.abd || !toService?.cod)) continue


      if (!toService || !fromService.zone || !toService.zone) continue

      const pricing = pricingList.find(p =>
        p.courierId === fromService.courierId &&
        p.fromZone === fromService.zone &&
        p.toZone === toService.zone
      )

      if (!pricing) continue

      let baseRate = Number(pricing.ratePerKg) * totalWeight

      if (pricing.minCharge && baseRate < Number(pricing.minCharge)) {
        baseRate = Number(pricing.minCharge)
      }

      let codCharge = 0
      if (isCod) {
        codCharge = Math.max(
          Number(pricing.docketCharge || 0),
          (invoiceValue * 2) / 100
        )
      }

      const gst = (baseRate * Number(pricing.gstPercent || 0)) / 100

      results.push({
        courierId: fromService.courierId,
        courierName: courierMap.get(fromService.courierId),
        weight: totalWeight,
        rate: round(baseRate),
        codCharge: round(codCharge),
        gst: round(gst),
        total: round(baseRate + codCharge + gst)
      })
    }

    // ✅ STEP 6: sort cheapest first
    results.sort((a, b) => a.total - b.total)

    return res.json(results)

  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Internal server error" })
  }
}


export const getStates = async (req: Request, res: Response) => {
  try {
    const states = await prisma.pincode.findMany({
      where: {
        state: { not: null }
      },
      distinct: ['state'],
      select: { state: true },
      orderBy: { state: 'asc' }
    })

    return res.json(states.map(s => s.state))

  } catch {
    return res.status(500).json({ message: "Internal server error" })
  }
}


export const getPincode = async (req: Request, res: Response) => {
  try {
    const pincode = String(req.params.pincode)

    const data = await prisma.pincode.findUnique({
      where: { pincode },
      select: {
        pincode: true,
        city: true,
        state: true
      }
    })

    if (!data) {
      return res.status(404).json({ message: "Pincode not found" })
    }

    return res.json(data)
  } catch (err) {
    return res.status(500).json({ message: "Internal server error" })
  }
}