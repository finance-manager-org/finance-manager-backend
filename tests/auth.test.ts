import { signup, login } from '../src/controllers/auth.controller';
import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../src/config/db'; // ajusta la ruta si hace falta

// 🟣 Mock de JWT
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(() => 'fakeAccessToken'),
  verify: jest.fn(() => ({ id: 1 })),
}));

// Mock de bcrypt (solo comportamientos que necesitamos)
jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashedPassword'),
  compare: jest.fn().mockResolvedValue(true),
}));

// NOTA: hacemos mock parcial de prisma exportado.
// Dependiendo de cómo exportes prisma, esto puede necesitar ajuste.
jest.mock('../src/config/db', () => ({
    __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    userSession: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    passwordReset: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    account: {
      deleteMany: jest.fn(),
    },
  },
}));

// Helper para simular req/res de express sin pelear con los tipos
const mockResponse = () => {
  const res: Partial<Response> = {};
  (res.status as any) = jest.fn().mockReturnThis();
  (res.json as any) = jest.fn().mockReturnThis();
  (res.cookie as any) = jest.fn().mockReturnThis();
  (res.clearCookie as any) = jest.fn().mockReturnThis();
  return res as Response;
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Auth controllers (unit)', () => {
  describe('signup', () => {
    it('registra un nuevo usuario cuando el email no existe', async () => {
      const req = {
        body: {
          nickname: 'testuser',
          email: 'test@example.com',
          password: 'MyP4ss!',
        },
      } as unknown as Request;

      const res = mockResponse();

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mockedPrisma: any = prisma as any;

      // findUnique -> no existe
      mockedPrisma.user.findUnique.mockResolvedValue(null);

      // create -> devuelve usuario (simula lo que prisma retorna)
      mockedPrisma.user.create.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        nickname: 'testuser',
        password: 'hashedPassword',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await signup(req, res);

      expect(mockedPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });
      expect(mockedPrisma.user.create).toHaveBeenCalled();
      expect((res.status as jest.Mock).mock.calls[0][0]).toBe(201);
      expect((res.json as jest.Mock).mock.calls.length).toBeGreaterThan(0);
    });

    it('devuelve 400 si el correo ya está registrado', async () => {
      const req = {
        body: {
          nickname: 'testuser',
          email: 'used@example.com',
          password: 'whatever',
        },
      } as unknown as Request;

      const res = mockResponse();
      const mockedPrisma: any = prisma as any;

      mockedPrisma.user.findUnique.mockResolvedValue({
        id: 2,
        email: 'used@example.com',
        password: 'hashed',
      });

      await signup(req, res);

      expect((res.status as jest.Mock).mock.calls[0][0]).toBe(400);
      const jsonArg = (res.json as jest.Mock).mock.calls[0][0];
      expect(jsonArg).toHaveProperty('error');
    });
  });

  describe('login', () => {
    it('inicia sesión correctamente y crea/actualiza sesión', async () => {
      const req = {
        body: {
          email: 'test@example.com',
          password: 'MyP4ss!',
        },
        cookies: {},
        headers: {},
        ip: '127.0.0.1',
      } as unknown as Request;

      const res = mockResponse();
      const mockedPrisma: any = prisma as any;
      const bcryptMock: any = bcrypt as any;

      mockedPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        password: 'hashedPasswordFromDB',
        nickname: 'nick',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      
      // bcrypt.compare debe resolverse a true (el mock global lo hace),
      // si necesitas que falle, overridea aquí: bcryptMock.compare.mockResolvedValue(false)

      // Simula que no existe sesión previa
      mockedPrisma.userSession.findUnique.mockResolvedValue(null);
      mockedPrisma.userSession.create.mockResolvedValue({
        tokenId: 'tokenid',
        refreshToken: 'refresh-token',
        deviceId: 'device-id',
        userAgent: 'ua',
        ip: '127.0.0.1',
        expiresAt: new Date(),
        userId: 1,
      });

      await login(req, res);

      expect(mockedPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });

      // Verifica que se hayan intentado crear cookies de tokens
      expect((res.cookie as jest.Mock).mock.calls.length).toBeGreaterThanOrEqual(2);
      expect((res.status as jest.Mock).mock.calls[0][0]).toBe(200);
      const jsonArg = (res.json as jest.Mock).mock.calls[0][0];
      expect(jsonArg).toHaveProperty('message');
      expect(jsonArg).toHaveProperty('user');
    });

    it('devuelve 401 si usuario no existe', async () => {
      const req = {
        body: { email: 'no@existe.com', password: 'x' },
        cookies: {},
      } as unknown as Request;

      const res = mockResponse();
      const mockedPrisma: any = prisma as any;

      mockedPrisma.user.findUnique.mockResolvedValue(null);

      await login(req, res);

      expect((res.status as jest.Mock).mock.calls[0][0]).toBe(401);
      const jsonArg = (res.json as jest.Mock).mock.calls[0][0];
      expect(jsonArg).toHaveProperty('error');
    });

    it('devuelve 401 si contraseña inválida', async () => {
      const req = {
        body: { email: 'test@example.com', password: 'badpass' },
        cookies: {},
      } as unknown as Request;

      const res = mockResponse();
      const mockedPrisma: any = prisma as any;
      const bcryptMock: any = bcrypt as any;

      mockedPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        password: 'hashedPasswordFromDB',
      });

      // override para simular contraseña inválida
      bcryptMock.compare.mockResolvedValue(false);

      await login(req, res);

      expect((res.status as jest.Mock).mock.calls[0][0]).toBe(401);
      const jsonArg = (res.json as jest.Mock).mock.calls[0][0];
      expect(jsonArg).toHaveProperty('error');
    });
  });
});
