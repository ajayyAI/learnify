import { Injectable } from "@nestjs/common";
import { hash } from "argon2";
import { UserRepository } from "./user.repository";

@Injectable()
export class UserService {
  constructor(private userRepository: UserRepository) {}

}
