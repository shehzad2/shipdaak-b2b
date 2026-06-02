import bcrypt from 'bcryptjs'
import prisma from '../config/prisma'
import jwt from 'jsonwebtoken'
import { generateAccessToken, generateRefreshToken } from '../utils/jwt'
import { Request, Response } from "express"

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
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
      return res.status(400).json({ error: 'User not found' })
    }
  
    if (user.status !== 1) {
      return res.status(403).json({ error: 'Account inactive. Contact admin' })
    }

    if (user.verified !== 1) {
      return res.status(403).json({ error: 'Account not verified' })
    }
    if (!user.password) {
      return res.status(400).json({ error: 'Password login not available' })
    }

    const match = await bcrypt.compare(password, user.password)

    if (!match) {
      return res.status(400).json({ error: 'Invalid password' })
    }

    const permissions = user.role.permissions.map(
      p => p.permission.key
    )

    const accessToken = generateAccessToken({
      id: user.id,
      roleId: user.roleId
    })

    const refreshToken = generateRefreshToken({
      id: user.id
    })

    await prisma.refreshToken.deleteMany({
      where: { userId: user.id }
    })

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 100000)
      }
    })

    return res.json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      tokenExpiry: Date.now() + 15 * 60 * 100000,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        roleId: user.roleId,
        isAdmin: user.isAdmin,
        permissions
      }
    })

  } catch (error) {
    return res.status(500).json({ error: 'Server error' })
  }
}

export const refreshAccessToken = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' })
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { token: refreshToken }
    })

    if (!stored || stored.expiresAt < new Date()) {
      return res.status(403).json({ error: 'Invalid or expired refresh token' })
    }

    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET as string
    ) as { id: number }

    const newAccessToken = generateAccessToken({
      id: decoded.id
    })

    return res.json({
      accessToken: newAccessToken,
      tokenExpiry: Date.now() + 15 * 60 * 100000
    })

  } catch {
    return res.status(403).json({ error: 'Invalid token' })
  }
}
export const logout = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' })
    }

    await prisma.refreshToken.deleteMany({
      where: { token: refreshToken }
    })

    return res.json({ message: 'Logged out successfully' })

  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
}