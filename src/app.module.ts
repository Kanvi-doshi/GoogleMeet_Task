import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ConfigModule } from '@nestjs/config';

import { AuthModule } from './auth/auth.module';
import { AppService } from './app.service';
import { DatabaseModule } from './common/Database/databaseModule';
import { UserModule } from './user/user.module';
import { MeetModule } from './meeting/meet.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    AuthModule,
    UserModule,
    MeetModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
