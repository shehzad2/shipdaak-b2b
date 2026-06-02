import prisma from '@/config/prisma'

export const checkPermission = (key: string) => {
  return async (req: any, res: any, next: any) => {
    try {
      const user = req.user

      if (!user) {
        return res.status(401).json({ error: 'Unauthorized' })
      }

      if (user.isAdmin) {
        return next()
      }

      if (!user.roleId) {
        return res.status(403).json({ error: 'No role assigned' })
      }

      const permission = await prisma.permission.findUnique({
        where: { key }
      })

      if (!permission) {
        return res.status(403).json({ error: 'Permission not found' })
      }

      const hasPermission = await prisma.rolePermission.findUnique({
        where: {
          roleId_permissionId: {
            roleId: user.roleId,
            permissionId: permission.id
          }
        }
      })

      if (!hasPermission) {
        return res.status(403).json({ error: 'Forbidden' })
      }

      next()

    } catch (error) {
      return res.status(500).json({ error: 'Server error' })
    }
  }
}

