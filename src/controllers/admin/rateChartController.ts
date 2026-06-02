import fs from "fs"

import XLSX from "xlsx"
import dayjs from "dayjs"
import { Request, Response } from "express"

import prisma from "@/config/prisma"
import path from "path"

export const createRateChart =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const {
        name,
        type,
        modeId,
        effectiveFrom,
        effectiveTo
      } = req.body

      if (
        !name ||
        !type ||
        !modeId ||
        !effectiveFrom ||
        !effectiveTo
      ) {

        return res.status(400).json({
          message:
            "Name, type, mode and effective dates required"
        })
      }

      const mode =
        await prisma.mode.findUnique({

          where: {
            id:
              Number(modeId)
          }
        })

      if (!mode) {

        return res.status(404).json({
          message:
            "Mode not found"
        })
      }

      const files =
        req.files as {

          rateFile?: Express.Multer.File[]

          vasFile?: Express.Multer.File[]
        }

      const rateFile =
        files?.rateFile?.[0]

      const vasFile =
        files?.vasFile?.[0]

      if (
        !rateFile &&
        !vasFile
      ) {

        return res.status(400).json({
          message:
            "Upload rate or vas excel"
        })
      }

      const parseNullableNumber =
        (value: any) => {

          if (
            value === "-" ||
            value === "" ||
            value === null ||
            value === undefined
          ) {

            return null
          }

          const parsed =
            Number(value)

          return isNaN(parsed)
            ? null
            : parsed
        }

      const result =
        await prisma.$transaction(

          async (tx) => {

            const response: any =
              {}

            // RATE

            if (rateFile) {

              const rateChart =
                await tx.rateChart.create({

                  data: {

                    name:
                      `${String(name).trim()} RATE`,

                    type,

                    category:
                      "RATE",

                    modeId:
                      Number(modeId),

                    effectiveFrom:
                      new Date(
                        effectiveFrom
                      ),

                    effectiveTo:
                      new Date(
                        effectiveTo
                      )
                  }
                })

              const rateFolder =
                path.join(
                  process.cwd(),
                  "uploads",
                  "rate"
                )

              if (
                !fs.existsSync(
                  rateFolder
                )
              ) {

                fs.mkdirSync(
                  rateFolder,
                  {
                    recursive:
                      true
                  }
                )
              }

              const rateFilePath =
                path.join(
                  rateFolder,
                  `${Date.now()}-${rateFile.originalname}`
                )

              fs.renameSync(
                rateFile.path,
                rateFilePath
              )

              const workbook =
                XLSX.readFile(
                  rateFilePath
                )

              const sheet =
                workbook.Sheets[
                  workbook.SheetNames[0]
                ]

              const raw =
                XLSX.utils.sheet_to_json<any>(
                  sheet,
                  {
                    header: 1,
                    defval: ""
                  }
                )

              let headerIndex = -1

              for (
                let i = 0;
                i < raw.length;
                i++
              ) {

                const row =
                  raw[i]

                if (
                  row &&
                  String(
                    row[0]
                  )
                    .trim()
                    .toLowerCase() ===
                  "zone"
                ) {

                  headerIndex = i

                  break
                }
              }

              if (
                headerIndex === -1
              ) {

                throw new Error(
                  "Zone header row not found"
                )
              }

              const headerRow =
                raw[headerIndex]

              const toZones =
                headerRow.slice(1)

              const items: any[] =
                []

              for (
                let i = headerIndex + 1;
                i < raw.length;
                i++
              ) {

                const row =
                  raw[i]

                const fromZone =
                  String(
                    row[0] || ""
                  ).trim()

                if (!fromZone) {

                  continue
                }

                for (
                  let j = 1;
                  j < row.length;
                  j++
                ) {

                  const toZone =
                    String(
                      toZones[j - 1] || ""
                    ).trim()

                  const rate =
                    row[j]

                  if (
                    !toZone ||
                    rate === ""
                  ) {

                    continue
                  }

                  const parsedRate =
                    Number(rate)

                  if (
                    isNaN(parsedRate)
                  ) {

                    continue
                  }

                  items.push({

                    rateChartId:
                      rateChart.id,

                    modeId:
                      Number(modeId),

                    fromZone,

                    toZone,

                    effectiveFrom:
                      new Date(
                        effectiveFrom
                      ),

                    effectiveTo:
                      new Date(
                        effectiveTo
                      ),

                    rate:
                      parsedRate
                  })
                }
              }

              await tx.rateChartItem.createMany({

                data:
                  items
              })

              response.rateChart =
                rateChart
            }

            // VAS

            if (vasFile) {

              const vasChart =
                await tx.rateChart.create({

                  data: {

                    name:
                      `${String(name).trim()} VAS`,

                    type,

                    category:
                      "VAS",

                    modeId:
                      Number(modeId),

                    effectiveFrom:
                      new Date(
                        effectiveFrom
                      ),

                    effectiveTo:
                      new Date(
                        effectiveTo
                      )
                  }
                })

              const vasFolder =
                path.join(
                  process.cwd(),
                  "uploads",
                  "vas"
                )

              if (
                !fs.existsSync(
                  vasFolder
                )
              ) {

                fs.mkdirSync(
                  vasFolder,
                  {
                    recursive:
                      true
                  }
                )
              }

              const vasFilePath =
                path.join(
                  vasFolder,
                  `${Date.now()}-${vasFile.originalname}`
                )

              fs.renameSync(
                vasFile.path,
                vasFilePath
              )

              const workbook =
                XLSX.readFile(
                  vasFilePath
                )

              const sheet =
                workbook.Sheets[
                  workbook.SheetNames[0]
                ]

              const rows =
                XLSX.utils.sheet_to_json<any>(
                  sheet,
                  {
                    defval: ""
                  }
                )

              for (
                const row of rows
              ) {

                if (
                  !row.Service
                ) {

                  continue
                }

                const service =
                  String(
                    row.Service
                  ).trim()

                const code =
                  service
                    .toUpperCase()
                    .replace(/\s+/g, "_")

                let vas =
                  await tx.vasMaster.findFirst({

                    where: {

                      modeId:
                        Number(modeId),

                      code
                    }
                  })

                if (!vas) {

                  vas =
                    await tx.vasMaster.create({

                      data: {

                        modeId:
                          Number(modeId),

                        type,

                        category:
                          "VAS",

                        name:
                          service,

                        code,

                        effectiveFrom:
                          new Date(
                            effectiveFrom
                          ),

                        effectiveTo:
                          new Date(
                            effectiveTo
                          ),

                        isActive:
                          true
                      }
                    })
                }

                const fromRange =
                  parseNullableNumber(
                    row.From
                  )

                const toRange =
                  parseNullableNumber(
                    row.To
                  )

                await tx.vasRate.create({

                  data: {

                    rateChartId:
                      vasChart.id,

                    vasMasterId:
                      vas.id,

                    modeId:
                      Number(modeId),

                    effectiveFrom:
                      new Date(
                        effectiveFrom
                      ),

                    effectiveTo:
                      new Date(
                        effectiveTo
                      ),

                    value:
                      parseNullableNumber(
                        row.Value
                      ),

                    minCharges:
                      parseNullableNumber(
                        row.Min
                      ),

                    maxCharges:
                      parseNullableNumber(
                        row.Max
                      ),

                    fromRange,

                    toRange
                  }
                })
              }

              response.vasChart =
                vasChart
            }

            return response
          }
        )

      return res.json({

        message:
          "Rate & VAS uploaded successfully",

        data:
          result
      })

    } catch (error: any) {

      console.log(error)

      return res.status(500).json({

        message:
          error.message ||
          "Internal server error"
      })
    }
  }
