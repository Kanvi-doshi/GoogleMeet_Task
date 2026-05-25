import { Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { MeetService } from './meet.service';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guards';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller('meet')
@UseGuards(JwtAuthGuard)
export class MeetController {
  constructor(
    private readonly meetService: MeetService,
  ) {}

  @Post('create')
  createMeet(@Req() req: any) {
    return this.meetService.createMeet(req.user.sub);
  }

  @Get(':spaceId')
  getMeet(@Param('spaceId') spaceId: string, @Req() req: any) {
    return this.meetService.getMeet(`spaces/${spaceId}`, req.user.sub);
  }

}
