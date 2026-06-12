import { Entity, Column, PrimaryColumn, DeleteDateColumn } from 'typeorm';
import { Expose } from 'class-transformer';

@Entity('products')
export class ProductEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ unique: true })
  sku: string;

  @Column({ length: 200 })
  name: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price: number;

  @Column('int')
  stockQuantity: number;

  @DeleteDateColumn({ select: false })
  deletedAt?: Date;

  @Expose()
  get isDeleted(): boolean {
    return !!this.deletedAt;
  }
}
