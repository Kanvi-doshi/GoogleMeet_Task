import { Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { User } from 'src/common/entity/user.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}
  async googleLogin(googleUser: any) {
    let user = await this.userRepo.findOne({
      where: { googleId: googleUser.googleId },
    });

    if (!user) {
      user = this.userRepo.create({
        email: googleUser.email,
        name: googleUser.name,
        googleId: googleUser.googleId,
      });
    }

    user.email = googleUser.email;
    user.name = googleUser.name;
    user.googleAccessToken = googleUser.googleAccessToken;
    user.googleExpiresAt = new Date(Date.now() + 3600 * 1000);

    // Important: Google may not send refreshToken every login
    if (googleUser.googleRefreshToken) {
      user.googleRefreshToken = googleUser.googleRefreshToken;
    }

    user = await this.userRepo.save(user);
    // console.log('GOOGLE USER:', googleUser);
    // console.log(user);

    const appAccessToken = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
      expiresIn: '15m',
    });

    const appRefreshToken = jwt.sign(
      { sub: user.id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' },
    );

    return {
      accessToken: appAccessToken,
      refreshToken: appRefreshToken,
      user,
    };
  }

  async sync(userId: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
    });

    if (!user) throw new Error('User not found');

    await this.userRepo.save(user);

    return {
      message: 'Sync working',
      googleAccessToken: user.googleAccessToken,
      googleRefreshToken: user.googleRefreshToken,
      googleExpiresAt: new Date(Date.now() + 3600 * 1000),
    };
  }
}
