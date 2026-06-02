import { Request, Response } from "express"
import prisma from "@/config/prisma"
import XLSX from "xlsx"
import { createJob } from "@/jobs/createJob"
import {ZoneType} from "@prisma/client"
export const createZone =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const {

        id,

        pincode,

        deliveryPartnerId,

        modeId,

        type,

        zone,

        pickup,

        cod,

        abd,

        effectiveFrom,

        effectiveTo
      } = req.body

      if (
        !pincode ||
        !deliveryPartnerId ||
        !modeId ||
        !type ||
        !zone ||
        !effectiveFrom
      ) {

        return res.status(400).json({

          message:
            "Required fields missing"
        })
      }

      const normalizedPincode =
        String(pincode)
          .trim()

      if (
        !/^\d{6}$/.test(
          normalizedPincode
        )
      ) {

        return res.status(400).json({

          message:
            "Invalid pincode"
        })
      }

      const normalizedZone =
        String(zone)
          .trim()
          .toUpperCase()

      if (
        !/^[A-Z0-9_-]{1,20}$/
          .test(normalizedZone)
      ) {

        return res.status(400).json({

          message:
            "Invalid zone"
        })
      }

      const validTypes = [

        "REGULAR",

        "ODA",

        "OPA"
      ]

      const normalizedType =
        String(type)
          .trim()
          .toUpperCase() as ZoneType

      if (
        !validTypes.includes(
          normalizedType
        )
      ) {

        return res.status(400).json({

          message:
            "Invalid type"
        })
      }

      const partner =
        await prisma.deliveryPartner.findUnique({

          where: {
            id:
              Number(
                deliveryPartnerId
              )
          }
        })

      if (!partner) {

        return res.status(404).json({

          message:
            "Delivery partner not found"
        })
      }

      const mode =
        await prisma.mode.findUnique({

          where: {
            id:
              Number(modeId)
          },

          include: {
            deliveryPartner: true
          }
        })

      if (!mode) {

        return res.status(404).json({

          message:
            "Mode not found"
        })
      }

      if (
        mode.deliveryPartnerId !==
        Number(deliveryPartnerId)
      ) {

        return res.status(400).json({

          message:
            "Mode does not belong to selected delivery partner"
        })
      }

      const pickupValue =
        Boolean(pickup)

      const codValue =
        Boolean(cod)

      const abdValue =
        Boolean(abd)

      const parsedEffectiveFrom =
        new Date(
          effectiveFrom
        )

      if (
        isNaN(
          parsedEffectiveFrom.getTime()
        )
      ) {

        return res.status(400).json({

          message:
            "Invalid effective from date"
        })
      }

      const today =
        new Date()

      today.setHours(
        0,
        0,
        0,
        0
      )

      const effectiveFromDate =
        new Date(
          parsedEffectiveFrom
        )

      effectiveFromDate.setHours(
        0,
        0,
        0,
        0
      )

      const isFutureDate =
        effectiveFromDate >
        today

      let parsedEffectiveTo:
        Date

      if (effectiveTo) {

        const selectedEffectiveTo =
          new Date(
            effectiveTo
          )

        if (
          isNaN(
            selectedEffectiveTo.getTime()
          )
        ) {

          return res.status(400).json({

            message:
              "Invalid effective to date"
          })
        }

        if (
          selectedEffectiveTo <=
          parsedEffectiveFrom
        ) {

          return res.status(400).json({

            message:
              "Effective to date must be greater than effective from date"
          })
        }

        parsedEffectiveTo =
          new Date(
            selectedEffectiveTo.getTime() -
            86400000
          )
      }

      else {

        if (isFutureDate) {

          parsedEffectiveTo =
            new Date(
              parsedEffectiveFrom.getTime() -
              86400000
            )
        }

        else {

          parsedEffectiveTo =
            new Date(
              "2060-12-31"
            )
        }
      }

      const existingActive =
        await prisma.zone.findFirst({

          where: {

            pincode:
              normalizedPincode,

            deliveryPartnerId:
              Number(
                deliveryPartnerId
              ),

            modeId:
              Number(modeId),

            effectiveTo: {
              gte: today
            },

            ...(id
              ? {
                  id: {
                    not:
                      Number(id)
                  }
                }
              : {})
          },

          orderBy: {
            id: "desc"
          }
        })

      const isSame =
        existingActive &&
        (
          existingActive.zone ===
          normalizedZone &&

          existingActive.type ===
          normalizedType &&

          existingActive.pickup ===
          pickupValue &&

          existingActive.cod ===
          codValue &&

          existingActive.abd ===
          abdValue
        )

      if (isSame) {

        return res.status(400).json({

          message:
            "Same zone configuration already exists"
        })
      }

      const duplicateRange =
        await prisma.zone.findFirst({

          where: {

            pincode:
              normalizedPincode,

            deliveryPartnerId:
              Number(
                deliveryPartnerId
              ),

            modeId:
              Number(modeId),

            effectiveFrom:
              parsedEffectiveFrom,

            ...(id
              ? {
                  id: {
                    not:
                      Number(id)
                  }
                }
              : {})
          }
        })

      if (duplicateRange) {

        return res.status(400).json({

          message:
            "Zone already exists for same effective date"
        })
      }

      const previousEffectiveTo =
        new Date(
          parsedEffectiveFrom.getTime() -
          86400000
        )

      if (
  existingActive &&
  existingActive.effectiveTo &&
  parsedEffectiveFrom <=
  new Date(existingActive.effectiveTo)
) {

  await prisma.zone.update({

    where: {
      id:
        existingActive.id
    },

    data: {

      effectiveTo:
        previousEffectiveTo
    }
  })
}

      const pincodeData =
        await prisma.pincodeList.findFirst({

          where: {
            pincode:
              normalizedPincode
          },

          select: {

            city: true,

            state: true
          }
        })

      if (!pincodeData) {

        return res.status(404).json({

          message:
            "Pincode master data not found"
        })
      }

      const data =
        await prisma.zone.create({

          data: {

            pincode:
              normalizedPincode,

            city:
              pincodeData.city,

            state:
              pincodeData.state,

            deliveryPartnerId:
              Number(
                deliveryPartnerId
              ),

            modeId:
              Number(modeId),

            zone:
              normalizedZone,

            type:
              normalizedType,

            pickup:
              pickupValue,

            cod:
              codValue,

            abd:
              abdValue,

            effectiveFrom:
              parsedEffectiveFrom,

            effectiveTo:
              parsedEffectiveTo
          },

          include: {

            deliveryPartner: true,

            mode: true
          }
        })

      return res.json({

        message:
          id
            ? "Zone updated successfully"
            : "Zone created successfully",

        data
      })

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        message:
          "Internal server error"
      })
    }
  }
