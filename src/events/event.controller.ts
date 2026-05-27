import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { MeetEventsService } from './event.service';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Meet Events')
@Controller('meet-events')
export class MeetEventsController {
  constructor(private readonly meetEventsService: MeetEventsService) {}

  @Post('webhook')
  async handleWebhook(@Body() body: any) {
    // console.log('RAW BODY:', body);

    return this.meetEventsService.savePubSubEvent(body);
  }

  @Get()
  async listEvents() {
    return this.meetEventsService.listEvents();
  }

  @Get('spaces/:spaceId/participants')
  async getParticipantSummary(@Param('spaceId') spaceId: string) {
    return this.meetEventsService.getParticipantSummary(`spaces/${spaceId}`);
  }
}
