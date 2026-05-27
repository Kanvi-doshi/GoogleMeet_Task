import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('meet_participants')
@Index(['spaceName', 'participantSessionName'], { unique: true })
export class MeetParticipant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  spaceName: string;

  @Column({ nullable: true })
  participantName: string;

  @Column()
  participantSessionName: string;

  @Column({ nullable: true })
  displayName: string;

  @Column({ nullable: true })
  signedinUserEmail: string;

  @Column({ default: 1 })
  joinCount: number;

  @Column({ default: false })
  isActive: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  firstJoinedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastJoinedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastLeftAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
