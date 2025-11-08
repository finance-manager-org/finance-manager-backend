import cron from "node-cron";
import prisma from "../config/db";
import { subDays } from "date-fns";

cron.schedule("0 0 * * *", async () => {
    try {
      const deleted = await prisma.userSession.deleteMany({
        where: {
          OR: [
            { lastUsedAt: { lt: subDays(new Date(), 30) } }, // 30 días
            { revoke: true }, // marcadas como revocadas
          ],
        },
      });
  
      console.log(`Limpieza completada: ${deleted.count} sesiones eliminadas`);
    } catch (error) {
      console.error("Error limpiando sesiones:", error);
    }
  });
