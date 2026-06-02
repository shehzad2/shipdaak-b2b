import prisma from '../src/config/prisma'

async function main() {

  // 🔥 1. Create Courier FIRST
  const courier = await prisma.courier.upsert({
    where: { code: 'DLV' },
    update: {},
    create: {
      name: 'Delhivery',
      code: 'DLV',
      displayName: 'Delhivery'
    }
  })

  const zones = [
    'NORTH-1', 'NORTH-2', 'NORTH-3',
    'WEST-1', 'WEST-2',
    'SOUTH-1', 'SOUTH-2', 'SOUTH-3',
    'CENTRAL-1',
    'EAST-1',
    'NORTH EAST-1', 'NORTH EAST-2'
  ]

  const pricingMatrix: any = {
    'NORTH-1': [5.2, 5.6, 6.5, 7.4, 8.0, 8.8, 9.0, 9.2, 7.5, 10.5, 11.0, 18.0],
    'NORTH-2': [6.3, 6.1, 6.5, 9.2, 9.5, 9.5, 10.6, 11.2, 9.0, 10.8, 15.5, 20.4],
    'NORTH-3': [6.4, 6.5, 6.2, 9.8, 10.2, 10.2, 10.8, 10.8, 8.5, 11.2, 16.6, 20.8],
    'WEST-1': [8.2, 9.0, 9.5, 5.4, 6.1, 7.9, 8.2, 8.7, 7.2, 11.0, 15.1, 17.9],
    'WEST-2': [8.6, 9.6, 11.3, 6.1, 6.1, 8.5, 8.9, 9.2, 8.1, 12.4, 16.8, 20.5],
    'SOUTH-1': [9.1, 10.0, 10.2, 8.4, 8.2, 5.8, 6.4, 5.5, 8.4, 11.3, 16.4, 21.3],
    'SOUTH-2': [9.2, 10.4, 10.4, 8.5, 8.6, 6.2, 6.3, 6.8, 8.9, 11.5, 16.4, 20.8],
    'SOUTH-3': [9.4, 11.1, 11.0, 8.2, 9.4, 6.5, 6.7, 6.4, 9.2, 12.2, 17.5, 21.9],
    'CENTRAL-1': [8.2, 9.2, 10.3, 6.8, 7.0, 7.2, 7.8, 8.3, 5.3, 11.6, 15.7, 16.6],
    'EAST-1': [8.5, 9.8, 10.0, 8.7, 9.2, 9.2, 10.2, 10.2, 9.2, 5.3, 12.0, 13.2],
    'NORTH EAST-1': [14.5, 15.3, 16.9, 15.6, 15.6, 15.0, 15.9, 17.2, 14.4, 10.7, 7.6, 10.4],
    'NORTH EAST-2': [17.2, 20.8, 20.8, 21.3, 21.9, 21.3, 20.8, 21.9, 16.0, 12.7, 10.2, 12.0]
  }

  const data: any[] = []

  for (const fromZone of zones) {
    const rates = pricingMatrix[fromZone]

    zones.forEach((toZone, index) => {
      data.push({
        courierId: courier.id, // ✅ FIXED
        fromZone,
        toZone,
        ratePerKg: rates[index],
        docketCharge: 50,
        fscPercent: 5,
        gstPercent: 18,
        odaChargePerKg: 2,
        minCharge: 150
      })
    })
  }

  await prisma.zonePricing.createMany({
    data,
    skipDuplicates: true
  })

  console.log('✅ Zone pricing seeded')
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })