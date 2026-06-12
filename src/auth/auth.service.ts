import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { IAuthService } from './interfaces/auth.interface';
import { LoginRequestDto, LoginResponseDto } from './dto/login.dto';
import { TokenPayload } from './interfaces/token-payload.interface';

@Injectable()
export class AuthService implements IAuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginRequestDto): Promise<LoginResponseDto> {
    const validUsername =
      this.configService.getOrThrow<string>('AUTH_USERNAME');
    const validPassword =
      this.configService.getOrThrow<string>('AUTH_PASSWORD');

    if (dto.username !== validUsername || dto.password !== validPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: TokenPayload = {
      username: dto.username,
      sub: 'single-user-id',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.getOrThrow<string>(
          'JWT_ACCESS_EXPIRATION',
        ) as unknown as number,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.getOrThrow<string>(
          'JWT_REFRESH_EXPIRATION',
        ) as unknown as number,
      }),
    ]);

    return { accessToken, refreshToken };
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = await this.jwtService.verifyAsync<TokenPayload>(
        refreshToken,
        {
          secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        },
      );

      const newPayload: TokenPayload = {
        username: payload.username,
        sub: payload.sub,
      };
      const accessToken = await this.jwtService.signAsync(newPayload, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.getOrThrow<string>(
          'JWT_ACCESS_EXPIRATION',
        ) as unknown as number,
      });

      return { accessToken };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
}
