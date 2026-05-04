import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { google } from 'googleapis';
import { UserService } from 'src/user/user.service';

@Injectable()
export class AuthService {
  constructor(private readonly userService: UserService) {}
  async googleLogin(googleUser: any) {
    let user = await this.userService.findByGoogleId(googleUser.googleId);

    if (!user) {
      user = await this.userService.create({
        email: googleUser.email,
        name: googleUser.name,
        googleId: googleUser.googleId,
      });
    }

    user.email = googleUser.email;
    user.name = googleUser.name;
    user.googleAccessToken = googleUser.googleAccessToken;
    user.googleExpiresAt = googleUser.googleExpiresIn
      ? new Date(Date.now() + googleUser.googleExpiresIn * 1000)
      : new Date(Date.now() + 3600 * 1000);

    if (googleUser.googleRefreshToken) {
      user.googleRefreshToken = googleUser.googleRefreshToken;
    }

    await this.userService.save(user);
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
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  // sync → refresh token used → new access token generated

  async sync(userId: string) {
    const user = await this.userService.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.googleRefreshToken) {
      throw new UnauthorizedException(
        'Google refresh token not found. Please login/connect Google again with consent.',
      );
    }

    const isExpired =
      !user.googleExpiresAt || user.googleExpiresAt.getTime() <= Date.now();

    if (isExpired) {
      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_CALLBACK_URL,
      );

      oauth2Client.setCredentials({
        refresh_token: user.googleRefreshToken,
      });

      try {
        const { credentials } = await oauth2Client.refreshAccessToken();

        user.googleAccessToken =
          credentials.access_token ?? user.googleAccessToken;

        user.googleExpiresAt = credentials.expiry_date
          ? new Date(credentials.expiry_date)
          : new Date(Date.now() + 3600 * 1000);

        if (credentials.refresh_token) {
          user.googleRefreshToken = credentials.refresh_token;
        }

        await this.userService.save(user);

        return {
          message: 'Google access token refreshed successfully',
          // googleAccessToken: user.googleAccessToken,
          googleExpiresAt: user.googleExpiresAt,
        };
      } catch (error) {
        if (error?.response?.data?.error === 'invalid_grant') {
          user.googleAccessToken = null;
          user.googleRefreshToken = null;
          user.googleExpiresAt = null;

          await this.userService.save(user);

          throw new UnauthorizedException(
            'Google refresh token expired or revoked. Please connect Google again.',
          );
        }

        throw error;
      }
    }

    return {
      message: 'Google access token still valid',
      // googleAccessToken: user.googleAccessToken,
      googleExpiresAt: user.googleExpiresAt,
    };
  }
}
