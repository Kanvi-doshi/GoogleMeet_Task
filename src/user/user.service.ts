import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from 'src/common/entity/user.entity';
import { Repository } from 'typeorm';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  findByGoogleId(googleId: string) {
    return this.userRepo.findOne({ where: { googleId } });
  }

  findById(id: string) {
    return this.userRepo.findOne({ where: { id } });
  }

  create(data: Partial<User>) {
    return this.userRepo.create(data);
  }

  save(user: User) {
    return this.userRepo.save(user);
  }
}