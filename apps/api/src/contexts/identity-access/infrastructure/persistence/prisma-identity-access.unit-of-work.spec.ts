
import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  sessionRepositoryConstructorMock,
  refreshTokenStoreConstructorMock,
} = vi.hoisted(() => ({
  sessionRepositoryConstructorMock: vi.fn(),
  refreshTokenStoreConstructorMock: vi.fn(),
}));

vi.mock('../repositories/prisma-session-repository.js', () => ({
  PrismaSessionRepository: class {
    constructor(client: unknown) {
      sessionRepositoryConstructorMock(client);
    }
  },
}));

vi.mock('./prisma-refresh-token.store.js', () => ({
  PrismaRefreshTokenStore: class {
    constructor(client: unknown) {
      refreshTokenStoreConstructorMock(client);
    }
  },
}));

import { Prisma } from '../../../../shared/infrastructure/database/generated/prisma/client.js';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { PrismaIdentityAccessUnitOfWork } from './prisma-identity-access.unit-of-work.js';

describe('PrismaIdentityAccessUnitOfWork', () => {
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
  };

  let transactionClient: object;
  let unitOfWork: PrismaIdentityAccessUnitOfWork;

  beforeEach(() => {
    vi.clearAllMocks();

    transactionClient = {};

    prisma = {
      $transaction: vi.fn(),
    };

    unitOfWork = new PrismaIdentityAccessUnitOfWork(
      prisma as unknown as PrismaService,
    );
  });

  it('should execute the operation inside a transaction', async () => {
    prisma.$transaction.mockImplementation(
      async (callback) => callback(transactionClient),
    );

    const operation = vi.fn().mockResolvedValue('success');

    const result = await unitOfWork.execute(operation);

    expect(result).toBe('success');
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(operation).toHaveBeenCalledOnce();
  });

  it('should create both dependencies using the same transaction client', async () => {
    prisma.$transaction.mockImplementation(
      async (callback) => callback(transactionClient),
    );

    await unitOfWork.execute(async () => undefined);

    expect(sessionRepositoryConstructorMock).toHaveBeenCalledWith(
      transactionClient,
    );

    expect(refreshTokenStoreConstructorMock).toHaveBeenCalledWith(
      transactionClient,
    );
  });

  it('should use Serializable isolation level', async () => {
    prisma.$transaction.mockImplementation(
      async (callback) => callback(transactionClient),
    );

    await unitOfWork.execute(async () => undefined);

    expect(prisma.$transaction).toHaveBeenCalledWith(
      expect.any(Function),
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  });

  it('should propagate operation errors', async () => {
    prisma.$transaction.mockImplementation(
      async (callback) => callback(transactionClient),
    );

    const error = new Error('Transaction failed');

    await expect(
      unitOfWork.execute(async () => {
        throw error;
      }),
    ).rejects.toBe(error);
  });

  it('should expose both dependencies to the operation', async () => {
    prisma.$transaction.mockImplementation(
      async (callback) => callback(transactionClient),
    );

    await unitOfWork.execute(async (transaction) => {
      expect(transaction.sessions).toBeDefined();
      expect(transaction.refreshTokens).toBeDefined();
    });
  });
});
