
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('argon2', () => ({
  argon2id: 2,
  hash: vi.fn(),
  verify: vi.fn(),
}));

import * as argon2 from 'argon2';

import { Argon2PasswordService } from './argon2-password.service.js';

describe('Argon2PasswordService', () => {
  let service: Argon2PasswordService;

  beforeEach(() => {
    vi.resetAllMocks();

    service = new Argon2PasswordService();
  });

  describe('hash', () => {
    it('should hash a password using Argon2id', async () => {
      const plainText = 'SecurePassword123!';
      const expectedHash = 'generated-password-hash';

      vi.mocked(argon2.hash).mockResolvedValue(expectedHash);

      const result = await service.hash(plainText);

      expect(result).toBe(expectedHash);

      expect(argon2.hash).toHaveBeenCalledWith(plainText, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      });
    });

    it('should propagate hashing errors', async () => {
      const error = new Error('Hashing failed');

      vi.mocked(argon2.hash).mockRejectedValue(error);

      await expect(
        service.hash('SecurePassword123!'),
      ).rejects.toBe(error);
    });
  });

  describe('verify', () => {
    it('should return true when the password is valid', async () => {
      vi.mocked(argon2.verify).mockResolvedValue(true);

      const result = await service.verify(
        'SecurePassword123!',
        'stored-password-hash',
      );

      expect(result).toBe(true);

      expect(argon2.verify).toHaveBeenCalledWith(
        'stored-password-hash',
        'SecurePassword123!',
      );
    });

    it('should return false when the password is incorrect', async () => {
      vi.mocked(argon2.verify).mockResolvedValue(false);

      const result = await service.verify(
        'WrongPassword123!',
        'stored-password-hash',
      );

      expect(result).toBe(false);
    });

    it('should return false when the stored hash is invalid', async () => {
      vi.mocked(argon2.verify).mockRejectedValue(
        new Error('Invalid hash'),
      );

      const result = await service.verify(
        'SecurePassword123!',
        'invalid-hash',
      );

      expect(result).toBe(false);
    });
  });
});
