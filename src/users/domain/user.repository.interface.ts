import { User } from './user.model';

export interface IUserRepository {
  save(user: User): Promise<User>;
  findByUsername(username: string): Promise<User | null>;
}

export const USER_REPOSITORY_TOKEN = Symbol('IUserRepository');
