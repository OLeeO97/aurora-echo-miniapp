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

  async put(
    userId: string,
    input: {
      rangeDays: number;
      includeToday: boolean;
      dedupeDays: number;
    },
  ) {
    if (![30, 90, 365, -1].includes(input.rangeDays)) {
      throw new BadRequestException('rangeDays 只能是 30/90/365/-1');
    }
    if (typeof input.includeToday !== 'boolean') {
      throw new BadRequestException('includeToday 必须是布尔值');
    }
    if (![3, 7, 30].includes(input.dedupeDays)) {
      throw new BadRequestException('dedupeDays 只能是 3/7/30');
    }

    await this.prisma.userConfig.upsert({
      where: { userId },
      create: { userId, ...input },
      update: input,
    });
    return input;
  }
}
