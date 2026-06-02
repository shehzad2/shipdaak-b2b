import prisma from '@/config/prisma'
import { Request, Response } from "express"

export const createRole = async (req: Request, res: Response) => {
  try {
    let { name, isAdmin } = req.body

    if (!name) {
      return res.status(400).json({ message: "Role name required" })
    }

    // normalize
    name = name.trim().toLowerCase()

    // check duplicate
    const existingRole = await prisma.role.findUnique({
      where: { name }
    })

    if (existingRole) {
      return res.status(400).json({ message: "Role already exists" })
    }

    const role = await prisma.role.create({
      data: {
        name,
        isAdmin: isAdmin || false
      }
    })

    return res.json(role)

  } catch (error: any) {
    if (error.code === "P2002") {
      return res.status(400).json({ message: "Role already exists" })
    }

    return res.status(500).json({ message: "Internal server error" })
  }
}


export const getRolePermissions = async (req: Request, res: Response) => {
  const roleId = Number(req.params.roleId)

  const role = await prisma.role.findUnique({
    where: { id: roleId },
    include: {
      permissions: {
        include: {
          permission: true
        }
      }
    }
  })

  if (!role) {
    return res.status(404).json({ message: "Role not found" })
  }

  return res.json(role)
}


export const assignPermissionsToRole = async (req: Request, res: Response) => {
  try {
    const { roleId, permissionIds } = req.body

    if (!roleId || !Array.isArray(permissionIds) || permissionIds.length === 0) {
      return res.status(400).json({ message: "roleId and permissionIds required" })
    }

    await prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({
        where: { roleId }
      })

      await tx.rolePermission.createMany({
        data: permissionIds.map((pid: number) => ({
          roleId,
          permissionId: pid
        })),
        skipDuplicates: true
      })
    })

    return res.json({ message: "Permissions assigned successfully" })

  } catch (error) {
    return res.status(500).json({ message: "Internal server error" })
  }
}

export const getRoles = async (req: Request, res: Response) => {
  try {
    const roles = await prisma.role.findMany({
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      },
      orderBy: {
        id: "desc"
      }
    })

    return res.json(roles)

  } catch (error) {
    return res.status(500).json({ message: "Internal server error" })
  }
}


export const getRoleById = async (req: Request, res: Response) => {
  try {
    const roleId = Number(req.params.id)

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      }
    })

    if (!role) {
      return res.status(404).json({ message: "Role not found" })
    }

    return res.json(role)

  } catch (error) {
    return res.status(500).json({ message: "Internal server error" })
  }
}


export const deleteRole = async (req: Request, res: Response) => {
  const roleId = Number(req.params.id)

  const role = await prisma.role.findUnique({
    where: { id: roleId },
    include: {
      _count: {
        select: {
          users: true,
          permissions: true
        }
      }
    }
  })

  if (!role) {
    return res.status(404).json({ message: "Role not found" })
  }

  if (role._count.users > 0) {
    return res.status(400).json({
      message: `Cannot delete. ${role._count.users} users are assigned`
    })
  }

  if (role._count.permissions > 0) {
    return res.status(400).json({
      message: `Remove permissions first (${role._count.permissions})`
    })
  }

  await prisma.role.delete({
    where: { id: roleId }
  })

  res.json({ message: "Role deleted successfully" })
}