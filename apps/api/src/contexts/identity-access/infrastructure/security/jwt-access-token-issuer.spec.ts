import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JwtService } from '@nestjs/jwt';

import { JwtAccessTokenIssuer } from './jwt-access-token-issuer.js';

describe('JwtAccessTokenIssuer', () => {
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
  };

  let issuer: JwtAccessTokenIssuer;

  beforeEach(() => {
    vi.clearAllMocks();

    jwtService = {
      signAsync: vi.fn(),
    };

    issuer = new JwtAccessTokenIssuer(
      jwtService as unknown as JwtService,
    );
  });

  it('should generate a JWT with the expected claims', async () => {
    const claims = {
      userId: 'user-123',
      sessionId: 'session-456',
      role: 'USER' as const,
    };

    const expectedToken = 'signed-access-token';

    jwtService.signAsync.mockResolvedValue(expectedToken);

    const result = await issuer.issue(claims);

    expect(result).toBe(expectedToken);

    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: claims.userId,
      sid: claims.sessionId,
      role: claims.role,
    });
  });

  it('should preserve the ADMIN role', async () => {
    const claims = {
      userId: 'user-123',
      sessionId: 'session-456',
      role: 'ADMIN' as const,
    };

    jwtService.signAsync.mockResolvedValue('signed-access-token');

    await issuer.issue(claims);

    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: claims.userId,
      sid: claims.sessionId,
      role: 'ADMIN',
    });
  });

  it('should propagate JWT signing errors', async () => {
    const error = new Error('JWT signing failed');

    jwtService.signAsync.mockRejectedValue(error);

    await expect(
      issuer.issue({
        userId: 'user-123',
        sessionId: 'session-456',
        role: 'USER',
      }),
    ).rejects.toBe(error);
  });
});
