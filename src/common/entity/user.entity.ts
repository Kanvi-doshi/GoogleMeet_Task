import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  googleId: string;

  @Column({ nullable: true, type: 'text' })
  googleAccessToken: string;

  @Column({ nullable: true, type: 'text' })
  googleRefreshToken: string;

  // @Column({ nullable: true, type: 'text' })
  // googleIdToken: string;

  @Column({ nullable: true })
  googleExpiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
