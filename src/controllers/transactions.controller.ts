import { Request, Response } from "express";
import prisma from "../config/db";

/**
 * Crear una transacción
 */
export const createTransaction = async (req: Request, res: Response) => {
  try {
    const { amount, isIncome, transactionDate, description, tagId } = req.body;

    // Crear la transacción
    const transaction = await prisma.transaction.create({
      data: {
        amount,
        isIncome,
        transactionDate: new Date(transactionDate),
        description,
        tagId,
      },
      include: {
        tag: {
          include: {
            account: true,
          },
        },
      },
    });

    // Actualizar el balance de la cuenta
    const accountId = transaction.tag.accountId;
    const account = await prisma.account.findUnique({
      where: { id: accountId },
    });

    if (account) {
      const newBalance = isIncome
        ? account.money + amount
        : account.money - amount;

      await prisma.account.update({
        where: { id: accountId },
        data: { money: newBalance },
      });
    }

    res.status(201).json({ message: "Transacción creada", transaction });
  } catch (error) {
    console.error("Error creando transacción:", error);
    res.status(500).json({ error: "Error al crear transacción" });
  }
};

/**
 * Obtener todas las transacciones con filtros opcionales
 * Query params: accountId, tagId, isIncome, startDate, endDate
 */
export const getAllTransactions = async (req: Request, res: Response) => {
  try {
    const { accountId, tagId, isIncome, startDate, endDate } = req.query;

    const where: any = {};

    // Filtrar por tag
    if (tagId) {
      where.tagId = Number(tagId);
    }

    // Filtrar por tipo (ingreso/gasto)
    if (isIncome !== undefined) {
      where.isIncome = isIncome === "true";
    }

    // Filtrar por rango de fechas
    if (startDate || endDate) {
      where.transactionDate = {};
      if (startDate) {
        where.transactionDate.gte = new Date(startDate as string);
      }
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        where.transactionDate.lte = end;
      }
    }

    // Filtrar por cuenta (a través del tag)
    if (accountId) {
      where.tag = {
        accountId: Number(accountId),
      };
    }

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        tag: {
          include: {
            account: true,
          },
        },
      },
      orderBy: {
        transactionDate: "desc",
      },
    });

    res.json(transactions);
  } catch (error) {
    console.error("Error obteniendo transacciones:", error);
    res.status(500).json({ error: "Error al obtener transacciones" });
  }
};

/**
 * Obtener una transacción por ID
 */
export const getTransactionById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const transaction = await prisma.transaction.findUnique({
      where: { id: Number(id) },
      include: { tag: true },
    });

    if (!transaction)
      return res.status(404).json({ error: "Transacción no encontrada" });

    res.json(transaction);
  } catch (error) {
    console.error("Error obteniendo transacción:", error);
    res.status(500).json({ error: "Error al obtener transacción" });
  }
};

/**
 * Actualizar una transacción
 */
