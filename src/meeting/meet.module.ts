import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MeetController } from './meet.controller';
import { MeetService } from './meet.service';
import { Meeting } from 'src/common/entity/meet.entity';
import { MeetEvent } from 'src/common/entity/event.entity';
import { MeetParticipant } from 'src/common/entity/meet-participant.entity';
import { MeetEventsController } from 'src/events/event.controller';
import { MeetEventsService } from 'src/events/event.service';

@Module({
  imports: [TypeOrmModule.forFeature([Meeting, MeetEvent, MeetParticipant])],
  controllers: [MeetController, MeetEventsController],
  providers: [MeetService, MeetEventsService],
})
export class MeetModule {}