export const getZones = async (
  req: Request,
  res: Response
) => {

  try {

    const {
      page = "1",
      limit = "100",
      partnerId,
      modeId,
      type,
      search
    } = req.query

    const pageNum =
      Math.max(
        1,
        Number(page) || 1
      )

    const limitNum =
      Math.min(
        100,
        Number(limit) || 10
      )

    const skip =
      (pageNum - 1) *
      limitNum

    const where: any = {}

    if (partnerId) {

      where.deliveryPartnerId =
        Number(partnerId)
    }

    if (modeId) {

      where.modeId =
        Number(modeId)
    }

    if (type) {

      where.type =
        String(type)
    }

    if (search) {

      where.OR = [

        {
          pincode: {
            contains:
              String(search),
            mode:
              "insensitive"
          }
        },

        {
          city: {
            contains:
              String(search),
            mode:
              "insensitive"
          }
        },

        {
          state: {
            contains:
              String(search),
            mode:
              "insensitive"
          }
        },

        {
          zone: {
            contains:
              String(search),
            mode:
              "insensitive"
          }
        }
      ]
    }

    const [zones, total] =
      await Promise.all([

        prisma.zone.findMany({

          where,

          skip,

          take:
            limitNum,

          orderBy: {
            id: "desc"
          },

          include: {

            deliveryPartner: {

              select: {

                id: true,

                name: true,

                displayName: true,

                code: true
              }
            },

            mode: {

              select: {

                id: true,

                name: true,

                code: true
              }
            }
          }
        }),

        prisma.zone.count({
          where
        })
      ])

    return res.json({

      data:
        zones,

      total,

      page:
        pageNum,

      limit:
        limitNum,

      totalPages:
        Math.ceil(
          total / limitNum
        )
    })

  } catch (error) {

    console.error(error)

    return res.status(500).json({

      message:
        "Internal server error"
    })
  }
}
export const updateZone = async (req: Request, res: Response) => {
  const id = Number(req.params.id)

  const existing = await prisma.zone.findUnique({ where: { id } })

  if (!existing) return res.status(404).json({ message: "Not found" })

  await prisma.zone.update({
    where: { id },
    data: {
      effectiveTo: new Date()
    }
  })

  const newZone = await prisma.zone.create({
    data: {
      ...req.body,
      deliveryPartnerId: existing.deliveryPartnerId,
      modeId: existing.modeId,
      effectiveFrom: new Date()
    }
  })

  res.json(newZone)
}
export const deleteZone = async (req: Request, res: Response) => {
  const id = Number(req.params.id)

  await prisma.zone.update({
    where: { id },
    data: { effectiveTo: new Date() }
  })

  res.json({ message: "Deleted (soft)" })
}

