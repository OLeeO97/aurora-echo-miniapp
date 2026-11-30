import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

function deriveTier(ideaCount: number): 0 | 1 | 2 {
  if (ideaCount === 0) return 0;
  if (ideaCount <= 4) return 1;
  return 2;
}

@Injectable()
export class WarehouseService {
  constructor(private readonly prisma: PrismaService) {}

  async stats(userId: string) {
    const cards = await this.prisma.card.findMany({
      where: { userId },
      include: { _count: { select: { ideas: true } } },
    });

    const counts = { t0: 0, t1: 0, t2: 0, trash: 0 };
    for (const card of cards) {
      if (card.deletedAt) {
        counts.trash += 1;
      } else {
        const tier = deriveTier(card._count.ideas);
        if (tier === 0) counts.t0 += 1;
        else if (tier === 1) counts.t1 += 1;
        else counts.t2 += 1;
      }
    }
    return { counts };
  }
}
