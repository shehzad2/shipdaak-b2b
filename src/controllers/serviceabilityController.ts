import { Request, Response } from "express"
import prisma from "../config/prisma"

export const checkServiceability = async (req: Request, res: Response) => {
  try {
    const { fromPincode, toPincode } = req.body

    if (!fromPincode || !toPincode) {
      return res.status(400).json({ message: "Both pincodes required" })
    }

    // const from = await prisma.pincodeService.findMany({
    //   where: { pincodeId: Number(fromPincode) }
    // })

    // const to = await prisma.pincodeService.findMany({
    //   where: { pincodeId: Number(toPincode) } // ✅ FIXED
    // })

    // if (!from.length || !to.length) {
    //   return res.status(404).json({ message: "Pincode not serviceable" })
    // }

    // const fromMap = new Map(from.map(i => [i.courierId, i]))
    // const toMap = new Map(to.map(i => [i.courierId, i]))

    // const commonCourierIds = [...fromMap.keys()].filter(id =>
    //   toMap.has(id)
    // )

    // if (!commonCourierIds.length) {
    //   return res.status(404).json({ message: "No courier available" })
    // }

    // const results = await Promise.all(
    //   commonCourierIds.map(async (courierId) => {
    //     const fromData = fromMap.get(courierId)
    //     const toData = toMap.get(courierId)

    //     if (!fromData || !toData) return null // ✅ SAFETY FIX

    //     const courier = await prisma.courier.findUnique({
    //       where: { id: courierId },
    //       select: {
    //         id: true,
    //         displayName: true
    //       }
    //     })

      //   return {
      //     courierId,
      //     courierName: courier?.displayName,
      //     serviceType: toData.serviceType,
      //     cod: toData.cod,
      //     pickup: fromData.pickup
      //   }
      // })
    // )

    // res.json(results.filter(Boolean)) // ✅ remove nulls

  } catch (err) {
    console.error(err)
    res.status(500).json({ message: "Internal server error" })
  }
}