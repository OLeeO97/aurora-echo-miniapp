import { Controller, Get, Post, Req } from '@nestjs/common';
import { DailyService } from './daily.service';

interface AuthedRequest {
  userId: string;
}

@Controller('today')
export class DailyController {
  constructor(private readonly daily: DailyService) {}

  @Get()
  today(@Req() req: AuthedRequest) {
    return this.daily.getToday(req.userId);
  }

  @Post('refresh')
  refresh(@Req() req: AuthedRequest) {
    return this.daily.refresh(req.userId);
  }
}