export const getRateCharts =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const page =
        Number(req.query.page) || 1

      const limit =
        Number(req.query.limit) || 100

      const skip =
        (page - 1) * limit

      const search =
        String(req.query.search || "")

      const type =
        String(req.query.type || "")

      const category =
        String(req.query.category || "")

      const modeId =
        Number(req.query.modeId) || 0

      const effectiveFrom =
        String(
          req.query.effectiveFrom || ""
        )

      const effectiveTo =
        String(
          req.query.effectiveTo || ""
        )

      const where: any = {}

      if (search) {

        where.OR = [

          {
            name: {
              contains: search,
              mode: "insensitive"
            }
          },

          {
            category: {
              contains: search,
              mode: "insensitive"
            }
          },

          {
            type: {
              contains: search,
              mode: "insensitive"
            }
          },

          {
            mode: {
              name: {
                contains: search,
                mode: "insensitive"
              }
            }
          },

          {
            mode: {
              deliveryPartner: {
                displayName: {
                  contains: search,
                  mode: "insensitive"
                }
              }
            }
          }
        ]
      }

      if (type) {

        where.type = type
      }

      if (category) {

        where.category = category
      }

      if (modeId) {

        where.modeId = modeId
      }

      if (
        effectiveFrom &&
        effectiveTo
      ) {

        where.AND = [

          {
            effectiveFrom: {
              gte: new Date(
                effectiveFrom
              )
            }
          },

          {
            effectiveTo: {
              lte: new Date(
                effectiveTo
              )
            }
          }
        ]
      }

      const [
        total,
        data
      ] = await Promise.all([

        prisma.rateChart.count({
          where
        }),

        prisma.rateChart.findMany({

          where,

          skip,

          take: limit,

          include: {

            mode: {

              include: {

                deliveryPartner: true
              }
            },

            _count: {

              select: {

                items: true,

                vasRates: true
              }
            }
          },

          orderBy: {

            id: "desc"
          }
        })
      ])

      const formatted =
        data.map((item) => ({

          ...item,

          totalRecords:
            item.category === "RATE"
              ? item._count.items
              : item._count.vasRates,

          effectiveFrom:
            item.effectiveFrom,

          effectiveTo:
            item.effectiveTo
        }))

      return res.json({

        success: true,

        total,

        page,

        limit,

        data: formatted
      })

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        success: false,

        message:
          "Internal server error"
      })
    }
  }
