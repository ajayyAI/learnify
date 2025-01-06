import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { hash } from "argon2";
import { AuthProvider, TUser } from "../../shared/types/user.types";
import { UpdateInstructorProfileDto } from "./dto/update-instructor.dto";
import { UserRepository } from "./user.repository";

@Injectable()
export class UserService {
  constructor(private userRepository: UserRepository) {}

  async findByEmail(
    email: string,
    returnPassword = false,
  ): Promise<TUser | null> {
    return await this.userRepository.findByEmail(email, returnPassword);
  }

  async findById(id: string): Promise<TUser | null> {
    return await this.userRepository.findById(id);
  }

  async searchUsers(query: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    return await this.userRepository.searchUsers(query, skip, limit);
  }

  async create(
    data: {
      email: string;
      password: string;
      name?: string;
      provider: AuthProvider;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const hashedPassword = await hash(data.password);
    return this.userRepository.create(
      {
        ...data,
        password: hashedPassword,
      },
      tx,
    );
  }

  async updateInstructorProfile(
    userId: string,
    data: UpdateInstructorProfileDto,
  ) {
    return await this.userRepository.updateInstructorProfile(userId, data);
  }

  async getUserProfile(userId: string) {
    return await this.userRepository.findById(userId);
  }
}
