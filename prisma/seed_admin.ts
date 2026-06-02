import bcrypt from 'bcryptjs'
import prisma from '../src/config/prisma'

async function main() {

  // =========================
  // 1. ROLES
  // =========================
  const adminRole = await prisma.role.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Admin',
      isAdmin: true
    }
  })

  const b2bRole = await prisma.role.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'B2B',
      isAdmin: false
    }
  })

  const userRole = await prisma.role.upsert({
    where: { id: 3 },
    update: {},
    create: {
      name: 'User',
      isAdmin: false
    }
  })

  // =========================
  // 2. PERMISSIONS
  // =========================
  const permissions = [
    { name: 'Create Shipment', key: 'create_shipment', module: 'shipment' },
    { name: 'View Shipment', key: 'view_shipment', module: 'shipment' },
    { name: 'Cancel Shipment', key: 'cancel_shipment', module: 'shipment' },
    { name: 'Bulk Upload', key: 'bulk_upload', module: 'shipment' },
    { name: 'Wallet Access', key: 'wallet_access', module: 'wallet' },
    { name: 'Manage Users', key: 'manage_users', module: 'user' },
    { name: 'View Reports', key: 'view_reports', module: 'report' }
  ]

  for (const p of permissions) {
    await prisma.permission.upsert({
      where: { key: p.key },
      update: {},
      create: p
    })
  }

  const allPermissions = await prisma.permission.findMany()

  // =========================
  // 3. ADMIN → FULL ACCESS
  // =========================
  for (const perm of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: adminRole.id,
          permissionId: perm.id
        }
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permissionId: perm.id
      }
    })
  }

  // =========================
  // 4. B2B → LIMITED ACCESS
  // =========================
  const b2bPermissionKeys = [
    'create_shipment',
    'view_shipment',
    'bulk_upload',
    'wallet_access'
  ]

  for (const key of b2bPermissionKeys) {
    const perm = await prisma.permission.findUnique({
      where: { key }
    })

    if (!perm) continue

    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: b2bRole.id,
          permissionId: perm.id
        }
      },
      update: {},
      create: {
        roleId: b2bRole.id,
        permissionId: perm.id
      }
    })
  }

  // =========================
  // 5. ADMIN USER
  // =========================
  const adminPassword = await bcrypt.hash('Admin@123', 10)

  await prisma.user.upsert({
    where: { email: 'admin@shipdaak.com' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'admin@shipdaak.com',
      password: adminPassword,
      isAdmin: true,
      roleId: adminRole.id,
      status: 1,
      verified: 1,
      userType: 'admin'
    }
  })

  // =========================
  // 6. B2B USER
  // =========================
  const b2bPassword = await bcrypt.hash('B2B@123', 10)

  await prisma.user.upsert({
    where: { email: 'b2b@shipdaak.com' },
    update: {},
    create: {
      name: 'B2B Client',
      email: 'b2b@shipdaak.com',
      password: b2bPassword,
      roleId: b2bRole.id,
      status: 1,
      verified: 1,
      userType: 'b2b',
      companyName: 'Test Company'
    }
  })

  // =========================
  // 7. NORMAL USER
  // =========================
  const userPassword = await bcrypt.hash('User@123', 10)

  await prisma.user.upsert({
    where: { email: 'user@shipdaak.com' },
    update: {},
    create: {
      name: 'Normal User',
      email: 'user@shipdaak.com',
      password: userPassword,
      roleId: userRole.id,
      status: 1,
      verified: 1
    }
  })

  console.log('✅ Seeder completed successfully')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })