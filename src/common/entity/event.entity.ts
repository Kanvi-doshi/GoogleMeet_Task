import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('meet_events')
export class MeetEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  eventType: string;

  @Column({ nullable: true })
  resourceName: string;

  @Column({ type: 'jsonb' })
  rawPayload: any;

  @CreateDateColumn()
  createdAt: Date;
}
