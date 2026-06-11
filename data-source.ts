import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { databaseConfig } from './src/config/db.config';
config();
const options = databaseConfig();

export const AppDataSource = new DataSource(options);
