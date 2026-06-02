import { Request, Response } from "express"
import prisma from "../config/prisma"
import XLSX from "xlsx"

export const uploadPincodeZone = async (req: Request, res: Response) => {
  const filePath = req.file?.path
  const courierId = Number(req.body.courierId)

  if (!filePath || !courierId) {
    return res.status(400).json({ message: "file and courierId required" })
  }

  const workbook = XLSX.readFile(filePath)
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  const rows: any[] = XLSX.utils.sheet_to_json(sheet)

  const normalizeString = (val: any) =>
    val ? String(val).trim() : null

  const normalizeZone = (val: any) =>
    val ? String(val).trim().toUpperCase() : null

  const pincodes = rows
    .map(r => normalizeString(r.Pincode))
    .filter((p): p is string => !!p)

  const dbPincodes = await prisma.pincode.findMany({
    where: { pincode: { in: pincodes } },
    select: { id: true, pincode: true }
  })

  const pincodeMap = new Map(
    dbPincodes.map(p => [p.pincode, p.id])
  )

  const updates: any[] = []

  for (const row of rows) {
    const pincode = normalizeString(row.Pincode)
    const zone = normalizeZone(row.Zone)

    if (!pincode || !zone) continue

    const pincodeId = pincodeMap.get(pincode)
    if (!pincodeId) continue

    updates.push({
      pincodeId,
      courierId,
      zone
    })
  }

  // ✅ BATCH PROCESSING (IMPORTANT)
  const batchSize = 50

  for (let i = 0; i < updates.length; i += batchSize) {
    const batch = updates.slice(i, i + batchSize)

    await Promise.all(
      batch.map(u =>
        prisma.pincodeService.updateMany({
          where: {
            pincodeId: u.pincodeId,
            courierId: u.courierId
          },
          data: {
            zone: u.zone
          }
        })
      )
    )
  }

  return res.json({
    message: "Zone updated (courier based)",
    totalRows: rows.length,
    updated: updates.length
  })
}

// import { Request, Response } from "express"
// import prisma from "../config/prisma"
// import XLSX from "xlsx"

// export const uploadPincodeZone = async (req: Request, res: Response) => {
//   const filePath = req.file?.path
//   const courierId = Number(req.body.courierId)

//   if (!filePath || !courierId) {
//     return res.status(400).json({ message: "file and courierId required" })
//   }

//   const workbook = XLSX.readFile(filePath)
//   const sheet = workbook.Sheets[workbook.SheetNames[0]]
//   const rows: any[] = XLSX.utils.sheet_to_json(sheet)

//   const normalizeBool = (val: any) =>
//     String(val || "").toUpperCase() === "TRUE"

//   const normalizeString = (val: any) =>
//     val ? String(val).trim() : null

//   const normalizeZone = (val: any) =>
//     val ? String(val).trim().toUpperCase() : null

//   // Step 1: Unique pincodes
//   const pincodeMap = new Map()

//   for (const row of rows) {
//     const pincode = normalizeString(row.Pincode)
//     if (!pincode) continue

//     pincodeMap.set(pincode, {
//       pincode,
//       city: normalizeString(row.City),
//       state: normalizeString(row.State),
//       zone: normalizeZone(row.Zone)
//     })
//   }

//   const pincodeData = Array.from(pincodeMap.values())

//   // Step 2: Insert pincodes
//   await prisma.pincode.createMany({
//     data: pincodeData,
//     skipDuplicates: true
//   })

//   // Step 3: Fetch pincodes with IDs
//   const pincodes = await prisma.pincode.findMany({
//     where: {
//       pincode: { in: pincodeData.map(p => p.pincode) }
//     }
//   })

//   const pincodeIdMap = new Map(
//     pincodes.map(p => [p.pincode, p.id])
//   )

//   // Step 4: Prepare services (deduplicated)
//   const serviceData: any[] = []
//   const seen = new Set()

//   for (const row of rows) {
//     const pincode = normalizeString(row.Pincode)
//     if (!pincode) continue

//     const pincodeId = pincodeIdMap.get(pincode)
//     if (!pincodeId) continue

//     const serviceType = normalizeString(row.Type) || "STANDARD"

//     const key = `${pincodeId}-${courierId}-${serviceType}`
//     if (seen.has(key)) continue
//     seen.add(key)

//     const pickup = normalizeBool(row.Pickup_available)
//     const cod = normalizeBool(row.topay_cod_available)
//     const abd = normalizeBool(row.abd_available)

//     serviceData.push({
//       pincodeId,
//       courierId,
//       serviceType,
//       pickup,
//       cod,
//       abd
//     })
//   }

//   // Step 5: Insert services
//   await prisma.pincodeService.createMany({
//     data: serviceData,
//     skipDuplicates: true
//   })

//   return res.json({
//     message: "Upload successful",
//     totalRows: rows.length,
//     uniquePincodes: pincodeData.length,
//     servicesInserted: serviceData.length
//   })
// }