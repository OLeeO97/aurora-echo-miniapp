import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

function deriveTier(ideaCount: number): 0 | 1 | 2 {
  if (ideaCount === 0) return 0;
  if (ideaCount <= 4) return 1;
  return 2;
}

@Injectable()
export class CardsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, content: string) {
    const card = await this.prisma.card.create({
      data: { userId, content, cardDate: new Date() },
    });
    return { ...card, ideaCount: 0, cardTier: 0 };
  }

  async findAll(userId: string, group?: string) {
    const trash = group === 'trash';
    const cards = await this.prisma.card.findMany({
      where: { userId, deletedAt: trash ? { not: null } : null },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { ideas: true } } },
    });
    return cards.map((card) => {
      const ideaCount = card._count.ideas;
      return {
        id: card.id,
        userId: card.userId,
        content: card.content,
        cardDate: card.cardDate,
        cardStyle: card.cardStyle,
        lastReviewDate: card.lastReviewDate,
        deletedAt: card.deletedAt,
        createdAt: card.createdAt,
        updatedAt: card.updatedAt,
        ideaCount,
        cardTier: deriveTier(ideaCount),
      };
    });
  }

  async update(userId: string, id: string, content: string) {
    const card = await this.prisma.card.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!card) throw new Error('卡片不存在');
    return this.prisma.card.update({
      where: { id },
      data: { content: content.trim() },
    });
  }

  async softDelete(userId: string, id: string) {
    const card = await this.prisma.card.findFirst({ where: { id, userId } });
    if (!card) throw new Error('卡片不存在');
    return this.prisma.card.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(userId: string, id: string) {
    const card = await this.prisma.card.findFirst({
      where: { id, userId, deletedAt: { not: null } },
    });
    if (!card) throw new Error('回收站中没有这张卡片');
    return this.prisma.card.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async purge(userId: string, id: string) {
    const card = await this.prisma.card.findFirst({
      where: { id, userId, deletedAt: { not: null } },
    });
    if (!card) throw new Error('回收站中没有这张卡片');
    await this.prisma.$transaction([
      this.prisma.idea.deleteMany({ where: { cardId: id, userId } }),
      this.prisma.card.delete({ where: { id } }),
    ]);
    return { ok: true };
  }
}
