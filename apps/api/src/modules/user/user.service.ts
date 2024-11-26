import { Injectable } from "@nestjs/common";
import { hash } from "argon2";
import { UserRepository } from "./user.repository";
import { CreateUserData, VerificationTokenResponse } from "./user.types";

@Injectable()
export class UserService {
  constructor(private userRepository: UserRepository) {}

  async createUser(data: CreateUserData): Promise<VerificationTokenResponse> {
    const hashedPassword = await hash(data.password);

    return await this.userRepository.createUserWithVerification({
      ...data,
      password: hashedPassword,
    });
  }

  async checkUserExists(email: string): Promise<boolean> {
    const user = await this.userRepository.findUserByEmail(email);
    return !!user;
  }

  async countRegistrationsByIp(hashedIp: string): Promise<number> {
    return await this.userRepository.countUsersByIp(hashedIp);
  }
}
