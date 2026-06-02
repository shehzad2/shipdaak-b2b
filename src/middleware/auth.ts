import { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import prisma from "@/config/prisma"

export const auth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Invalid token format" })
    }

    const token = authHeader.split(" ")[1]

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as { id: number }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: {
        role: {
          include: {
            permissions: {   // ✅ correct relation name
              include: {
                permission: true
              }
            }
          }
        }
      }
    })

    if (!user) {
      return res.status(401).json({ error: "Invalid user" })
    }

    const permissions = user.role.permissions.map(
      p => p.permission.key
    )

    req.user = {
      id: user.id,
      roleId: user.roleId,
      isAdmin: user.isAdmin,
      permissions
    }

    next()
  } catch (error) {
    return res.status(401).json({ error: "Unauthorized" })
  }
}