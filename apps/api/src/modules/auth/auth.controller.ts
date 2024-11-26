import { Body, Controller, Post, Ip, Get } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";

@Controller({
    path: 'auth',
    version: '1'
})
export class AuthController {
    constructor(private authService: AuthService) {}

    @Post('register')
    async register(@Body() dto: RegisterDto, @Ip() ip: string) {
        return this.authService.register(dto, ip);
    }
}