export const getRateChartById =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const id =
        Number(
          req.params.id
        )

      const data =
        await prisma.rateChart.findUnique({

          where: {
            id
          },

          include: {

            mode: true,

            items: true,

            vasRates: {

              include: {

                vasMaster: true
              }
            }
          }
        })

      if (!data) {

        return res.status(404).json({

          message:
            "Rate chart not found"
        })
      }

      return res.json(data)

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        message:
          "Internal server error"
      })
    }
  }

export const updateRateChart =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const id =
        Number(
          req.params.id
        )

      const {
        name,
        type,
        category,
        modeId
      } = req.body

      const chart =
        await prisma.rateChart.findUnique({

          where: {
            id
          }
        })

      if (!chart) {

        return res.status(404).json({

          message:
            "Rate chart not found"
        })
      }

      const updated =
        await prisma.rateChart.update({

          where: {
            id
          },

          data: {

            name,

            type,

            category,

            modeId:
              Number(modeId)
          }
        })

      return res.json({

        message:
          "Rate chart updated successfully",

        data:
          updated
      })

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        message:
          "Internal server error"
      })
    }
  }

export const deleteRateChart =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const id =
        Number(
          req.params.id
        )

      const chart =
        await prisma.rateChart.findUnique({

          where: {
            id
          }
        })

      if (!chart) {

        return res.status(404).json({

          message:
            "Rate chart not found"
        })
      }

      await prisma.rateChart.delete({

        where: {
          id
        }
      })

      return res.json({

        message:
          "Rate chart deleted successfully"
      })

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        message:
          "Internal server error"
      })
    }
  }



