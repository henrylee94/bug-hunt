import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity.js';
import { Role } from '@bug-hunt/contracts';

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  displayName: string;
  role?: Role;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.userRepo.findOneBy({ id });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOneBy({ email: email.toLowerCase().trim() });
  }

  async create(input: CreateUserInput): Promise<User> {
    const user = this.userRepo.create({
      email: input.email.toLowerCase().trim(),
      passwordHash: input.passwordHash,
      displayName: input.displayName,
      role: input.role ?? 'MEMBER',
      emailVerified: false,
      isPublic: true,
    });
    return this.userRepo.save(user);
  }

  async updateRole(id: string, role: Role): Promise<void> {
    await this.userRepo.update({ id }, { role });
  }

  async updateEmailVerified(id: string, verified: boolean): Promise<void> {
    await this.userRepo.update({ id }, { emailVerified: verified });
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.userRepo.update({ id }, { passwordHash });
  }

  toPublic(user: User) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
