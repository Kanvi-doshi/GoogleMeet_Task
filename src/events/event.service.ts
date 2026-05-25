import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { google } from 'googleapis';
import { MeetEvent } from 'src/common/entity/event.entity';
import { Repository } from 'typeorm';

@Injectable()
export class MeetEventsService {
  constructor(
    @InjectRepository(MeetEvent)
    private readonly meetEventRepo: Repository<MeetEvent>,
  ) {}
  async savePubSubEvent(body: any) {
    // console.log('body in service', body);

    // console.log('RAW WEBHOOK BODY:', JSON.stringify(body, null, 2));

    if (!body?.message?.data) {
      console.log('No Pub/Sub message data received');
      return { received: false };
    }

    const attributes = body.message.attributes || {};
    const decoded = Buffer.from(body.message.data, 'base64').toString('utf-8');
    const event = JSON.parse(decoded);

    // console.log('DECODED MEET EVENT:', JSON.stringify(event, null, 2));
    // console.log('PUB/SUB ATTRIBUTES:', JSON.stringify(attributes, null, 2));

    const eventType =
      attributes['ce-type'] ||
      attributes.eventType ||
      attributes.type ||
      event.eventType ||
      event.type ||
      null;

    const resourceName =
      attributes['ce-subject'] ||
      event.resourceName ||
      event.name ||
      event.resource?.name ||
      null;

    switch (eventType) {
      case 'google.workspace.meet.conference.v2.started':
        console.log('✅ MEETING STARTED');
        break;

      case 'google.workspace.meet.conference.v2.ended':
        console.log('🔴 MEETING ENDED');
        break;

      case 'google.workspace.meet.participant.v2.joined':
        console.log('👤 PARTICIPANT JOINED');
        // console.log('RESOURCE:', resourceName);
        break;

      case 'google.workspace.meet.participant.v2.left':
        console.log('🚪 PARTICIPANT LEFT');
        // console.log('RESOURCE:', resourceName);
        break;

      case 'google.workspace.meet.recording.v2.started':
        console.log('🎥 RECORDING STARTED');
        break;

      case 'google.workspace.meet.recording.v2.ended':
        console.log('🛑 RECORDING ENDED');
        break;

      case 'google.workspace.meet.recording.v2.fileGenerated':
        console.log('📁 RECORDING FILE GENERATED');
        break;

      default:
        console.log('⚠️ UNKNOWN MEET EVENT:', eventType);
    }

    const savedEvent = this.meetEventRepo.create({
      eventType,
      resourceName,
      rawPayload: {
        attributes,
        event,
      },
    });

    await this.meetEventRepo.save(savedEvent);

    return {
      received: true,
      eventType,
      resourceName,
    };
  }
  async createSubscription(accessToken: string, meetSpaceName: string) {
    const auth = new google.auth.OAuth2();

    auth.setCredentials({
      access_token: accessToken,
    });

    const workspaceEvents = google.workspaceevents({
      version: 'v1',
      auth,
    });

    const response = await workspaceEvents.subscriptions.create({
      requestBody: {
        targetResource: `//meet.googleapis.com/${meetSpaceName}`,

        eventTypes: [
          'google.workspace.meet.conference.v2.started',
          'google.workspace.meet.conference.v2.ended',
          'google.workspace.meet.participant.v2.joined',
          'google.workspace.meet.participant.v2.left',
        ],
        notificationEndpoint: {
          pubsubTopic: 'projects/sline-dev-12c55/topics/Events_1',
        },
        ttl: '86400s',
      },
    });

    return response.data;
  }
  async listEvents() {
    return this.meetEventRepo.find({
      order: { createdAt: 'DESC' },
    });
  }
}