export const validateRateChart =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const files =
        req.files as {
          rateFile?: Express.Multer.File[]
          vasFile?: Express.Multer.File[]
        }

      const rateFile =
        files?.rateFile?.[0]

      const vasFile =
        files?.vasFile?.[0]

      const modeId =
        Number(req.body.modeId)

      const name =
        String(
          req.body.name || ""
        ).trim()

      const type =
        String(
          req.body.type || ""
        ).trim()

      const effectiveFrom =
        req.body.effectiveFrom

      const effectiveTo =
        req.body.effectiveTo

      const errors: any[] = []

      const preview: any = {

        rate: [],

        vas: []
      }

      if (!name) {

        errors.push({
          type: "NAME",
          row: "-",
          message:
            "Rate chart name is required"
        })
      }

      if (!type) {

        errors.push({
          type: "TYPE",
          row: "-",
          message:
            "Type is required"
        })
      }

      if (!modeId) {

        errors.push({
          type: "MODE",
          row: "-",
          message:
            "Mode is required"
        })
      }

      if (!effectiveFrom) {

        errors.push({
          type: "DATE",
          row: "-",
          message:
            "Effective from date is required"
        })
      }

      if (!effectiveTo) {

        errors.push({
          type: "DATE",
          row: "-",
          message:
            "Effective to date is required"
        })
      }

      if (
        effectiveFrom &&
        effectiveTo &&
        new Date(
          effectiveFrom
        ) >
          new Date(
            effectiveTo
          )
      ) {

        errors.push({
          type: "DATE",
          row: "-",
          message:
            "Effective from date cannot be greater than effective to date"
        })
      }

      if (
        !rateFile &&
        !vasFile
      ) {

        errors.push({
          type: "FILE",
          row: "-",
          message:
            "Upload rate or vas excel"
        })
      }

      if (errors.length) {

        return res.status(400).json({

          valid: false,

          errors
        })
      }

      const mode =
        await prisma.mode.findUnique({

          where: {

            id: modeId
          },

          include: {

            deliveryPartner: true
          }
        })

      if (
        !mode ||
        !mode.deliveryPartner
      ) {

        return res.status(400).json({

          valid: false,

          errors: [
            {
              type: "MODE",
              row: "-",
              message:
                "Delivery partner not found"
            }
          ]
        })
      }

      const deliveryPartnerName =
        mode.deliveryPartner.name
          .trim()
          .toUpperCase()

      const deliveryPartnerDisplayName =
        mode.deliveryPartner.displayName
          .trim()
          .toUpperCase()

      const uploadName =
        name.toUpperCase()

      if (
        uploadName !== deliveryPartnerName &&
        uploadName !== deliveryPartnerDisplayName
      ) {

        return res.status(400).json({

          valid: false,

          errors: [
            {
              type: "NAME",
              row: "-",
              message:
                `Rate chart name must match delivery partner name '${mode.deliveryPartner.displayName}'`
            }
          ]
        })
      }

      const existingChart =
        await prisma.rateChart.findFirst({

          where: {

            name: {
              equals: name,
              mode: "insensitive"
            },

            modeId,

            type
          }
        })

      if (existingChart) {

        return res.status(400).json({

          valid: false,

          errors: [
            {
              type: "DUPLICATE",
              row: "-",
              message:
                "Rate chart already exists"
            }
          ]
        })
      }

      const dbZones =
        await prisma.zone.findMany({

          where: {

            modeId
          },

          select: {

            zone: true
          }
        })

      const availableZones =
        [
          ...new Set(

            dbZones.map(
              (z) =>
                z.zone
                  ?.trim()
                  ?.toUpperCase()
            )
          )
        ]

      // RATE VALIDATION

      if (rateFile) {

        const workbook =
          XLSX.readFile(
            rateFile.path
          )

        const sheet =
          workbook.Sheets[
            workbook.SheetNames[0]
          ]

        const raw =
          XLSX.utils.sheet_to_json<any>(
            sheet,
            {
              header: 1,
              defval: ""
            }
          )

        let headerIndex = -1

        for (
          let i = 0;
          i < raw.length;
          i++
        ) {

          const row =
            raw[i]

          if (
            row &&
            String(
              row[0]
            )
              .trim()
              .toLowerCase() ===
            "zone"
          ) {

            headerIndex = i

            break
          }
        }

        if (
          headerIndex === -1
        ) {

          errors.push({

            type:
              "RATE",

            row:
              "-",

            message:
              "Zone header not found"
          })
        }

        else {

          const headerRow =
            raw[headerIndex]

          const toZones =
            headerRow
              .slice(1)
              .map(
                (z: any) =>
                  String(z)
                    .trim()
              )

          const duplicateZones =
            toZones.filter(
              (
                zone,
                index
              ) =>
                toZones.indexOf(
                  zone
                ) !== index
            )

          if (
            duplicateZones.length
          ) {

            errors.push({

              type:
                "RATE",

              row:
                headerIndex + 1,

              message:
                `Duplicate destination zones found`
            })
          }

          toZones.forEach(
            (
              zone: string
            ) => {

              if (
                !availableZones.includes(
                  zone.toUpperCase()
                )
              ) {

                errors.push({

                  type:
                    "RATE",

                  row:
                    headerIndex + 1,

                  message:
                    `Zone '${zone}' not found in database`
                })
              }
            }
          )

          for (
            let i = headerIndex + 1;
            i < raw.length;
            i++
          ) {

            const row =
              raw[i]

            if (!row) {

              continue
            }

            const fromZone =
              String(
                row[0] || ""
              ).trim()

            if (!fromZone) {

              continue
            }

            if (
              !availableZones.includes(
                fromZone.toUpperCase()
              )
            ) {

              errors.push({

                type:
                  "RATE",

                row:
                  i + 1,

                message:
                  `Zone '${fromZone}' not found in database`
              })
            }

            for (
              let j = 1;
              j <= toZones.length;
              j++
            ) {

              const toZone =
                String(
                  toZones[j - 1] || ""
                ).trim()

              const rate =
                row[j]

              if (
                !toZone
              ) {

                continue
              }

              if (
                rate === ""
              ) {

                errors.push({

                  type:
                    "RATE",

                  row:
                    i + 1,

                  message:
                    `Rate missing for ${fromZone} -> ${toZone}`
                })

                continue
              }

              if (
                isNaN(
                  Number(rate)
                )
              ) {

                errors.push({

                  type:
                    "RATE",

                  row:
                    i + 1,

                  message:
                    `Invalid rate for ${fromZone} -> ${toZone}`
                })

                continue
              }

              if (
                Number(rate) < 0
              ) {

                errors.push({

                  type:
                    "RATE",

                  row:
                    i + 1,

                  message:
                    `Negative rate not allowed for ${fromZone} -> ${toZone}`
                })
              }

              preview.rate.push({

                fromZone,

                toZone,

                rate:
                  Number(rate)
              })
            }
          }
        }

        fs.unlinkSync(
          rateFile.path
        )
      }

      // VAS VALIDATION

     // VAS VALIDATION

