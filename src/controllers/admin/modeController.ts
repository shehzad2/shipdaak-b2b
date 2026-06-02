import { Request, Response } from "express"
import prisma from "@/config/prisma"

export const createMode = async (
  req: Request,
  res: Response
) => {

  try {

    let {
      name,
      code,
      deliveryPartnerId
    } = req.body

    name = name?.trim()
    code = code?.trim().toUpperCase()

    if (!name) {
      return res.status(400).json({
        field: "name",
        message: "Mode name is required"
      })
    }

    if (name.length < 2) {
      return res.status(400).json({
        field: "name",
        message: "Mode name must be at least 2 characters"
      })
    }

    if (!code) {
      return res.status(400).json({
        field: "code",
        message: "Mode code is required"
      })
    }

    if (!/^[A-Z0-9_]+$/.test(code)) {
      return res.status(400).json({
        field: "code",
        message:
          "Code must contain only uppercase letters, numbers and underscore"
      })
    }

    if (!deliveryPartnerId) {
      return res.status(400).json({
        field: "deliveryPartnerId",
        message: "Delivery partner is required"
      })
    }

    const partner =
      await prisma.deliveryPartner.findUnique({
        where: {
          id: Number(deliveryPartnerId)
        }
      })

    if (!partner) {
      return res.status(404).json({
        field: "deliveryPartnerId",
        message: "Delivery partner not found"
      })
    }

    const duplicateName =
      await prisma.mode.findFirst({
        where: {
          deliveryPartnerId:
            Number(deliveryPartnerId),

          name: {
            equals: name,
            mode: "insensitive"
          }
        }
      })

    if (duplicateName) {
      return res.status(400).json({
        field: "name",
        message:
          "Mode name already exists for this delivery partner"
      })
    }

    const duplicateCode =
      await prisma.mode.findFirst({
        where: {
          deliveryPartnerId:
            Number(deliveryPartnerId),

          code
        }
      })

    if (duplicateCode) {
      return res.status(400).json({
        field: "code",
        message:
          "Mode code already exists for this delivery partner"
      })
    }

    const mode = await prisma.mode.create({
      data: {
        name,
        code,
        deliveryPartnerId:
          Number(deliveryPartnerId)
      },

      include: {
        deliveryPartner: true
      }
    })

    return res.status(201).json({
      message: "Mode created successfully",
      data: mode
    })

  } catch (error) {

    console.log(error)

    return res.status(500).json({
      message: "Internal server error"
    })
  }
}

export const getModes = async (
  _req: Request,
  res: Response
) => {

  try {

     const modes = await prisma.mode.findMany({
      include: {
        deliveryPartner: {
          select: {
            id: true,
            name: true,
            code: true,
            displayName: true,
            alias: true,
            priority: true,
            status: true
          }
        },

        _count: {
          select: {
            zones: true
          }
        }
      },

      orderBy: {
        id: "desc"
      }
    })

    return res.json(modes)

  } catch (error) {

    console.log(error)

    return res.status(500).json({
      message: "Internal server error"
    })
  }
}

export const getModeById = async (
  req: Request,
  res: Response
) => {

  try {

    const id = Number(req.params.id)

    const mode =
      await prisma.mode.findUnique({
        where: { id },

        include: {
          deliveryPartner: true
        }
      })

    if (!mode) {
      return res.status(404).json({
        message: "Mode not found"
      })
    }

    return res.json(mode)

  } catch (error) {

    console.log(error)

    return res.status(500).json({
      message: "Internal server error"
    })
  }
}

export const updateMode = async (
  req: Request,
  res: Response
) => {

  try {

    const id = Number(req.params.id)

    const {
      name,
      code,
      deliveryPartnerId,
      status
    } = req.body

    const exists =
      await prisma.mode.findFirst({
        where: {
          deliveryPartnerId:
            Number(deliveryPartnerId),

          code: code.toUpperCase(),

          NOT: {
            id
          }
        }
      })

    if (exists) {
      return res.status(400).json({
        message:
          "Mode already exists for this delivery partner"
      })
    }

    const mode = await prisma.mode.update({
      where: { id },

      data: {
        name,

        code: code.toUpperCase(),

        deliveryPartnerId:
          Number(deliveryPartnerId),

        status
      },

      include: {
        deliveryPartner: true
      }
    })

    return res.json(mode)

  } catch (error) {

    console.log(error)

    return res.status(500).json({
      message: "Internal server error"
    })
  }
}

export const deleteMode = async (
  req: Request,
  res: Response
) => {

  try {

    const id = Number(req.params.id)

    const used =
      await prisma.zone.count({
        where: {
          modeId: id
        }
      })

    if (used > 0) {
      return res.status(400).json({
        message:
          "Mode is already used in zones"
      })
    }

    await prisma.mode.delete({
      where: { id }
    })

    return res.json({
      message:
        "Mode deleted successfully"
    })

  } catch (error) {

    console.log(error)

    return res.status(500).json({
      message: "Internal server error"
    })
  }
}