import bcrypt from 'bcryptjs'
import prisma from '@/config/prisma'

export const registerAdmin = async (req: any, res: any) => {
  try {
    const { name, email, password } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields required' })
    }

    const existing = await prisma.user.findUnique({
      where: { email }
    })

    if (existing) {
      return res.status(400).json({ error: 'Email already exists' })
    }

    const role = await prisma.role.findFirst({
      where: { isAdmin: true }
    })

    if (!role) {
      return res.status(500).json({ error: 'Admin role not found' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        isAdmin: true,
        roleId: role.id,
        verified: 1,
        status: 1
      }
    })

    res.json({
      message: 'Admin created successfully',
      user
    })

  } catch (error) {
    res.status(500).json({ error: 'Server error' })
  }
}