export const importZones =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      if (!req.file) {

        return res.status(400).json({

          message:
            "File is required"
        })
      }

      const deliveryPartnerId =
        Number(
          req.body.deliveryPartnerId
        )

      const modeId =
        Number(
          req.body.modeId
        )

      const isIncremental =
        req.body.isIncremental ===
        "true"

      const effectiveFrom =
        req.body.effectiveFrom
          ? new Date(
              req.body.effectiveFrom
            )
          : null

      const effectiveTo =
        req.body.effectiveTo
          ? new Date(
              req.body.effectiveTo
            )
          : null

      if (
        !deliveryPartnerId ||
        !modeId
      ) {

        return res.status(400).json({

          message:
            "deliveryPartnerId and modeId required"
        })
      }

      if (
        effectiveFrom &&
        isNaN(
          effectiveFrom.getTime()
        )
      ) {

        return res.status(400).json({

          message:
            "Invalid effectiveFrom date"
        })
      }

      if (
        effectiveTo &&
        isNaN(
          effectiveTo.getTime()
        )
      ) {

        return res.status(400).json({

          message:
            "Invalid effectiveTo date"
        })
      }

      const job =
        await createJob(

          "ZONE_IMPORT",

          {

            filePath:
              req.file.path,

            originalFileName:
              req.file.originalname,

            deliveryPartnerId,

            modeId,

            isIncremental,

            effectiveFrom:
              req.body.effectiveFrom || null,

            effectiveTo:
              req.body.effectiveTo || null
          }
        )

      return res.json({

        message:
          "Zone upload queued successfully",

        jobId:
          job.id
      })

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        message:
          "Queue creation failed"
      })
    }
  }

export const sampleZoneFile =
  async (
    req: Request,
    res: Response
  ) => {

    const sample = [

      {
        pincode:
          "400001",

        zone:
          "WEST",

        type:
          "REGULAR",

        pickup_available:
          "TRUE",

        topay_cod_available:
          "FALSE",

        abd_available:
          "TRUE"
      }
    ]

    const ws =
      XLSX.utils.json_to_sheet(
        sample
      )

    const wb =
      XLSX.utils.book_new()

    XLSX.utils.book_append_sheet(

      wb,

      ws,

      "Sample"
    )

    const buffer =
      XLSX.write(

        wb,

        {
          type: "buffer",
          bookType: "xlsx"
        }
      )

    res.setHeader(

      "Content-Disposition",

      "attachment; filename=sample-zone-file.xlsx"
    )

    res.setHeader(

      "Content-Type",

      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )

    res.send(buffer)
  }

