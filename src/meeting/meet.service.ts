import { Injectable, UnauthorizedException } from '@nestjs/common';
import axios from 'axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Meeting } from 'src/common/entity/meet.entity';
import { UserService } from 'src/user/user.service';
import { MeetEventsService } from 'src/events/event.service';

@Injectable()
export class MeetService {
  constructor(
    @InjectRepository(Meeting)
    private readonly meetingRepo: Repository<Meeting>,
    private readonly userService: UserService,
    private readonly meetEventsService: MeetEventsService,
  ) {}

  async createMeet(userId: string) {
    const user = await this.userService.findById(userId);

    if (!user.googleAccessToken) {
      throw new UnauthorizedException('Google account is not connected.');
    }

    const response = await axios.post(
      'https://meet.googleapis.com/v2/spaces',
      {},
      {
        headers: {
          Authorization: `Bearer ${user.googleAccessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );

    const meeting = this.meetingRepo.create({
      spaceName: response.data.name,
      meetingUri: response.data.meetingUri,
      meetingCode: response.data.meetingCode,
      createdByUserId: user.id,
    });
    await this.meetingRepo.save(meeting);

    const subscription = await this.meetEventsService.createSubscription(
      user.googleAccessToken,
      response.data.name,
    );

    return {
      message: 'Google Meet created successfully',
      meeting,
      subscription,
    };
  }

  async getMeet(spaceName: string, userId: string) {
    const user = await this.userService.findById(userId);
    const response = await axios.get(
      `https://meet.googleapis.com/v2/${spaceName}`,
      {
        headers: {
          Authorization: `Bearer ${user.googleAccessToken}`,
        },
      },
    );
    return response.data;
  }
}