if (vasFile) {

  const workbook =
    XLSX.readFile(
      vasFile.path
    )

  const sheet =
    workbook.Sheets[
      workbook.SheetNames[0]
    ]

  const rows =
    XLSX.utils.sheet_to_json<any>(
      sheet,
      {
        defval: ""
      }
    )

  const filteredRows =
    rows.filter((row: any) => {

      return Object.values(row).some(
        (value: any) =>
          String(value).trim() !== ""
      )
    })

  const services =
    filteredRows
      .map(
        (r) =>
          String(
            r.Service || ""
          ).trim()
      )
      .filter(Boolean)

  const duplicateServices =
    services.filter(
      (
        item,
        index
      ) =>
        services.indexOf(
          item
        ) !== index
    )

  if (
    duplicateServices.length
  ) {

    errors.push({

      type: "VAS",

      row: "-",

      message:
        "Duplicate services found in VAS"
    })
  }

  for (
    let i = 0;
    i < filteredRows.length;
    i++
  ) {

    const row =
      filteredRows[i]

    const isEmptyRow =
      Object.values(row).every(
        (value: any) =>
          String(value).trim() === ""
      )

    if (isEmptyRow) {

      continue
    }

    const service =
      String(
        row.Service || ""
      ).trim()

    if (!service) {

      errors.push({

        type: "VAS",

        row: i + 2,

        message:
          "Service is required"
      })

      continue
    }

    const value =
      row.Value === "-" ||
      row.Value === ""
        ? null
        : Number(
            row.Value
          )

    const min =
      row.Min === "-" ||
      row.Min === ""
        ? null
        : Number(
            row.Min
          )

    const max =
      row.Max === "-" ||
      row.Max === ""
        ? null
        : Number(
            row.Max
          )

    const from =
      row.From === "-" ||
      row.From === ""
        ? null
        : Number(
            row.From
          )

    const to =
      row.To === "-" ||
      row.To === ""
        ? null
        : Number(
            row.To
          )

    if (
      value !== null &&
      isNaN(value)
    ) {

      errors.push({

        type: "VAS",

        row: i + 2,

        message:
          `Invalid value in ${service}`
      })
    }

    if (
      min !== null &&
      isNaN(min)
    ) {

      errors.push({

        type: "VAS",

        row: i + 2,

        message:
          `Invalid minimum charge in ${service}`
      })
    }

    if (
      max !== null &&
      isNaN(max)
    ) {

      errors.push({

        type: "VAS",

        row: i + 2,

        message:
          `Invalid maximum charge in ${service}`
      })
    }

    if (
      from !== null &&
      to !== null &&
      from > to
    ) {

      errors.push({

        type: "VAS",

        row: i + 2,

        message:
          `From range greater than To range in ${service}`
      })
    }

    preview.vas.push({

      service,

      value,

      min,

      max,

      from,

      to
    })
  }

  fs.unlinkSync(
    vasFile.path
  )
}

      return res.json({

        valid:
          errors.length === 0,

        errors,

        totalRateRows:
          preview.rate.length,

        totalVasRows:
          preview.vas.length,

        availableZones,

        preview
      })

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        valid: false,

        errors: [
          {
            type: "SERVER",
            row: "-",
            message:
              "Validation failed"
          }
        ]
      })
    }
  }