export const validateZones = async (
  req: Request,
  res: Response
) => {

  try {

    if (!req.file) {
      return res.status(400).json({
        valid: false,
        message: "File is required"
      })
    }

    const fileName =
      req.file.originalname
        .toLowerCase()

    if (
      !fileName.endsWith(".xlsx")
    ) {
      return res.status(400).json({
        valid: false,
        message:
          "Only .xlsx files are allowed"
      })
    }

    if (
      req.file.size >
      1024 * 1024
    ) {
      return res.status(400).json({
        valid: false,
        message:
          "File size exceeds 1 MB"
      })
    }

    const workbook =
      XLSX.readFile(req.file.path)

    const sheet =
      workbook.Sheets[
        workbook.SheetNames[0]
      ]

    if (!sheet) {
      return res.status(400).json({
        valid: false,
        message:
          "Sheet not found"
      })
    }

    const rows =
      XLSX.utils.sheet_to_json<any>(
        sheet,
        {
          defval: ""
        }
      )

    if (!rows.length) {
      return res.status(400).json({
        valid: false,
        message:
          "Excel file is empty"
      })
    }

    const normalizedRows =
      rows.map((row: any) => {

        const normalized: any = {}

        Object.keys(row).forEach((key) => {

          const k =
            key
              .trim()
              .toLowerCase()

          if (
            k ===
            "pickup_available"
          ) {
            normalized.pickup =
              row[key]
          }

          else if (
            k ===
            "topay_cod_available"
          ) {
            normalized.cod =
              row[key]
          }

          else if (
            k ===
            "abd_available"
          ) {
            normalized.abd =
              row[key]
          }

          else {
            normalized[k] =
              row[key]
          }
        })

        return normalized
      })

    const requiredColumns = [
      "pincode",
      "zone",
      "type",
      "pickup",
      "cod",
      "abd"
    ]

    const excelHeaders =
      Object.keys(
        normalizedRows[0]
      )

    const missingColumns =
      requiredColumns.filter(
        (c) =>
          !excelHeaders.includes(c)
      )

    if (
      missingColumns.length > 0
    ) {
      return res.status(400).json({
        valid: false,
        message:
          `Missing columns: ${missingColumns.join(", ")}`
      })
    }

    const preview: any[] = []

    const duplicateCheck =
      new Map<string, number>()

    let hasErrors = false

    for (
      let i = 0;
      i < normalizedRows.length;
      i++
    ) {

      const row =
        normalizedRows[i]

      const rowNumber =
        i + 2

      const remarks: string[] = []

      const pincode =
        String(
          row.pincode || ""
        ).trim()

      const zone =
        String(
          row.zone || ""
        ).trim()

      const type =
        String(
          row.type || ""
        )
          .trim()
          .toUpperCase()

      const pickupRaw =
        String(
          row.pickup ?? ""
        )
          .trim()
          .toLowerCase()

      const codRaw =
        String(
          row.cod ?? ""
        )
          .trim()
          .toLowerCase()

      const abdRaw =
        String(
          row.abd ?? ""
        )
          .trim()
          .toLowerCase()

      const pickup =
        pickupRaw === "true"

      const cod =
        codRaw === "true"

      const abd =
        abdRaw === "true"

      if (!pincode) {

        remarks.push(
          "Pincode is required"
        )
      }

      else if (
        !/^\d{6}$/.test(
          pincode
        )
      ) {

        remarks.push(
          `Invalid pincode "${pincode}"`
        )
      }

      if (!zone) {

        remarks.push(
          "Zone is required"
        )
      }

      const duplicateKey =
        `${pincode}_${zone}`

      const currentCount =
        duplicateCheck.get(
          duplicateKey
        ) || 0

      duplicateCheck.set(
        duplicateKey,
        currentCount + 1
      )

      if (
        currentCount > 0
      ) {

        remarks.push(
          `Duplicate combination found for pincode "${pincode}" and zone "${zone}". Duplicate row count: ${currentCount + 1}`
        )
      }

      if (!type) {

        remarks.push(
          "Type is required"
        )
      }

      else if (
        ![
          "REGULAR",
          "ODA",
          "OPA"
        ].includes(type)
      ) {

        remarks.push(
          `Invalid type "${type}"`
        )
      }

      if (
        pickupRaw &&
        ![
          "true",
          "false"
        ].includes(
          pickupRaw
        )
      ) {

        remarks.push(
          `Invalid Pickup value "${pickupRaw}". Allowed values: TRUE, FALSE or empty`
        )
      }

      if (
        codRaw &&
        ![
          "true",
          "false"
        ].includes(
          codRaw
        )
      ) {

        remarks.push(
          `Invalid COD value "${codRaw}". Allowed values: TRUE, FALSE or empty`
        )
      }

      if (
        abdRaw &&
        ![
          "true",
          "false"
        ].includes(
          abdRaw
        )
      ) {

        remarks.push(
          `Invalid ABD value "${abdRaw}". Allowed values: TRUE, FALSE or empty`
        )
      }

      if (
        remarks.length > 0
      ) {

        hasErrors = true

        preview.push({

          rowNumber,

          pincode,

          zone,

          type,

          pickup,

          cod,

          abd,

          remarks:
            remarks.join(", ")
        })
      }
    }

    return res.json({

      valid:
        !hasErrors,

      totalRows:
        normalizedRows.length,

      failedRows:
        preview.length,

      preview
    })

  } catch (error) {

    console.log(error)

    return res.status(500).json({

      valid: false,

      message:
        "Validation failed"
    })
  }
}