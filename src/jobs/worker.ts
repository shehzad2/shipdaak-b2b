import cron from "node-cron"

import prisma from '@/config/prisma'

import { JOB_STATUS }
from "./status"

import { JOB_TYPES }
from "./types"

import { processZoneImport } from "@/jobs/processors/zoneImportProcessor"

cron.schedule(

  "*/5 * * * * *",

  async () => {

    const job =
      await prisma.job.findFirst({

        where: {
          status:
            JOB_STATUS.PENDING
        },

        orderBy: {
          id: "asc"
        }
      })

    if (!job) {
      return
    }

    try {

      await prisma.job.update({

        where: {
          id: job.id
        },

        data: {

          status:
            JOB_STATUS.PROCESSING,

          startedAt:
            new Date()
        }
      })

      switch (job.type) {

        case JOB_TYPES.ZONE_IMPORT:

          await processZoneImport(
            job
          )

          break
      }

      await prisma.job.update({

        where: {
          id: job.id
        },

        data: {

          status:
            JOB_STATUS.COMPLETED,

          progress: 100,

          completedAt:
            new Date()
        }
      })

    } catch (error: any) {

      console.log(error)

      await prisma.job.update({

        where: {
          id: job.id
        },

        data: {

          status:
            JOB_STATUS.FAILED,

          error:
            error.message
        }
      })
    }
  }
)