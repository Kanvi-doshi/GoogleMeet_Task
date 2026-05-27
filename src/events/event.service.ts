import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { google } from 'googleapis';
import { MeetEvent } from 'src/common/entity/event.entity';
import { MeetParticipant } from 'src/common/entity/meet-participant.entity';
import { Repository } from 'typeorm';

@Injectable()
export class MeetEventsService {
  constructor(
    @InjectRepository(MeetEvent)
    private readonly meetEventRepo: Repository<MeetEvent>,
    @InjectRepository(MeetParticipant)
    private readonly meetParticipantRepo: Repository<MeetParticipant>,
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

    const participantInfo = this.extractParticipantInfo(event, resourceName);

    switch (eventType) {
      case 'google.workspace.meet.conference.v2.started':
        console.log('✅ MEETING STARTED');
        break;

      case 'google.workspace.meet.conference.v2.ended':
        console.log('🔴 MEETING ENDED');
        break;

      case 'google.workspace.meet.participant.v2.joined':
        console.log(
          `👤 ${participantInfo.displayName || 'PARTICIPANT'} JOINED`,
        );
        await this.upsertParticipantEvent(participantInfo, 'joined');
        break;

      case 'google.workspace.meet.participant.v2.left':
        console.log(`🚪 ${participantInfo.displayName || 'PARTICIPANT'} LEFT`);
        await this.upsertParticipantEvent(participantInfo, 'left');
        // console.log('RESOURCE:', resourceName);
        break;

      case 'google.workspace.meet.recording.v2.started':
        console.log('RECORDING STARTED');
        break;

      case 'google.workspace.meet.recording.v2.ended':
        console.log('🛑 RECORDING ENDED');
        break;

      case 'google.workspace.meet.recording.v2.fileGenerated':
        console.log('📁 RECORDING FILE GENERATED');
        break;

      default:
        console.log('UNKNOWN MEET EVENT:', eventType);
    }

    const savedEvent = this.meetEventRepo.create({
      eventType,
      resourceName,
      rawPayload: {
        // attributes,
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
          'google.workspace.meet.recording.v2.fileGenerated',
        ],
        notificationEndpoint: {
          pubsubTopic: 'projects/sline-dev-12c55/topics/Events_1',
        },
        // payloadOptions: {
        //   includeResource: true,
        // },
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

  async getParticipantSummary(spaceName: string) {
    const participants = await this.meetParticipantRepo.find({
      where: { spaceName },
      order: { firstJoinedAt: 'ASC' },
    });

    return {
      spaceName,
      totalUniqueParticipants: participants.length,
      activeParticipants: participants.filter(
        (participant) => participant.isActive,
      ).length,
      totalJoins: participants.reduce(
        (sum, participant) => sum + participant.joinCount,
        0,
      ),
      participants,
    };
  }

  private async upsertParticipantEvent(
    participantInfo: {
      spaceName: string;
      participantName: string;
      participantSessionName: string;
      displayName: string;
      signedinUserEmail: string;
    },
    action: 'joined' | 'left',
  ) {
    if (!participantInfo.spaceName || !participantInfo.participantSessionName) {
      return;
    }

    const now = new Date();
    const existing = await this.meetParticipantRepo.findOne({
      where: {
        spaceName: participantInfo.spaceName,
        participantSessionName: participantInfo.participantSessionName,
      },
    });

    if (!existing) {
      const participant = this.meetParticipantRepo.create({
        ...participantInfo,
        joinCount: action === 'joined' ? 1 : 0,
        isActive: action === 'joined',
        firstJoinedAt: action === 'joined' ? now : null,
        lastJoinedAt: action === 'joined' ? now : null,
        lastLeftAt: action === 'left' ? now : null,
      });

      await this.meetParticipantRepo.save(participant);
      return;
    }

    existing.displayName = participantInfo.displayName || existing.displayName;
    existing.signedinUserEmail =
      participantInfo.signedinUserEmail || existing.signedinUserEmail;
    existing.participantName =
      participantInfo.participantName || existing.participantName;

    if (action === 'joined') {
      existing.joinCount += 1;
      existing.isActive = true;
      existing.firstJoinedAt = existing.firstJoinedAt || now;
      existing.lastJoinedAt = now;
    } else {
      existing.isActive = false;
      existing.lastLeftAt = now;
    }

    await this.meetParticipantRepo.save(existing);
  }

  private extractParticipantInfo(event: any, resourceName: string) {
    const resource = event.resource || event.participant || event;
    const participantSessionName =
      resource.name || event.name || resourceName || null;
    const participantName =
      resource.participant ||
      event.participant ||
      this.extractParticipantName(participantSessionName);
    const spaceName =
      event.space ||
      resource.space ||
      this.extractSpaceName(participantSessionName || resourceName);
    const signedinUser = resource.signedinUser || resource.signedInUser || {};
    const anonymousUser = resource.anonymousUser || {};
    const phoneUser = resource.phoneUser || {};

    return {
      spaceName,
      participantName,
      participantSessionName,
      displayName:
        signedinUser.displayName ||
        anonymousUser.displayName ||
        phoneUser.displayName ||
        resource.displayName ||
        event.displayName ||
        null,
      signedinUserEmail: signedinUser.email || event.email || null,
    };
  }

  private extractSpaceName(name: string) {
    const match = name?.match(/spaces\/[^/]+/);
    return match?.[0] || null;
  }

  private extractParticipantName(name: string) {
    const match = name?.match(/spaces\/[^/]+\/participants\/[^/]+/);
    return match?.[0] || null;
  }
}
