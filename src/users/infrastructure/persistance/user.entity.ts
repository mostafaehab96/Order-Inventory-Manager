import { Entity, Column, PrimaryColumn } from 'typeorm';
@Entity('users')
export class UserEntity {
  @PrimaryColumn('uuid')
  id: string;
  @Column({ unique: true })
  username: string;
  @Column()
  passwordHash: string;
}
