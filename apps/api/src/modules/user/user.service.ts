import { Injectable } from "@nestjs/common";
import { hash } from "argon2";
import { UserRepository } from "./user.repository";
import { Prisma } from "@prisma/client";

@Injectable()
export class UserService {
  constructor(
    private userRepository: UserRepository,
  ) {}

  async findByEmail(email: string) {
    return this.userRepository.findByEmail(email);
  }

  async create(
    data: { email: string; password: string; name?: string },
    tx?: Prisma.TransactionClient
  ) {
    const hashedPassword = await hash(data.password);
    return this.userRepository.create({
      ...data,
      password: hashedPassword,
    }, tx);
  }
}
