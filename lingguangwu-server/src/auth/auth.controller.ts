import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '../common/public.decorator';
import { AuthService } from './auth.service';

class WechatLoginDto {
  code!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('wechat')
  wechat(@Body() body: WechatLoginDto) {
    return this.auth.wechatLogin(body.code);
  }
}
