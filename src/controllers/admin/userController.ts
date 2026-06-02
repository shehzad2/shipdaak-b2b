import { Request, Response } from "express"
import prisma from "@/config/prisma"
import bcrypt from "bcryptjs"

export const createUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, roleId } = req.body

    if (!name || !email || !password || !roleId) {
      return res.status(400).json({ message: "name, email, password, roleId required" })
    }

    
    const normalizedEmail = email.trim().toLowerCase()

    
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    })

    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" })
    }

    
    const role = await prisma.role.findUnique({
      where: { id: roleId }
    })

    if (!role) {
      return res.status(400).json({ message: "Invalid roleId" })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        roleId
      }
    })

    const { password: _, ...safeUser } = user

    return res.json(safeUser)

  } catch (error: any) {
    if (error.code === "P2002") {
      return res.status(400).json({ message: "Email already exists" })
    }

    return res.status(500).json({ message: "Internal server error" })
  }
}


export const getUsers = async (req: Request, res: Response) => {
  try {
    const {
      search,
      roleId,
      status,
      fromDate,
      toDate,
      page = "1",
      limit = "10"
    } = req.query

    const pageNum = Number(page)
    const limitNum = Number(limit)
    const skip = (pageNum - 1) * limitNum

    const where: any = {
      AND: []
    }

    if (search) {
      where.AND.push({
        OR: [
          { name: { contains: String(search), mode: "insensitive" } },
          { email: { contains: String(search), mode: "insensitive" } }
        ]
      })
    }

    if (roleId) {
      where.AND.push({
        roleId: Number(roleId)
      })
    }

    if (status) {
      where.AND.push({
        status: Number(status)
      })
    }

    if (fromDate && toDate) {
      where.AND.push({
        createdAt: {
          gte: new Date(String(fromDate)),
          lte: new Date(String(toDate))
        }
      })
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          role: true
        },
        orderBy: {
          id: "desc"
        },
        skip,
        take: limitNum
      }),
      prisma.user.count({ where })
    ])

    const safeUsers = users.map(({ password, ...u }) => u)

    return res.json({
      data: safeUsers,
      total,
      page: pageNum,
      limit: limitNum
    })

  } catch (error) {
    return res.status(500).json({ message: "Internal server error" })
  }
}
export const getUserById = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id)

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        role: true
      }
    })

    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    const { password, ...safeUser } = user

    return res.json(safeUser)
  } catch (error) {
    return res.status(500).json({ message: "Internal server error" })
  }
}

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id)

    const user = await prisma.user.findUnique({
      where: { id }
    })

    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    await prisma.user.delete({
      where: { id }
    })

    return res.json({ message: "User deleted" })

  } catch {
    return res.status(500).json({ message: "Server error" })
  }
}