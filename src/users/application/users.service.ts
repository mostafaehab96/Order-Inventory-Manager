import { Injectable, Inject, ConflictException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { User } from '../domain/user.model';
import type { IUserRepository } from '../domain/user.repository.interface';
import { USER_REPOSITORY_TOKEN } from '../domain/user.repository.interface';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
  ) {}

  async createUser(username: string, passwordHash: string): Promise<User> {
    const existing = await this.userRepository.findByUsername(username);
    if (existing) {
      throw new ConflictException('Username already exists');
    }
    const id = randomUUID();
    const user = new User(id, username, passwordHash);
    await this.userRepository.save(user);
    return user;
  }
  findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findByUsername(username);
  }
}
