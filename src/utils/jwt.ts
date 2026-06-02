import jwt from 'jsonwebtoken';

export const generateAccessToken = (user: any) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET missing')
  }

  return jwt.sign(user, process.env.JWT_SECRET, {
    expiresIn: '15m'
  })
}

export const generateRefreshToken = (user: any) => {
  if (!process.env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_REFRESH_SECRET missing')
  }

  return jwt.sign(user, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '7d'
  })
}