import { JwtService } from '@nestjs/jwt';
import { Injectable } from '@nestjs/common';

import { AccessTokenClaims, AccessTokenIssuer, } from '../../application/contracts/access-token-issue.js';

@Injectable()
export class JwtAccessTokenIssuer implements AccessTokenIssuer {
    
  constructor(
    private readonly jwtService: JwtService,
  ) {}

  async issue(claims: AccessTokenClaims): Promise<string> {
    return this.jwtService.signAsync({
      sub: claims.userId,
      sid: claims.sessionId,
      role: claims.role,
    });
  }
}
