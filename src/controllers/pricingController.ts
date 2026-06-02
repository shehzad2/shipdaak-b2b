import prisma from '@/config/prisma'
import { Request, Response } from "express"

export const calculatePrice = async (req: any, res: any) => {
  try {
    const { pickupPincode, deliveryPincode, weight } = req.body

    const w = Number(weight)
    if (!w || w <= 0) {
      return res.status(400).json({ error: 'Invalid weight' })
    }

    // const pickupZones = await prisma.pincodeZone.findMany({
    //   where: { pincode: pickupPincode }
    // })

    // const deliveryZones = await prisma.pincodeZone.findMany({
    //   where: { pincode: deliveryPincode }
    // })

    // if (!pickupZones.length || !deliveryZones.length) {
    //   return res.status(400).json({ error: 'Invalid pincode' })
    // }

    // const courierIds = pickupZones.map(p => p.courierId)

    // const latestRecords = await prisma.zonePricing.groupBy({
    //   by: ["courierId"],
    //   where: { courierId: { in: courierIds } },
    //   _max: { createdAt: true }
    // })

  // const validRecords = latestRecords.filter(r => r._max.createdAt)

  //   const pricingData = await prisma.zonePricing.findMany({
  //     where: {
  //       OR: validRecords.map(r => ({
  //         courierId: r.courierId,
  //         createdAt: r._max.createdAt as Date
  //       }))
  //     },
  //     include: { courier: true }
  //   })
    const pricingMap: any = {}

    // pricingData.forEach(p => {
    //   if (!pricingMap[p.courierId]) pricingMap[p.courierId] = {}
    //   pricingMap[p.courierId][`${p.fromZone}-${p.toZone}`] = p
    // })

    const results: any[] = []

    // for (const pz of pickupZones) {
    //   const dz = deliveryZones.find(d => d.courierId === pz.courierId)
    //   if (!dz) continue

    //   const pricing = pricingMap[pz.courierId]?.[`${pz.zone}-${dz.zone}`]
    //   if (!pricing) continue

    //   const rate = Number(pricing.ratePerKg)
    //   const docket = Number(pricing.docketCharge || 0)
    //   const fsc = Number(pricing.fscPercent || 0)
    //   const gst = Number(pricing.gstPercent || 0)

    //   let charge = rate * w

    //   if (pricing.minCharge && charge < Number(pricing.minCharge)) {
    //     charge = Number(pricing.minCharge)
    //   }

    //   charge += docket

    //   const fscAmount = (charge * fsc) / 100
    //   charge += fscAmount

    //   const gstAmount = (charge * gst) / 100
    //   charge += gstAmount

    //   results.push({
    //     courierId: pz.courierId,
    //     courier: pricing.courier.name,
    //     zone: `${pz.zone} → ${dz.zone}`,
    //     total: Math.round(charge)
    //   })
    // }

    results.sort((a, b) => a.total - b.total)

    res.json(results)

  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Server error' })
  }
}


export const getRateChart = async (req: Request, res: Response) => {
  // try {
   const courierId = req.query.courierId || req.body.courierId
    const date = req.query.date || req.body.date
    if (!courierId) {
      return res.status(400).json({
        message: "courierId is required"
      })
    }

    const whereCondition: any = {
      courierId: Number(courierId)
    }

    if (date) {
      const selectedDate = new Date(date as string)

      if (isNaN(selectedDate.getTime())) {
        return res.status(400).json({ message: "Invalid date format" })
      }

      whereCondition.createdAt = {
        lte: selectedDate
      }
    }

    // const latestRecord = await prisma.zonePricing.findFirst({
    //   where: whereCondition,
    //   orderBy: {
    //     createdAt: "desc"
    //   }
    // })

    // if (!latestRecord) {
    //   return res.status(404).json({ message: "No rates found" })
    // }

    // const rates = await prisma.zonePricing.findMany({
    //   where: {
    //     courierId: Number(courierId),
    //     createdAt: latestRecord.createdAt
    //   }
    // })

    const zoneSet = new Set<string>()

    // rates.forEach(r => {
    //   zoneSet.add(r.fromZone)
    //   zoneSet.add(r.toZone)
    // })

    const zones = Array.from(zoneSet).sort()

    const map: any = {}

    // rates.forEach(r => {
    //   if (!map[r.fromZone]) map[r.fromZone] = {}
    //   map[r.fromZone][r.toZone] = Number(r.ratePerKg)
    // })

    // const matrix = zones.map(from => ({
    //   zone: from,
    //   values: zones.map(to => map[from]?.[to] ?? null)
    // }))

    // return res.json({
    //   courierId: Number(courierId),
    //   date: latestRecord.createdAt,
    //   zones,
    //   matrix
    // })

  // } catch (err) {
  //   console.error(err)
  //   return res.status(500).json({ message: "Something went wrong" })
  // }
}