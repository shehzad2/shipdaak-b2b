import { Request, Response } from "express"
import prisma from "../config/prisma"
import XLSX from "xlsx"

export const downloadPincodeZone = async (req: Request, res: Response) => {
  try {
    const courierId = Number(req.query.courierId)

    if (!courierId) {
      return res.status(400).json({ message: "courierId required" })
    }

    const data = await prisma.pincodeService.findMany({
      where: { courierId }
    })

    if (!data.length) {
      return res.status(404).json({ message: "No data found" })
    }

    const worksheet = XLSX.utils.json_to_sheet(data)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "PincodeService")

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx"
    })

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=pincode_${courierId}.xlsx`
    )
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )

    res.send(buffer)
  } catch (error) {
    res.status(500).json({ message: "Internal server error" })
  }
}