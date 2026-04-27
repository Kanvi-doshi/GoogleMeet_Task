import {
  Controller,
  Get,
  Post,
  UseGuards,
  Req,
  Res,
  Body,
  BadRequestException,
  Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guards';
import { AuthService } from './auth.service';
import { GoogleAuthGuard } from '../common/guards/google-auth.guards';
import type { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Req() req, @Res() res: Response) {
    const result = await this.authService.validateGoogleUser(req.user);

    return res.redirect(
      `${process.env.FRONTEND_URL}/success?token=${result.access_token}`,
    );
  }
  @Get('google/connect')
  @UseGuards(JwtAuthGuard, AuthGuard('google'))
  connectGoogle() {}

  @Get('google/connect/callback')
  @UseGuards(AuthGuard('google'))
  async connectCallback(@Req() req, @Res() res: Response) {
    await this.authService.connectGoogle(req.user);

    return res.redirect(`${process.env.FRONTEND_URL}/connected`);
  }

  @Get('success')
  success(@Query('token') token: string) {
    return `Login Success 🎉 `;
  }
}
