
import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Public } from '../common/public.decorator';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async health() {
    const userCount = await this.prisma.user.count();
    return { status: 'ok', userCount };
  }
}