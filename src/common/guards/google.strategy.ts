import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor() {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
      responseType: 'code',
      scope: ['openid', 'email', 'profile'],
      // accessType: 'offline',
      // prompt: 'consent',
      // passReqToCallback: true,
      // state:true;
    });
  }
  // mainly for google oauth to get refresh token -- the upper one is not solving it
  authorizationParams(): Record<string, string> {
    return {
      access_type: 'offline',
      prompt: 'consent',
    };
  }

  async validate(
    // req: any,
    accessToken: string,
    refreshToken: string,
    profile: Profile,
    done: Function,
  ) {
    // console.log('hello from auth google',refreshToken);
    const user = {
      email: profile.emails?.[0]?.value,
      name: profile.displayName,
      googleId: profile.id,
      googleAccessToken: accessToken,
      googleRefreshToken: refreshToken,
      googleExpiresAt: new Date(Date.now() + 3600 * 1000),
    };
    // console.log('PROFILE:', profile);
    // console.log('USER RETURNED:', user);
    // console.log('access_token', accessToken);
    // console.log('Google refresh token:', refreshToken);

    done(null, user);
  }
}