export const downloadRateChart =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const id =
        Number(req.params.id)

      const rateChart =
        await prisma.rateChart.findUnique({

          where: { id },

          include: {

            mode: {
              include: {
                deliveryPartner: true
              }
            },

            items: true,

            vasRates: {
              include: {
                vasMaster: true
              }
            }
          }
        })

      if (!rateChart) {

        return res.status(404).json({

          message:
            "Rate chart not found"
        })
      }

      const workbook =
        XLSX.utils.book_new()

      // RATE DOWNLOAD

      if (
        rateChart.category ===
        "RATE"
      ) {

        const data: any[] = []

        data.push([
          "Standard Rates"
        ])

        data.push([
          "Effective From",
          dayjs(
            rateChart.effectiveFrom
          ).format(
            "DD-MM-YYYY"
          )
        ])

        data.push([
          "Effective To",
          dayjs(
            rateChart.effectiveTo
          ).format(
            "DD-MM-YYYY"
          )
        ])

        data.push([])

        const zones =
          [
            ...new Set(

              rateChart.items.flatMap(
                (i) => [
                  i.fromZone,
                  i.toZone
                ]
              )
            )
          ]

        data.push([
          "Zone",
          ...zones
        ])

        zones.forEach(
          (fromZone) => {

            const row: any[] = [
              fromZone
            ]

            zones.forEach(
              (toZone) => {

                const item =
                  rateChart.items.find(
                    (r) =>
                      r.fromZone === fromZone &&
                      r.toZone === toZone
                  )

                row.push(

                  item?.rate
                    ? Number(
                        item.rate
                      )
                    : ""
                )
              }
            )

            data.push(row)
          }
        )

        const worksheet =
          XLSX.utils.aoa_to_sheet(
            data
          )

        worksheet["!cols"] = [

          { wch: 30 },

          { wch: 14 },

          { wch: 14 },

          { wch: 14 },

          { wch: 14 },

          { wch: 14 },

          { wch: 14 },

          { wch: 14 }
        ]

        XLSX.utils.book_append_sheet(

          workbook,

          worksheet,

          "RATE"
        )
      }

      // VAS DOWNLOAD

      if (
        rateChart.category ===
        "VAS"
      ) {

        const data: any[] = []

        data.push([
          "VAS Charges"
        ])

        data.push([
          "Effective From",
          dayjs(
            rateChart.effectiveFrom
          ).format(
            "DD-MM-YYYY"
          )
        ])

        data.push([
          "Effective To",
          dayjs(
            rateChart.effectiveTo
          ).format(
            "DD-MM-YYYY"
          )
        ])

        data.push([])

        data.push([
          "Service",
          "Value",
          "Min",
          "Max",
          "From",
          "To"
        ])

        rateChart.vasRates.forEach(
          (vas) => {

            data.push([

              vas.vasMaster?.name || "",

              vas.value
                ? Number(
                    vas.value
                  )
                : "",

              vas.minCharges
                ? Number(
                    vas.minCharges
                  )
                : "",

              vas.maxCharges
                ? Number(
                    vas.maxCharges
                  )
                : "",

              vas.fromRange
                ? Number(
                    vas.fromRange
                  )
                : "",

              vas.toRange
                ? Number(
                    vas.toRange
                  )
                : ""
            ])
          }
        )

        const worksheet =
          XLSX.utils.aoa_to_sheet(
            data
          )

        worksheet["!cols"] = [

          { wch: 40 },

          { wch: 14 },

          { wch: 14 },

          { wch: 14 },

          { wch: 14 },

          { wch: 14 }
        ]

        XLSX.utils.book_append_sheet(

          workbook,

          worksheet,

          "VAS"
        )
      }

      const fileName =
        `${rateChart.category}-${rateChart.name}.xlsx`

      const downloadsDir =
        path.join(
          process.cwd(),
          "uploads",
          "downloads"
        )

      if (
        !fs.existsSync(
          downloadsDir
        )
      ) {

        fs.mkdirSync(
          downloadsDir,
          {
            recursive: true
          }
        )
      }

      const filePath =
        path.join(
          downloadsDir,
          fileName
        )

      XLSX.writeFile(
        workbook,
        filePath
      )

      return res.download(

        filePath,

        fileName,

        () => {

          if (
            fs.existsSync(
              filePath
            )
          ) {

            fs.unlinkSync(
              filePath
            )
          }
        }
      )

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        message:
          "Download failed"
      })
    }
  }