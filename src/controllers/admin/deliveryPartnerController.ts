import { Request, Response } from "express"
import prisma from "@/config/prisma"

export const createDeliveryPartner = async (
  req: Request,
  res: Response
) => {

  try {

    let {
      name,
      code,
      displayName,
      alias,
      priority
    } = req.body

    name = name?.trim()
    code = code?.trim().toUpperCase()
    displayName = displayName?.trim()
    alias = alias?.trim()

    if (!name) {
      return res.status(400).json({
        field: "name",
        message: "Partner name is required"
      })
    }

    if (name.length < 2) {
      return res.status(400).json({
        field: "name",
        message:
          "Partner name must be at least 2 characters"
      })
    }

    if (!displayName) {
      return res.status(400).json({
        field: "displayName",
        message: "Display name is required"
      })
    }

    if (!code) {
      return res.status(400).json({
        field: "code",
        message: "Partner code is required"
      })
    }

    if (!/^[A-Z0-9_]+$/.test(code)) {
      return res.status(400).json({
        field: "code",
        message:
          "Code must contain only uppercase letters, numbers and underscore"
      })
    }

    const duplicateCode =
      await prisma.deliveryPartner.findFirst({
        where: {
          code
        }
      })

    if (duplicateCode) {
      return res.status(400).json({
        field: "code",
        message:
          "Delivery partner code already exists"
      })
    }

    const duplicateName =
      await prisma.deliveryPartner.findFirst({
        where: {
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
          "Delivery partner name already exists"
      })
    }

    const duplicateDisplayName =
      await prisma.deliveryPartner.findFirst({
        where: {
          displayName: {
            equals: displayName,
            mode: "insensitive"
          }
        }
      })

    if (duplicateDisplayName) {
      return res.status(400).json({
        field: "displayName",
        message:
          "Display name already exists"
      })
    }

    const partner =
      await prisma.deliveryPartner.create({
        data: {
          name,
          code,
          displayName,
          alias: alias || null,
          priority:
            priority
              ? Number(priority)
              : 100
        }
      })

    return res.status(201).json({
      message:
        "Delivery partner created successfully",

      data: partner
    })

  } catch (error) {

    console.log(error)

    return res.status(500).json({
      message:
        "Internal server error"
    })
  }
}
export const getDeliveryPartners = async (_: Request, res: Response) => {
  const data = await prisma.deliveryPartner.findMany({
    where: { isDeleted: false },
    orderBy: { id: "desc" }
  })

  res.json(data)
}

export const getDeliveryPartnerById = async (req: Request, res: Response) => {
  const id = Number(req.params.id)

  const data = await prisma.deliveryPartner.findUnique({
    where: { id }
  })

  res.json(data)
}

export const updateDeliveryPartner = async (req: Request, res: Response) => {
  const id = Number(req.params.id)

  const updated = await prisma.deliveryPartner.update({
    where: { id },
    data: req.body
  })

  res.json(updated)
}

export const deleteDeliveryPartner = async (req: Request, res: Response) => {
  const id = Number(req.params.id)

  await prisma.deliveryPartner.update({
    where: { id },
    data: { isDeleted: true }
  })

  res.json({ message: "Deleted successfully" })
}