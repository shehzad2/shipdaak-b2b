import prisma from '@/config/prisma'

export const createJob =
  async (

    type: string,

    payload: any,

    createdBy?: number
  ) => {

    return prisma.job.create({

      data: {

        type,

        payload,

        createdBy
      }
    })
  }