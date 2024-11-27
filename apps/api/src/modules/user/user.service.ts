import { Injectable } from "@nestjs/common";
import { hash } from "argon2";
import { UserRepository } from "./user.repository";
import {
  CreateUserData,
  UserLoginAuthData,
  VerificationTokenResponse,
} from "./user.types";

@Injectable()
export class UserService {
  constructor(private userRepository: UserRepository) {}

  async createUserWithVerificationToken(
    data: CreateUserData,
  ): Promise<VerificationTokenResponse> {
    const hashedPassword = await hash(data.password);

    return await this.userRepository.createUserWithVerification({
      ...data,
      password: hashedPassword,
    });
  }

  async findByEmail(email: string): Promise<boolean> {
    const user = await this.userRepository.findUserByEmail(email);
    return !!user;
  }

  async countUsersByIp(hashedIp: string): Promise<number> {
    return await this.userRepository.countUsersByIp(hashedIp);
  }

  async getUserLoginAuthData(email: string): Promise<UserLoginAuthData> {
    return await this.userRepository.getUserLoginAuthData(email);
  }
}
