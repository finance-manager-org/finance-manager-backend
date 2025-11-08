import { Request, Response } from "express";
import prisma from "../config/db";

/**
 * Crear una transacción
 */
export const createTransaction = async (req: Request, res: Response) => {
  try {
    const { amount, isIncome, transactionDate, description, tagId } = req.body;

    const transaction = await prisma.transaction.create({
      data: {
        amount,
        isIncome,
        transactionDate: new Date(transactionDate),
        description,
        tagId,
      },
    });

    res.status(201).json({ message: "Transacción creada", transaction });
  } catch (error) {
    console.error("Error creando transacción:", error);
    res.status(500).json({ error: "Error al crear transacción" });
  }
};

/**
 * Obtener todas las transacciones
 */
export const getAllTransactions = async (req: Request, res: Response) => {
  try {
    const transactions = await prisma.transaction.findMany({
      include: { tag: true },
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
        return res.status(400).json({ error: "No se enviaron campos para actualizar" });
      }
  
      const updated = await prisma.transaction.update({
        where: { id: Number(id) },
        data: dataToUpdate,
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
    const { date } = req.query;

    if (!date) return res.status(400).json({ error: "Falta el parámetro 'date'" });

    const start = new Date(date as string);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);

    const transactions = await prisma.transaction.findMany({
      where: {
        transactionDate: {
          gte: start,
          lte: end,
        },
      },
      include: { tag: true },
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
export const getTransactionsByTypeAndDate = async (req: Request, res: Response) => {
    try {
      const { date, type } = req.query;
  
      if (!date || !type)
        return res.status(400).json({ error: "Faltan parámetros 'date' o 'type'" });
  
      let isIncome: boolean;
      if (type === "income") isIncome = true;
      else if (type === "expense") isIncome = false;
      else
        return res
          .status(400)
          .json({ error: "El parámetro 'type' debe ser 'income' o 'expense'" });
  
      const start = new Date(date as string);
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
          tag: true, 
        },
      });
  
      res.json(transactions);
    } catch (error) {
      console.error("Error obteniendo transacciones por tipo y fecha:", error);
      res.status(500).json({ error: "Error al obtener transacciones" });
    }
  };
  
