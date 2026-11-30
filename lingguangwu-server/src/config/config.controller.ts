import { Body, Controller, Get, Put, Req } from '@nestjs/common';
import { ConfigService } from './config.service';

interface AuthedRequest {
  userId: string;
}

@Controller('config')
export class ConfigController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  get(@Req() req: AuthedRequest) {
    return this.config.get(req.userId);
  }

  @Put()
  put(
    @Req() req: AuthedRequest,
    @Body() body: {
      rangeDays: number;
      includeToday: boolean;
      dedupeDays: number;
    },
  ) {
    return this.config.put(req.userId, body);
  }
}
