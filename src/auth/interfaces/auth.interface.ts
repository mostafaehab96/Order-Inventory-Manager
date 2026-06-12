import { LoginRequestDto, LoginResponseDto } from '../dto/login.dto';

export interface IAuthService {
  login(dto: LoginRequestDto): Promise<LoginResponseDto>;
  refresh(refreshToken: string): Promise<{ accessToken: string }>;
}

export const AUTH_SERVICE_TOKEN = Symbol('IAuthService');
