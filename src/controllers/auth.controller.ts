import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../config/db";
import { UserCreateInput, UserResponse } from "../types";
import sendEmail from "../utils/sendEmail";
import { generateAccessToken, generateRefreshToken } from "../middlewares/auth.middleware";

const JWT_SECRET = process.env.JWT_SECRET as string;
const SALT_ROUNDS = 10;

// Función para excluir campos sensibles
const excludePassword = (user: any): UserResponse => {
  const { contraseña, ...userWithoutPassword } = user;
  return userWithoutPassword;
};

export const refreshToken = async (req: Request, res: Response) => {

  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) return res.status(401).json({ error: "Missing refresh token" });

  // 1. Verifica que el token exista en la DB
  const session = await prisma.userSession.findUnique({
    where: { refreshToken },
    include: { user: true },
  });

  if (!session) return res.status(403).json({ error: "Invalid session" });

  if (session.revoke) return res.status(403).json({error: "Invalid session"});

  // 2. Verifica que el refresh token sea válido
  try {
    jwt.verify(refreshToken, process.env.REFRESH_SECRET as string);
  } catch {
    return res.status(403).json({ error: "Invalid refresh token" });
  }

  // 3. Genera un nuevo access token
  const newAccessToken = generateAccessToken(session.user.id, session.user.email);

  res.cookie("accessToken", newAccessToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
  });

  res.json({ message: "Token refreshed" });
}

export const signup = async (req: Request, res: Response) => {
  try {
    const { nickname, email, password } =
      req.body;

    // Verificar si el usuario ya existe
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res
        .status(400)
        .json({ error: "El correo electrónico ya está registrado" });
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Crear nuevo usuario
    const newUser = await prisma.user.create({
      data: {
        email: email,
        password: hashedPassword,
        nickname: nickname,
      },
    });

    res.status(201).json({
      message: "Usuario registrado exitosamente",
      user: excludePassword(newUser),
    });
  } catch (error) {
    console.error("Error en signup:", error);
    res.status(500).json({ error: "Error al registrar usuario" });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    let { deviceId } = req.cookies; 

    const user = await prisma.user.findUnique({
      where: { email: email },
    });

    if (!user) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const accessToken = generateAccessToken(user.id, user.email);
    const refreshToken = generateRefreshToken(user.id);

    if (!deviceId) {
      deviceId = crypto.randomUUID();
    }

    const existingSession = await prisma.userSession.findUnique({
      where: {
        userId_deviceId: { userId: user.id, deviceId },
      },
    });

    if (existingSession) {
      await prisma.userSession.update({
        where: { userId_deviceId: { userId: user.id, deviceId } },
        data: {
          refreshToken,
          lastUsedAt: new Date(),
          userAgent: req.headers["user-agent"] || "Unknown",
          ip: req.ip || "unknown",
        },
      });
    } else {
      await prisma.userSession.create({
        data: {
          tokenId: crypto.randomUUID(),
          refreshToken,
          deviceId,
          userAgent: req.headers["user-agent"] || "Unknown",
          ip: req.ip || "unknown",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 días
          userId: user.id,
        },
      });
    }

    res.cookie("AccessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 24 * 60 * 60 * 1000, // 1 día
    });

    res.cookie("RefreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 días
    });

    res.cookie("deviceId", deviceId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 365 * 24 * 60 * 60 * 1000, // 1 año (identifica dispositivo)
    });

    return res.status(200).json({
      message: "Inicio de sesión exitoso",
      user: excludePassword(user),
    });

  } catch (error) {
    console.error("Error en login:", error);
    return res.status(500).json({ error: "Error al iniciar sesión" });
  }
};

export const allLogout = (req: Request, res: Response) => {

  prisma.userSession.deleteMany({
    where: {refreshToken: req.cookies.RefreshToken}
  });

  res.clearCookie("AccessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  res.clearCookie("RefreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });
  res.json({ message: "Sesión cerrada exitosamente" });

};

export const logout = (req: Request, res: Response) => {

  prisma.userSession.update({ 
    where: { refreshToken: req.cookies.RefreshToken },
    data:{
      revoke: true,
    }
  });

  res.clearCookie("AccessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  res.clearCookie("RefreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });
  res.json({ message: "Sesión cerrada exitosamente" });
};

export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.json({ user: excludePassword(user) });
  } catch (error) {
    console.error("Error en getProfile:", error);
    res.status(500).json({ error: "Error al obtener perfil" });
  }
};

import crypto from "crypto";

export const recoverPass = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "El email es requerido" });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    // Siempre devolver mensaje genérico (para evitar enumeración)
    if (!user) {
      return res.status(202).json({
        message: "Si el correo es válido, recibirá instrucciones",
      });
    }

    // Generar token único de recuperación (válido 1 hora)
    const token = generateAccessToken(user.id,user.email);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    // Guardar el token en la BD (invalida otros anteriores)
    await prisma.passwordReset.create({
      data: {
        token,
        userId: user.id,
        expiresAt,
      },
    });

    // URL del frontend
    const frontendUrl =
      process.env.NODE_ENV === "production"
        ? process.env.FRONTEND_URL_PROD
        : process.env.FRONTEND_URL_DEV;

    const resetUrl = `${frontendUrl}/restablecer?token=${token}`;

    // Enviar correo
    await sendEmail(
      user.email,
      "Restablecer contraseña",
      `Haz clic en este enlace para restablecer tu contraseña (válido por 1 hora): ${resetUrl}`
    );

    return res.status(200).json({
      message: "Revisa tu correo para continuar",
    });
  } catch (error) {
    console.error("Error en recoverPass:", error);
    return res.status(500).json({
      message: "Inténtalo de nuevo más tarde",
    });
  }
};


export const resetPass = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    // Validación de campos
    if (!password || !confirmPassword) {
      return res.status(400).json({
        error: "La contraseña y confirmación son requeridas",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        message: "Las contraseñas no coinciden",
      });
    }

    // Validación de fortaleza de contraseña
    const regex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#.])[A-Za-z\d@$!%*?&#.]{8,}$/;
    if (!regex.test(password)) {
      return res.status(400).json({
        message:
          "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial",
      });
    }

    const resetRecord = await prisma.passwordReset.findUnique({
      where: { token },
      include: { user: true },
    });

    if (
      !resetRecord ||
      resetRecord.used ||
      resetRecord.expiresAt < new Date()
    ) {
      return res.status(400).json({
        message: "Token inválido o expirado",
      });
    }

    // Hashear la nueva contraseña
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Actualizar la contraseña del usuario
    await prisma.user.update({
      where: { id: resetRecord.userId },
      data: { password: hashedPassword },
    });

    // Marcar el token como usado
    await prisma.passwordReset.update({
      where: { id: resetRecord.id },
      data: { used: true },
    });

    return res.status(200).json({
      message: "Contraseña actualizada correctamente",
    });
  } catch (error) {
    console.error("Error en resetPass:", error);
    return res.status(500).json({
      message: "Inténtalo de nuevo más tarde",
    });
  }
};