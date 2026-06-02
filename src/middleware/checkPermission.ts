import { Request, Response, NextFunction } from "express"

export const checkPermission = (key: string) => {
  return (req: Request, res: Response, next: NextFunction) => {

    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" })
    }

    if (req.user.isAdmin) {
      return next()
    }

    if (!req.user.permissions.includes(key)) {
      return res.status(403).json({ error: "Forbidden" })
    }

    next()
  }
}