import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('meetings')
export class Meeting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  spaceName: string;

  @Column()
  meetingUri: string;

  @Column()
  meetingCode: string;

  @Column()
  createdByUserId: string;
}