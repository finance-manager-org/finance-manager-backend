// src/controllers/tagPocket.controller.ts
import { Request, Response } from "express";
import prisma from "../config/db";

/**
 * Crear un TagPocket
 */
export const createTagPocket = async (req: Request, res: Response) => {
  try {
    const { name, description, accountId } = req.body;

    if (!accountId || !name) {
      return res.status(400).json({ error: "Faltan accountId o name" });
    }

    const tag = await prisma.tagPocket.create({
      data: {
        name,
        description,
        accountId,
      },
    });

    res.status(201).json({ message: "TagPocket creado", tag });
  } catch (error) {
    console.error("Error creando TagPocket:", error);
    res.status(500).json({ error: "Error al crear TagPocket" });
  }
};

/**
 * Obtener todos los TagPockets de una cuenta
 */
export const getTagsByAccount = async (req: Request, res: Response) => {
  try {
    const { accountId } = req.params;

    const tags = await prisma.tagPocket.findMany({
      where: { accountId: Number(accountId) },
      include: { 
        transactions: {
          orderBy: { transactionDate: 'desc' },
          take: 5
        },
      },
    });

    res.json(tags);
  } catch (error) {
    console.error("Error obteniendo TagPockets:", error);
    res.status(500).json({ error: "Error al obtener TagPockets" });
  }
};

/**
 * Obtener todos los TagPockets del usuario (todas las cuentas)
 */
export const getAllUserTags = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    // Obtener todas las cuentas del usuario
    const accounts = await prisma.account.findMany({
      where: { userId },
      select: { id: true },
    });

    const accountIds = accounts.map((acc) => acc.id);

    // Obtener todas las tags de esas cuentas
    const tags = await prisma.tagPocket.findMany({
      where: { accountId: { in: accountIds } },
      include: {
        account: {
          select: {
            id: true,
            name: true,
          },
        },
        transactions: {
          select: {
            id: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json(tags);
  } catch (error) {
    console.error("Error obteniendo todas las tags del usuario:", error);
    res.status(500).json({ error: "Error al obtener tags" });
  }
};

/**
 * Actualizar un TagPocket
 */
export const updateTagPocket = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, description } = req.body;
  
      // Buscar el tag actual
      const existing = await prisma.tagPocket.findUnique({
        where: { id: Number(id) },
      });
  
      if (!existing) {
        return res.status(404).json({ error: "TagPocket no encontrado" });
      }
  
      const updated = await prisma.tagPocket.update({
        where: { id: Number(id) },
        data: {
          name: name ?? existing.name,
          description: description ?? existing.description,
        },
      });
  
      res.json({ message: "TagPocket actualizado", tag: updated });
    } catch (error) {
      console.error("Error actualizando TagPocket:", error);
      res.status(500).json({ error: "Error al actualizar TagPocket" });
    }
  };
  

/**
 * Eliminar un TagPocket
 */
export const deleteTagPocket = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.tagPocket.delete({ where: { id: Number(id) } });
    res.json({ message: "TagPocket eliminado" });
  } catch (error) {
    console.error("Error eliminando TagPocket:", error);
    res.status(500).json({ error: "Error al eliminar TagPocket" });
  }
};
