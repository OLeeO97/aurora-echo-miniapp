import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

const DEFAULTS = {
  rangeDays: 90,
  includeToday: false,
  dedupeDays: 7,
};

@Injectable()
export class ConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string) {
    const config = await this.prisma.userConfig.findUnique({
      where: { userId },
    });
    return config
      ? {
          rangeDays: config.rangeDays,
          includeToday: config.includeToday,
          dedupeDays: config.dedupeDays,
        }
      : { ...DEFAULTS };
  }

  async put(userId: string, input: { rangeDays: number }) {
    if (![30, 90, 365, -1].includes(input.rangeDays)) {
      throw new BadRequestException('rangeDays 只能是 30/90/365/-1');
    }

    await this.prisma.userConfig.upsert({
      where: { userId },
      create: { userId, rangeDays: input.rangeDays },
      update: { rangeDays: input.rangeDays },
    });
    return input;
  }
}
