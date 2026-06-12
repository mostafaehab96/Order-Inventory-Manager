import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from './infrastructure/persistance/user.entity';
import { UserRepository } from './infrastructure/persistance/users.repository';
import { USER_REPOSITORY_TOKEN } from './domain/user.repository.interface';
import { UsersService } from './application/users.service';
@Module({
  imports: [TypeOrmModule.forFeature([UserEntity])],
  providers: [
    {
      provide: USER_REPOSITORY_TOKEN,
      useClass: UserRepository,
    },
    UsersService,
  ],
  exports: [UsersService],
})
export class UsersModule {}
