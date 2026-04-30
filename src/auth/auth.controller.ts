import {
  Controller,
  Get,
  UseGuards,
  Req,
  Res,
  Post,
  Body,
  Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guards';
import { AuthService } from './auth.service';
import type { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin() {}

  @Post('sync')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async sync(@Req() req) {
    return this.authService.sync(req.user.sub);
  }
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Req() req, @Res() res: Response) {
    const result = await this.authService.googleLogin(req.user);

    return res.redirect(
      `${process.env.FRONTEND_URL}/success/?token=${result.accessToken}&refreshToken=${result.refreshToken ?? ''}`,
    );
  }
  @Get('success')
  success(@Query('token') token: string) {
    return `Login Success 🎉 `;
  }
  // eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4NGQwODI0Yi1hZjdkLTRkZWUtYjFiNi1jMGNhNDc2MDJjYzQiLCJpYXQiOjE3Nzc1MzMyNTAsImV4cCI6MTc3NzUzNDE1MH0.Y53xAMrLhDAaiMl9JhXvgqD8sU0ebyzSmjunRscCcas
}
