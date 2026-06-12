import { LoginRequestDto, LoginResponseDto } from '../dto/login.dto';
import { RegisterRequestDto } from '../dto/register.dto';
import { RegisterResponseDto } from '../dto/register.dto';

export interface IAuthService {
  login(dto: LoginRequestDto): Promise<LoginResponseDto>;
  refresh(refreshToken: string): Promise<{ accessToken: string }>;
  register(dto: RegisterRequestDto): Promise<RegisterResponseDto>;
}

export const AUTH_SERVICE_TOKEN = Symbol('IAuthService');
