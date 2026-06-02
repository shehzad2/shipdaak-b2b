import "express"

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number
        roleId: number
        isAdmin: boolean
        permissions: string[]
      }
    }
  }
}