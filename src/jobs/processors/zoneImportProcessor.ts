import XLSX from "xlsx"
import prisma from "@/config/prisma"
const ZONE_IMPORT_RULES = {
  compareFields: ["zone","type","pickup","cod","abd"],
  defaultEffectiveTo:"2060-12-31",
  updateEffectiveToOnly:true,
  skipUnchangedRows:true,
  expireMissingPincodes:true,
  chunkSize:5000
}
const parseLocalDate =
  (value: string) => {const [year,month,day] = value.split("-")
    return new Date(Number(year),Number(month) - 1,Number(day))}

const normalizeDate = (date: Date) => { 
  const d = new Date(date) 
  d.setHours(0,0,0,0)
  return d
  }

export const processZoneImport = async ( job: any ) => {
    try {
      const payload = job.payload as any
      const workbook = XLSX.readFile(payload.filePath)
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      if (!sheet) {
        throw new Error(
          "Sheet not found"
        )
      }
      const rows = XLSX.utils.sheet_to_json<any>(sheet,{defval: ""})
      if (!rows.length) {
        throw new Error(
          "Excel file is empty"
        )
      }
      await prisma.job.update({
        where: {
          id: job.id
        },
        data: {totalItems:rows.length}
      })
      const normalizedRows =
        rows.map((row: any) => {
          const normalized: any = {}
          Object.keys(row).forEach((key) => {
            const k =key.trim().toLowerCase()
            if (k === "pickup_available") {
              normalized.pickup =row[key]
            }
            else if (k ==="topay_cod_available") {
              normalized.cod =row[key]
            }
            else if (k ==="abd_available") {
              normalized.abd = row[key]
            }
            else {
              normalized[k] = row[key]
            }
          })
          return normalized
        })

      const existing =
        await prisma.zone.findMany({
          where: {
            deliveryPartnerId:payload.deliveryPartnerId,
            modeId:payload.modeId
          },
          orderBy: {
            id: "desc"
          }
        })
      const create: any[] = []
      const filePins =
        new Set<string>()
      let createdCount = 0
      let updatedCount = 0
      let unchangedCount = 0
      let processed = 0
      for (const r of normalizedRows) {
        const pin = String(r.pincode || "").trim()
        if (!pin) {
          continue
        }
        filePins.add(pin)
        const zone = String(r.zone || "").trim().toUpperCase()
        const type = String(r.type || "").trim().toUpperCase()
        const pickup = String(r.pickup || "").trim().toLowerCase() === "true"
        const cod =String(r.cod || "").trim().toLowerCase() === "true"
        const abd = String(r.abd || "").trim().toLowerCase() === "true"
        const effectiveFrom = payload.effectiveFrom ? parseLocalDate(payload.effectiveFrom): (r.effectivefrom) ? parseLocalDate(r.effectivefrom) : new Date()
        const normalizedEffectiveFrom = normalizeDate(effectiveFrom)
        let effectiveTo:Date
        const hasEffectiveTo = payload.effectiveTo || r.effectiveto
        if (hasEffectiveTo) {
          effectiveTo = normalizeDate( parseLocalDate(payload.effectiveTo || r.effectiveto))
        }
        else {
          effectiveTo = normalizeDate(parseLocalDate(ZONE_IMPORT_RULES.defaultEffectiveTo))
        }
        const lastRow = existing.find((z) => { return ( z.pincode === pin)})


        if (lastRow) {
          const oldEffectiveFrom = normalizeDate(new Date(lastRow.effectiveFrom))
          const oldEffectiveTo = lastRow.effectiveTo ? normalizeDate(new Date(lastRow.effectiveTo)): normalizeDate( parseLocalDate(ZONE_IMPORT_RULES.defaultEffectiveTo))
          const dataChanged = lastRow.zone !== zone || lastRow.type !== type || lastRow.pickup !== pickup || lastRow.cod !== cod || lastRow.abd !== abd
          const effectiveFromChanged = oldEffectiveFrom.getTime() !== normalizedEffectiveFrom.getTime()
          const effectiveToChanged = oldEffectiveTo.getTime() !== effectiveTo.getTime()
          if (!dataChanged && !effectiveFromChanged && !effectiveToChanged) {
            unchangedCount++
            processed++
            continue
          }
        if (!dataChanged && !effectiveFromChanged && effectiveToChanged) {
            await prisma.zone.update({
                where: {id: lastRow.id},
                data: {effectiveTo}
            })
          updatedCount++
          processed++
          continue
        }
        if (dataChanged || effectiveFromChanged) {
    const previousEffectiveTo = new Date( normalizedEffectiveFrom.getTime() - 86400000)
    await prisma.zone.update({
      where: { id: lastRow.id},
      data: {
        effectiveTo:previousEffectiveTo
      }
    })

    create.push({
      pincode: pin,
      city:lastRow.city || null,
      state:lastRow.state || null,
      deliveryPartnerId:payload.deliveryPartnerId,
      modeId:payload.modeId,
      zone,
      type,
      pickup,
      cod,
      abd,
      effectiveFrom:normalizedEffectiveFrom,
      effectiveTo
    })
    createdCount++
    updatedCount++
    processed++
    continue
  }
}



        const pincodeData = await prisma.pincodeList.findFirst({
            where: {pincode: pin},
            select: {city: true,state: true}
          })

        create.push({
          pincode: pin,
          city:pincodeData?.city || null,
          state:pincodeData?.state || null,
          deliveryPartnerId:payload.deliveryPartnerId,
          modeId:payload.modeId,
          zone,type,pickup,cod,abd,
          effectiveFrom:normalizedEffectiveFrom,
          effectiveTo
        })
        createdCount++
        if (lastRow) {
          updatedCount++
        }
        processed++
        if (processed % 100 === 0) {
          await prisma.job.update({where: {id: job.id},
            data: {
              processedItems:processed,
              progress:Math.round((processed / normalizedRows.length) * 100),
              successItems:createdCount + updatedCount
            }})
        }
      }
      const chunkSize =ZONE_IMPORT_RULES.chunkSize
      for (let i = 0; i < create.length;i += chunkSize) {
        await prisma.zone.createMany({
          data:create.slice(i,i + chunkSize),
          skipDuplicates: true
        })
      }
      if (!payload.isIncremental && ZONE_IMPORT_RULES.expireMissingPincodes) {
        await prisma.zone.updateMany({
          where: {
            deliveryPartnerId:payload.deliveryPartnerId,
            modeId:payload.modeId,
            pincode: {
              notIn:Array.from(filePins)
            }
          },
          data: {effectiveTo:new Date()}
        })
      }

      await prisma.job.update({
        where: {id: job.id},
        data: {
          processedItems:processed,
          progress: 100,
          successItems:createdCount + updatedCount,
          failedItems: 0,
          status:"COMPLETED",
          completedAt:new Date(),
          result: {totalRows:normalizedRows.length,inserted:createdCount,
          updated:updatedCount,
          unchanged:unchangedCount
          }
        }
      })

    } catch (error: any) {
      console.log(error)
      await prisma.job.update({
        where: {id: job.id},
        data: {
          status:"FAILED",
          failedItems: 1,
          result: {
            error:error.message
          }
        }
      })
    }
  }