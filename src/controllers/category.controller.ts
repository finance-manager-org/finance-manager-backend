// src/controllers/category.controller.ts
import { Request, Response } from "express";
import prisma from "../config/db";

/**
 * Crear una categoría
 */
export const createCategory = async (req: Request, res: Response) => {
  try {
    const { tipo, isIncome } = req.body;

    if (!tipo || isIncome === undefined) {
      return res.status(400).json({ error: "Faltan 'tipo' o 'isIncome'" });
    }

    const category = await prisma.category.create({
      data: {
        tipo,
        Isincome: Boolean(isIncome),
      },
    });

    res.status(201).json({ message: "Categoría creada exitosamente", category });
  } catch (error) {
    console.error("Error creando categoría:", error);
    res.status(500).json({ error: "Error al crear categoría" });
  }
};

/**
 * Obtener todas las categorías
 */
export const getCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      include: { accounts: true },
    });

    res.json(categories);
  } catch (error) {
    console.error("Error obteniendo categorías:", error);
    res.status(500).json({ error: "Error al obtener categorías" });
  }
};

/**
 * Obtener categoría por ID
 */
export const getCategoryById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const category = await prisma.category.findUnique({
      where: { id: Number(id) },
      include: { accounts: true },
    });

    if (!category) {
      return res.status(404).json({ error: "Categoría no encontrada" });
    }

    res.json(category);
  } catch (error) {
    console.error("Error obteniendo categoría:", error);
    res.status(500).json({ error: "Error al obtener categoría" });
  }
};

/**
 * Actualizar categoría
 */
export const updateCategory = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { tipo, isIncome } = req.body;
  
      const existing = await prisma.category.findUnique({
        where: { id: Number(id) },
      });
  
      if (!existing) {
        return res.status(404).json({ error: "Categoría no encontrada" });
      }
  
      const updated = await prisma.category.update({
        where: { id: Number(id) },
        data: {
          tipo: tipo ?? existing.tipo,
          Isincome:
            isIncome !== undefined ? Boolean(isIncome) : existing.Isincome,
        },
      });
  
      res.json({ message: "Categoría actualizada", category: updated });
    } catch (error) {
      console.error("Error actualizando categoría:", error);
      res.status(500).json({ error: "Error al actualizar categoría" });
    }
  };
  

/**
 * Eliminar categoría
 */
export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.category.delete({
      where: { id: Number(id) },
    });

    res.json({ message: "Categoría eliminada correctamente" });
  } catch (error) {
    console.error("Error eliminando categoría:", error);
    res.status(500).json({ error: "Error al eliminar categoría" });
  }
};
