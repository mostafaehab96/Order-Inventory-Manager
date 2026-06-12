import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from './user.entity';
import { IUserRepository } from '../../domain/user.repository.interface';
import { User } from '../../domain/user.model';

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly repo: Repository<UserEntity>,
  ) {}

  async save(user: User): Promise<User> {
    const entity = new UserEntity();
    entity.id = user.id;
    entity.username = user.username;
    entity.passwordHash = user.passwordHash;
    await this.repo.save(entity);
    return user;
  }

  async findByUsername(username: string): Promise<User | null> {
    const entity = await this.repo.findOneBy({ username });
    if (!entity) return null;
    return new User(entity.id, entity.username, entity.passwordHash);
  }
}
