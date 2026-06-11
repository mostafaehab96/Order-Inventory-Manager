import { registerAs } from '@nestjs/config';
import { DataSourceOptions } from 'typeorm';


export const databaseConfig =  registerAs('database', (): DataSourceOptions => {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    type: 'postgres',
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    synchronize: !isProduction,
    logging: !isProduction,
    entities: [isProduction ? 'dist/**/*.entity.js' : 'src/**/*.entity.ts'],
    migrations: [
      isProduction
        ? 'dist/database/migrations/*.js'
        : 'src/database/migrations/*.ts',
    ],
  };
});
