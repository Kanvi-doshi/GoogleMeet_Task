import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { GoogleStrategy } from '../common/guards/google.strategy';
import { AuthService } from './auth.service';
import { User } from 'src/common/entity/user.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    PassportModule.register({ session: false }),
  ],
  controllers: [AuthController],
  providers: [GoogleStrategy, AuthService],
  exports: [AuthService],
})
export class AuthModule {}
// import { JwtModule } from '@nestjs/jwt';
// import { ConfigService } from '@nestjs/config';
// import { Module } from '@nestjs/common';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { User } from '../common/entity/user.entity';
// import { RefreshToken } from '../common/entity/refreshToken.entity';
// import { AuthController } from './auth.controller';
// import { AuthService } from './auth.service';
// import { JwtStrategy } from '../common/guards/jwt.strategy';
// import { GoogleStrategy } from './google.strategy';
// import { JwtAuthGuard } from '../common/guards/jwt-auth.guards';

// @Module({
//   imports: [
//     TypeOrmModule.forFeature([User, RefreshToken]),
//     JwtModule.registerAsync({
//       inject: [ConfigService],
//       useFactory: (config: ConfigService) => ({
//         secret: config.get<string>('JWT_SECRET'),
//         signOptions: {
//           expiresIn: config.get<string>('JWT_EXPIRES_IN') || '30d',
//         },
//       }),
//     }),
//   ],
//   controllers: [AuthController],
//   providers: [AuthService, JwtStrategy, GoogleStrategy, JwtAuthGuard],
//   exports: [AuthService],
// })
// export class AuthModule {}
