import { Request, Response } from "express"
import prisma from '@/config/prisma'

export const createPermission = async (req: Request, res: Response) => {
  try {
    let { name, key, module } = req.body

    if (!name || !key) {
      return res.status(400).json({ message: "name and key required" })
    }

    // normalize
    key = key.trim().toLowerCase()
    name = name.trim()

    // check duplicate
    const existing = await prisma.permission.findUnique({
      where: { key }
    })

    if (existing) {
      return res.status(400).json({ message: "Permission already exists" })
    }

    const permission = await prisma.permission.create({
      data: { name, key, module }
    })

    return res.json(permission)

  } catch (error: any) {
    if (error.code === "P2002") {
      return res.status(400).json({ message: "Permission already exists" })
    }

    return res.status(500).json({ message: "Internal server error" })
  }
}


export const getUserPermissions = async (req: Request, res: Response) => {
  const userId = Number(req.params.userId)

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true
            }
          }
        }
      }
    }
  })

  if (!user) {
    return res.status(404).json({ message: "User not found" })
  }

  const permissions = user.role.permissions.map(p => p.permission.key)

  return res.json({ permissions })
}


export const getPermissions = async (req: Request, res: Response) => {
  try {
    const permissions = await prisma.permission.findMany({
      include: {
        _count: {
          select: {
            roles: true
          }
        }
      },
      orderBy: {
        id: "desc"
      }
    })

    return res.json(permissions)

  } catch {
    return res.status(500).json({ message: "Internal server error" })
  }
}


export const getPermissionsGrouped = async (req: Request, res: Response) => {
  try {
    const permissions = await prisma.permission.findMany({
      include: {
        _count: {
          select: {
            roles: true
          }
        }
      },
      orderBy: {
        module: "asc"
      }
    })

    const grouped: Record<string, any[]> = {}

    permissions.forEach(p => {
      const module = p.module || "general"
      if (!grouped[module]) grouped[module] = []
      grouped[module].push(p)
    })

    return res.json(grouped)

  } catch {
    return res.status(500).json({ message: "Internal server error" })
  }
}


export const getPermissionById = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id)

    const permission = await prisma.permission.findUnique({
      where: { id }
    })

    if (!permission) {
      return res.status(404).json({ message: "Permission not found" })
    }

    return res.json(permission)

  } catch (error) {
    return res.status(500).json({ message: "Internal server error" })
  }
}


export const deletePermission = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id)

    const permission = await prisma.permission.findUnique({
      where: { id },
      include: {
        _count: {
          select: { roles: true }
        }
      }
    })

    if (!permission) {
      return res.status(404).json({ message: "Permission not found" })
    }

    if (permission._count.roles > 0) {
      return res.status(400).json({
        message: `Cannot delete. Used in ${permission._count.roles} roles`
      })
    }

    await prisma.permission.delete({
      where: { id }
    })

    return res.json({ message: "Permission deleted successfully" })

  } catch {
    return res.status(500).json({ message: "Internal server error" })
  }
}