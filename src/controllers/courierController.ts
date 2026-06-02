import { Request, Response } from "express"
import prisma from "../config/prisma"

export const getCouriers = async (req: Request, res: Response) => {
  try {
    // const couriers = await prisma.courier.findMany({
    //   orderBy: {
    //     id: "asc"
    //   }
    // })

    // return res.json(couriers)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: "Something went wrong" })
  }
}