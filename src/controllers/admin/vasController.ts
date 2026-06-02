import { Request, Response } from "express"

import prisma from "@/config/prisma"

export const createVasMaster =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const {
        modeId,
        name,
        code,
        isActive
      } = req.body

      if (
        !modeId ||
        !name ||
        !code
      ) {

        return res.status(400).json({

          message:
            "modeId, name and code required"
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

      const existing =
        await prisma.vasMaster.findFirst({

          where: {

            modeId:
              Number(modeId),

            code:
              String(code)
                .trim()
                .toUpperCase()
          }
        })

      if (existing) {

        return res.status(400).json({

          message:
            "VAS code already exists"
        })
      }

      const data =
        await prisma.vasMaster.create({

          data: {

            modeId:
              Number(modeId),

            name:
              String(name).trim(),

            code:
              String(code)
                .trim()
                .toUpperCase(),

            isActive:
              isActive !== undefined
                ? Boolean(isActive)
                : true
          }
        })

      return res.json({

        message:
          "VAS created successfully",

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

export const getVasMasters =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const modeId =
        req.query.modeId
          ? Number(
              req.query.modeId
            )
          : undefined

      const data =
        await prisma.vasMaster.findMany({

          where: {

            ...(modeId
              ? {
                  modeId
                }
              : {})
          },

          include: {

            mode: true,

            _count: {

              select: {

                vasRates: true
              }
            }
          },

          orderBy: {

            id: "desc"
          }
        })

      return res.json(data)

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        message:
          "Internal server error"
      })
    }
  }

export const getVasMasterById =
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
        await prisma.vasMaster.findUnique({

          where: {
            id
          },

          include: {

            mode: true,

            vasRates: {

              include: {

                rateChart: true
              }
            }
          }
        })

      if (!data) {

        return res.status(404).json({

          message:
            "VAS not found"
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

export const updateVasMaster =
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
        modeId,
        name,
        code,
        isActive
      } = req.body

      const existing =
        await prisma.vasMaster.findUnique({

          where: {
            id
          }
        })

      if (!existing) {

        return res.status(404).json({

          message:
            "VAS not found"
        })
      }

      const duplicate =
        await prisma.vasMaster.findFirst({

          where: {

            id: {
              not: id
            },

            modeId:
              Number(modeId),

            code:
              String(code)
                .trim()
                .toUpperCase()
          }
        })

      if (duplicate) {

        return res.status(400).json({

          message:
            "VAS code already exists"
        })
      }

      const data =
        await prisma.vasMaster.update({

          where: {
            id
          },

          data: {

            modeId:
              Number(modeId),

            name:
              String(name).trim(),

            code:
              String(code)
                .trim()
                .toUpperCase(),

            isActive:
              Boolean(isActive)
          }
        })

      return res.json({

        message:
          "VAS updated successfully",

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

export const deleteVasMaster =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const id =
        Number(
          req.params.id
        )

      const existing =
        await prisma.vasMaster.findUnique({

          where: {
            id
          }
        })

      if (!existing) {

        return res.status(404).json({

          message:
            "VAS not found"
        })
      }

      await prisma.vasMaster.delete({

        where: {
          id
        }
      })

      return res.json({

        message:
          "VAS deleted successfully"
      })

    } catch (error) {

      console.log(error)

      return res.status(500).json({

        message:
          "Internal server error"
      })
    }
  }