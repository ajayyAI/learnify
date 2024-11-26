import { Injectable } from '@nestjs/common';
import { UserRepository, CreateUserData, VerificationTokenResponse } from './user.repository';
import * as argon2 from 'argon2';

@Injectable()
export class UserService {
  constructor(private userRepository: UserRepository) {}

  async createUser(data: Omit<CreateUserData, 'password'> & { password: string }): Promise<VerificationTokenResponse> {
    // Hash the password
    const hashedPassword = await argon2.hash(data.password);

    // Create user with verification token
    return this.userRepository.createUserWithVerification({
      ...data,
      password: hashedPassword,
    });
  }

  async checkUserExists(email: string): Promise<boolean> {
    const user = await this.userRepository.findUserByEmail(email);
    return !!user;
  }

  async countRegistrationsByIp(hashedIp:string ): Promise<number> {
    return this.userRepository.countUsersByIp(hashedIp);
  }
}
