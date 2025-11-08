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
      include: { transactions: true, goals: true },
    });

    res.json(tags);
  } catch (error) {
    console.error("Error obteniendo TagPockets:", error);
    res.status(500).json({ error: "Error al obtener TagPockets" });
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
