import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class IdeasService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, cardId: string, content: string) {
    const card = await this.prisma.card.findFirst({
      where: { id: cardId, userId, deletedAt: null },
    });
    if (!card) throw new NotFoundException('卡片不存在');
    return this.prisma.idea.create({
      data: { cardId, userId, content },
    });
  }

  async findByCard(userId: string, cardId: string) {
    const card = await this.prisma.card.findFirst({
      where: { id: cardId, userId, deletedAt: null },
    });
    if (!card) throw new NotFoundException('卡片不存在');
    return this.prisma.idea.findMany({
      where: { cardId, userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async update(userId: string, id: string, content: string) {
    const idea = await this.prisma.idea.findFirst({ where: { id, userId } });
    if (!idea) throw new NotFoundException('想法不存在');
    return this.prisma.idea.update({
      where: { id },
      data: { content },
    });
  }

  async remove(userId: string, id: string) {
    const idea = await this.prisma.idea.findFirst({ where: { id, userId } });
    if (!idea) throw new NotFoundException('想法不存在');
    await this.prisma.idea.delete({ where: { id } });
    return { ok: true };
  }
}
