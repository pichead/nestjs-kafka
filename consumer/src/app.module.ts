import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { NotificationModule } from './notification/notification.module';
import { Notification } from './notification/entity/notification.model';

@Module({
  imports: [
    SequelizeModule.forRoot({
      dialect: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASS || 'postgres',
      database: process.env.DB_NAME || 'poc_noti',
      models: [Notification],
      autoLoadModels: true,
      synchronize: true, // Automatically synchronize model schema with Database (creates tables on startup)
    }),
    NotificationModule,
  ],
})
export class AppModule { }
