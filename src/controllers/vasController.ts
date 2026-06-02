import { Request, Response } from "express"
import prisma from "../config/prisma"

// ✅ GET VAS
export const getVas = async (req: Request, res: Response) => {
  try {
    const courierId = Number(req.query.courierId)

    if (!courierId) {
      return res.status(400).json({ message: "courierId required" })
    }

    const data = await prisma.vasPricing.findMany({
      where: {
        courierId,
        isActive: true
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    res.json(data)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: "Failed to fetch VAS" })
  }
}

// ✅ CREATE VAS (REMOVED fromDate/toDate)
export const createVas = async (req: Request, res: Response) => {
  try {
    const {
      courierId,
      name,
      type,
      value,
      min,
      max,
      fromRange,
      toRange,
      fromDistance,
      toDistance
    } = req.body

    if (!courierId || !name || !type) {
      return res.status(400).json({ message: "Missing required fields" })
    }

    const vas = await prisma.vasPricing.create({
      data: {
        courierId,
        name,
        type,
        value,
        min,
        max,
        fromRange,
        toRange,
        fromDistance,
        toDistance
      }
    })

    res.json(vas)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: "Create failed" })
  }
}

// ✅ FILTER VAS (USING createdAt)
export const filterVas = async (req: Request, res: Response) => {
  try {
    const { courierId, weight, distance, date } = req.body

    if (!courierId) {
      return res.status(400).json({ message: "courierId required" })
    }

    const selectedDate = date ? new Date(date) : new Date()

    const data = await prisma.vasPricing.findMany({
      where: {
        courierId,
        isActive: true,
        AND: [
          // ✅ WEIGHT FILTER
          {
            OR: [
              {
                fromRange: { lte: weight ?? 0 },
                toRange: { gte: weight ?? 999999 }
              },
              {
                fromRange: null,
                toRange: null
              }
            ]
          },

          // ✅ DISTANCE FILTER
          {
            OR: [
              {
                fromDistance: { lte: distance ?? 0 },
                toDistance: { gte: distance ?? 999999 }
              },
              {
                fromDistance: null,
                toDistance: null
              }
            ]
          },

          // ✅ DATE FILTER (using createdAt)
          {
            createdAt: {
              lte: selectedDate
            }
          }
        ]
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    res.json(data)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: "Filter failed" })
  }
}