export const updateTransaction = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { amount, isIncome, transactionDate, description, tagId } = req.body;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const existing = await prisma.transaction.findUnique({
      where: { id: Number(id) },
      include: {
        tag: {
          include: {
            account: true,
          },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({ error: "Transacción no encontrada" });
    }

    const dataToUpdate: any = {};

    if (amount !== undefined) dataToUpdate.amount = amount;
    if (isIncome !== undefined) dataToUpdate.isIncome = isIncome;
    if (transactionDate !== undefined)
      dataToUpdate.transactionDate = new Date(transactionDate);
    if (description !== undefined) dataToUpdate.description = description;
    if (tagId !== undefined) dataToUpdate.tagId = tagId;

    if (Object.keys(dataToUpdate).length === 0) {
      return res
        .status(400)
        .json({ error: "No se enviaron campos para actualizar" });
    }

    // Si se cambia el monto o el tipo, actualizar el balance
    if (amount !== undefined || isIncome !== undefined) {
      const account = existing.tag.account;
      let newBalance = account.money;

      // Revertir la transacción anterior
      newBalance = existing.isIncome
        ? newBalance - existing.amount
        : newBalance + existing.amount;

      // Aplicar la nueva transacción
      const finalIsIncome = isIncome !== undefined ? isIncome : existing.isIncome;
      const finalAmount = amount !== undefined ? amount : existing.amount;

      newBalance = finalIsIncome
        ? newBalance + finalAmount
        : newBalance - finalAmount;

      await prisma.account.update({
        where: { id: account.id },
        data: { money: newBalance },
      });
    }

    const updated = await prisma.transaction.update({
      where: { id: Number(id) },
      data: dataToUpdate,
      include: {
        tag: {
          include: {
            account: true,
          },
        },
      },
    });

    res.json({
      message: "Transacción actualizada correctamente",
      transaction: updated,
    });
  } catch (error) {
    console.error("Error actualizando transacción:", error);
    res.status(500).json({ error: "Error al actualizar la transacción" });
  }
};
  

/**
 * Eliminar una transacción
 */
export const deleteTransaction = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Obtener la transacción antes de eliminarla
    const transaction = await prisma.transaction.findUnique({
      where: { id: Number(id) },
      include: {
        tag: {
          include: {
            account: true,
          },
        },
      },
    });

    if (!transaction) {
      return res.status(404).json({ error: "Transacción no encontrada" });
    }

    // Actualizar el balance de la cuenta (revertir la transacción)
    const account = transaction.tag.account;
    const newBalance = transaction.isIncome
      ? account.money - transaction.amount
      : account.money + transaction.amount;

    await prisma.account.update({
      where: { id: account.id },
      data: { money: newBalance },
    });

    // Eliminar la transacción
    await prisma.transaction.delete({
      where: { id: Number(id) },
    });

    res.json({ message: "Transacción eliminada" });
  } catch (error) {
    console.error("Error eliminando transacción:", error);
    res.status(500).json({ error: "Error al eliminar transacción" });
  }
};

/**
 * Obtener todas las transacciones de un día específico
 */
export const getTransactionsByDate = async (req: Request, res: Response) => {
  try {
    const { date } = req.params;

    if (!date) return res.status(400).json({ error: "Falta el parámetro 'date'" });

    const start = new Date(date);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);

    const transactions = await prisma.transaction.findMany({
      where: {
        transactionDate: {
          gte: start,
          lte: end,
        },
      },
      include: {
        tag: {
          include: {
            account: true,
          },
        },
      },
      orderBy: {
        transactionDate: "desc",
      },
    });

    res.json(transactions);
  } catch (error) {
    console.error("Error obteniendo transacciones por fecha:", error);
    res.status(500).json({ error: "Error al obtener transacciones" });
  }
};

/**
 * Obtener transacciones de tipo ingreso o egreso de un día específico
 */
export const getTransactionsByTypeAndDate = async (
  req: Request,
  res: Response
) => {
  try {
    const { date, type } = req.params;

    if (!date || !type)
      return res
        .status(400)
        .json({ error: "Faltan parámetros 'date' o 'type'" });

    let isIncome: boolean;
    if (type === "income") isIncome = true;
    else if (type === "expense") isIncome = false;
    else
      return res
        .status(400)
        .json({ error: "El parámetro 'type' debe ser 'income' o 'expense'" });

    const start = new Date(date);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);

    const transactions = await prisma.transaction.findMany({
      where: {
        isIncome,
        transactionDate: {
          gte: start,
          lte: end,
        },
      },
      include: {
        tag: {
          include: {
            account: true,
          },
        },
      },
      orderBy: {
        transactionDate: "desc",
      },
    });

    res.json(transactions);
  } catch (error) {
    console.error("Error obteniendo transacciones por tipo y fecha:", error);
    res.status(500).json({ error: "Error al obtener transacciones" });
  }
};
  
