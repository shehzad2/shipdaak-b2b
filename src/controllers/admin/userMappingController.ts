import { Request, Response } from "express"

import prisma from "@/config/prisma"

export const createUserMapping =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const {
        userId,
        deliveryPartnerId,
        modeId,
        category,
        referenceId,
        priority,
        effectiveFrom,
        effectiveTo
      } = req.body

      if (
        !userId ||
        !deliveryPartnerId ||
        !modeId ||
        !category ||
        !referenceId ||
        !effectiveFrom
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Required fields missing"
        })
      }

      if (
        ![
          "RATE",
          "VAS"
        ].includes(category)
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid category"
        })
      }

      const user =
        await prisma.user.findUnique({

          where: {
            id: Number(userId)
          }
        })

      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "User not found"
        })
      }

      const mode =
        await prisma.mode.findUnique({

          where: {
            id: Number(modeId)
          }
        })

      if (!mode) {

        return res.status(404).json({

          success: false,

          message:
            "Mode not found"
        })
      }

      if (
        category === "RATE"
      ) {

        const rateChart =
          await prisma.rateChart.findFirst({

            where: {

              id:
                Number(
                  referenceId
                ),

              category:
                "RATE",

              type:
                "CLIENT"
            }
          })

        if (!rateChart) {

          return res.status(404).json({

            success: false,

            message:
              "CLIENT rate chart not found"
          })
        }
      }

      if (
        category === "VAS"
      ) {

        const vas =
          await prisma.rateChart.findFirst({

            where: {

              id:
                Number(
                  referenceId
                ),

              category:
                "VAS",

              type:
                "CLIENT"
            }
          })

        if (!vas) {

          return res.status(404).json({

            success: false,

            message:
              "CLIENT VAS chart not found"
          })
        }
      }

      const existing =
        await prisma.userRateMapping.findFirst({

          where: {

            userId:
              Number(userId),

            modeId:
              Number(modeId),

            category,

            referenceId:
              Number(referenceId)
          }
        })

      if (existing) {

        return res.status(400).json({

          success: false,

          message:
            "Mapping already exists"
        })
      }

      const mapping =
        await prisma.userRateMapping.create({

          data: {

            userId:
              Number(userId),

            deliveryPartnerId:
              Number(
                deliveryPartnerId
              ),

            modeId:
              Number(modeId),

            category,

            referenceId:
              Number(
                referenceId
              ),

            priority:
              Number(priority || 1),

            effectiveFrom:
              new Date(
                effectiveFrom
              ),

            effectiveTo:
              effectiveTo
                ? new Date(
                    effectiveTo
                  )
                : null
          }
        })

      return res.json({

        success: true,

        message:
          "User mapping created successfully",

        data:
          mapping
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

export const getUserMappings =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const userId =
        Number(
          req.query.userId
        )

      const data =
        await prisma.userRateMapping.findMany({

          where: userId
            ? {
                userId
              }
            : {},

          include: {

            user: true,

            mode: {

              include: {

                deliveryPartner:
                  true
              }
            }
          },

          orderBy: {

            id: "desc"
          }
        })

      const formatted =
        await Promise.all(

          data.map(
            async (
              item
            ) => {

              let referenceData =
                null

              if (
                item.category ===
                "RATE"
              ) {

                referenceData =
                  await prisma.rateChart.findUnique({

                    where: {

                      id:
                        item.referenceId
                    }
                  })
              }

              if (
                item.category ===
                "VAS"
              ) {

                referenceData =
                  await prisma.rateChart.findUnique({

                    where: {

                      id:
                        item.referenceId
                    }
                  })
              }

              return {

                ...item,

                referenceData
              }
            }
          )
        )

      return res.json({

        success: true,

        data:
          formatted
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

export const updateUserMapping =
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
        isActive,
        priority,
        effectiveFrom,
        effectiveTo
      } = req.body

      const mapping =
        await prisma.userRateMapping.findUnique({

          where: {
            id
          }
        })

      if (!mapping) {

        return res.status(404).json({

          success: false,

          message:
            "Mapping not found"
        })
      }

      const updated =
        await prisma.userRateMapping.update({

          where: {
            id
          },

          data: {

            isActive,

            priority:
              Number(priority),

            effectiveFrom:
              effectiveFrom
                ? new Date(
                    effectiveFrom
                  )
                : undefined,

            effectiveTo:
              effectiveTo
                ? new Date(
                    effectiveTo
                  )
                : null
          }
        })

      return res.json({

        success: true,

        message:
          "Mapping updated successfully",

        data:
          updated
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

export const deleteUserMapping =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const id =
        Number(
          req.params.id
        )

      const mapping =
        await prisma.userRateMapping.findUnique({

          where: {
            id
          }
        })

      if (!mapping) {

        return res.status(404).json({

          success: false,

          message:
            "Mapping not found"
        })
      }

      await prisma.userRateMapping.delete({

        where: {
          id
        }
      })

      return res.json({

        success: true,

        message:
          "Mapping deleted successfully"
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