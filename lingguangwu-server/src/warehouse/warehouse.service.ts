import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class WarehouseService {
  constructor(private readonly prisma: PrismaService) {}

  async stats(userId: string) {
    const [total, trash] = await Promise.all([
      this.prisma.card.count({ where: { userId, deletedAt: null } }),
      this.prisma.card.count({ where: { userId, deletedAt: { not: null } } }),
    ]);
    return { counts: { total, trash } };
  }
}
