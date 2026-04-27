import { Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import { User } from 'src/common/entity/user.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}
  async validateGoogleUser(user: any) {
    let existingUser = await this.userRepo.findOne({
      where: { googleId: user.googleId },
    });
    let hashedRefreshToken = existingUser?.refreshToken;

    if (user.refreshToken) {
      hashedRefreshToken = await bcrypt.hash(user.refreshToken, 10);
    }

    if (!existingUser) {
      existingUser = this.userRepo.create({
        email: user.email,
        name: user.name,
        googleId: user.googleId,
        refreshToken: hashedRefreshToken,
      });
    } else {
      existingUser.refreshToken = hashedRefreshToken;
    }
    await this.userRepo.save(existingUser);

    const payload = { email: user.email, sub: user.googleId };
    const access_token = jwt.sign(payload, 'SECRET_KEY');

    return {
      user: existingUser,
      access_token,
    };
  }
  async connectGoogle(googleUser: any) {
    const user = await this.userRepo.findOne({
      where: { email: googleUser.email },
    });

    user.googleId = googleUser.googleId;

    await this.userRepo.save(user);

    return { message: 'Google account linked' };
  }
}

// import {
//   Injectable,
//   UnauthorizedException,
//   BadRequestException,
// } from '@nestjs/common';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { JwtService } from '@nestjs/jwt';
// import { User } from '../common/entity/user.entity';
// import { RefreshToken } from '../common/entity/refreshToken.entity';
// import * as crypto from 'crypto';

// @Injectable()
// export class AuthService {
//   constructor(
//     @InjectRepository(User)
//     private userRepo: Repository<User>,
//     @InjectRepository(RefreshToken)
//     private refreshTokenRepo: Repository<RefreshToken>,
//     private jwtService: JwtService,
//   ) {}

//   async validateGoogleUser(profile: any): Promise<User> {
//     const { email, firstName, lastName } = profile;

//     let user = await this.userRepo.findOne({
//       where: [{ email }, { providerId: googleId }],
//     });

//     if (!user) {
//       user = this.userRepo.create({
//         email,
//         firstName,
//         lastName,
//       });

//       await this.userRepo.save(user);
//     }

//     return user;
//   }

//   async connectGoogle(userId: string, profile: any) {
//     const user = await this.userRepo.findOne({ where: { id: userId } });

//     if (!user) {
//       throw new UnauthorizedException('User not found');
//     }

//     user.provider = 'google' as any;
//     user.providerId = profile.googleId;
//     user.email = profile.email;

//     await this.userRepo.save(user);
//     return user;
//   }

//   async generateJwt(user: User): Promise<string> {
//     const payload = {
//       sub: user.id,
//       email: user.email,
//     };

//     return this.jwtService.sign(payload);
//   }

//   async generateRefreshToken(
//     userId: string,
//     deviceId?: string,
//     ipAddress?: string,
//     userAgent?: string,
//   ): Promise<string> {
//     const token = crypto.randomBytes(32).toString('hex');
//     const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

//     const expiresAt = new Date();
//     expiresAt.setDate(expiresAt.getDate() + 7);

//     const refreshToken = this.refreshTokenRepo.create({
//       userId,
//       tokenHash,
//       deviceId,
//       ipAddress,
//       userAgent,
//       expiresAt,
//     });

//     await this.refreshTokenRepo.save(refreshToken);
//     return token;
//   }

//   async refreshAccessToken(refreshToken: string): Promise<string> {
//     const tokenHash = crypto
//       .createHash('sha256')
//       .update(refreshToken)
//       .digest('hex');

//     const storedToken = await this.refreshTokenRepo.findOne({
//       where: { tokenHash },
//       relations: ['user'],
//     });

//     if (
//       !storedToken ||
//       storedToken.revokedAt ||
//       storedToken.expiresAt < new Date()
//     ) {
//       throw new UnauthorizedException('Invalid or expired refresh token');
//     }

//     const user = storedToken.user;
//     return this.generateJwt(user);
//   }

//   //   async revokeRefreshToken(refreshToken: string): Promise<void> {
//   //     const tokenHash = crypto
//   //       .createHash('sha256')
//   //       .update(refreshToken)
//   //       .digest('hex');

//   //     const storedToken = await this.refreshTokenRepo.findOne({
//   //       where: { tokenHash },
//   //     });

//   //     if (!storedToken) {
//   //       throw new UnauthorizedException('Token not found');
//   //     }

//   //     storedToken.revokedAt = new Date();
//   //     await this.refreshTokenRepo.save(storedToken);
//   //   }

//   //   async revokeAllUserTokens(userId: string): Promise<void> {
//   //     await this.refreshTokenRepo.update(
//   //       { userId, revokedAt: null },
//   //       { revokedAt: new Date() },
//   //     );
//   //   }

//   //   async getUserById(userId: string): Promise<User> {
//   //     const user = await this.userRepo.findOne({ where: { id: userId } });

//   //     if (!user) {
//   //       throw new UnauthorizedException('User not found');
//   //     }

//   //     return user;
//   //   }
// }
