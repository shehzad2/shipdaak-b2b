import prisma from '../src/config/prisma'

function getZone(state: string | null): string {
  if (!state) return 'UNKNOWN'
  const s = state.toUpperCase()

  if (['DELHI', 'DL'].includes(s)) return 'NORTH-1'
  if (['HARYANA', 'HR', 'PUNJAB', 'PB'].includes(s)) return 'NORTH-2'
  if (['UTTAR PRADESH', 'UP', 'RAJASTHAN', 'RJ'].includes(s)) return 'NORTH-3'

  if (['MAHARASHTRA', 'MH'].includes(s)) return 'WEST-1'
  if (['GUJARAT', 'GJ'].includes(s)) return 'WEST-2'

  if (['KARNATAKA', 'KA', 'TAMIL NADU', 'TN'].includes(s)) return 'SOUTH-1'
  if (['TELANGANA', 'TS', 'ANDHRA PRADESH', 'AP'].includes(s)) return 'SOUTH-2'
  if (['KERALA', 'KL'].includes(s)) return 'SOUTH-3'

  if (['MADHYA PRADESH', 'MP', 'CHHATTISGARH', 'CG'].includes(s)) return 'CENTRAL-1'

  if (['WEST BENGAL', 'WB', 'BIHAR', 'BR', 'ODISHA', 'OR'].includes(s)) return 'EAST-1'

  if (['ASSAM', 'AS', 'MEGHALAYA', 'ME'].includes(s)) return 'NORTH EAST-1'
  if (['MANIPUR', 'MN', 'MIZORAM', 'MZ', 'NAGALAND', 'NL', 'TRIPURA', 'TR'].includes(s)) return 'NORTH EAST-2'

  return 'OTHER'
}

async function main() {

  const pincodes = await prisma.pincode.findMany({
    where: {
      pincode: { not: null },
      courier_id: { not: null }
    },
    select: {
      pincode: true,
      courier_id: true,
      state_code: true,
      city: true
    }
  })

  const uniqueIds = [...new Set(pincodes.map(p => p.courier_id))]

  for (const id of uniqueIds) {
    await prisma.courier.upsert({
      where: { id: id! },
      update: {},
      create: {
        id: id!,
        name: `Courier ${id}`,
        code: `CR_${id}`,
        displayName: `Courier ${id}`
      }
    })
  }

  const data = pincodes.map(p => ({
    pincode: p.pincode!,
    courierId: p.courier_id!,
    zone: getZone(p.state_code),
    region: p.city
  }))

  await prisma.pincodeZone.createMany({
    data,
    skipDuplicates: true
  })

  console.log('Pincode → Zone mapping completed')
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })