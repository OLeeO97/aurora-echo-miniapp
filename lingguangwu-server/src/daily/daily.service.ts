import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as cron from 'node-cron';
import { PrismaService } from '../prisma.service';

const DAILY_COUNT = 5;
const CANDIDATE_THRESHOLD = 5;
const INSUFFICIENT_TIP = '需要 5 条卡片才能开始随机推送';

function deriveTier(ideaCount: number): 0 | 1 | 2 {
  if (ideaCount === 0) return 0;
  if (ideaCount <= 4) return 1;
  return 2;
}

function shuffle<T>(items: T[]): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

@Injectable()
export class DailyService implements OnModuleInit {
  private readonly logger = new Logger(DailyService.name);

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    cron.schedule(
      '0 0 8 * * *',
      () => void this.generateForAllUsers(),
      { timezone: 'Asia/Shanghai' },
    );
    this.logger.log('已注册定时任务：每天 08:00 (Asia/Shanghai) 生成当日组');
  }

  async generateForAllUsers(): Promise<void> {
    const configs = await this.prisma.userConfig.findMany({
      select: { userId: true },
    });
    this.logger.log(`定时任务触发：为 ${configs.length} 个用户生成当日组`);
    for (const item of configs) {
      await this.ensureGroup(item.userId);
    }
  }

  async getToday(userId: string): Promise<unknown> {
    const ids = await this.ensureGroup(userId);
    if (!ids) {
      return { insufficient: true, tip: INSUFFICIENT_TIP };
    }

    let cards = await this.prisma.card.findMany({
      where: { id: { in: ids }, userId, deletedAt: null },
      include: {
        _count: { select: { ideas: true } },
        ideas: { select: { content: true }, orderBy: { createdAt: 'asc' } },
      },
    });
    if (cards.length < DAILY_COUNT) {
      // 组内有卡片被删除：丢弃旧组，重新生成完整的一组
      await this.prisma.dailyGroup.deleteMany({
        where: { userId, groupDate: this.today() },
      });
      const freshIds = await this.ensureGroup(userId);
      if (!freshIds) {
        return { insufficient: true, tip: INSUFFICIENT_TIP };
      }
      cards = await this.prisma.card.findMany({
        where: { id: { in: freshIds }, userId, deletedAt: null },
        include: {
          _count: { select: { ideas: true } },
          ideas: { select: { content: true }, orderBy: { createdAt: 'asc' } },
        },
      });
      if (cards.length < DAILY_COUNT) {
        return { insufficient: true, tip: INSUFFICIENT_TIP };
      }
    }
    const view = cards.map((card) => ({
      id: card.id,
      content: card.content,
      createdAt: card.createdAt.toISOString(),
      cardTier: deriveTier(card._count.ideas),
      ideaCount: card._count.ideas,
      ideas: card.ideas.map((idea) => idea.content),
    }));

    const candidates = await this.candidates(userId);
    return {
      cards: view,
      candidatePool: candidates.map((card) => ({
        id: card.id,
        date: card.cardDate.toISOString().slice(0, 10),
        createdAt: card.createdAt.toISOString(),
        excerpt: card.content,
        ideaCount: card.ideaCount,
        ideas: card.ideas,
        cardStyle: card.cardStyle,
        lastReviewDate: card.lastReviewDate?.toISOString().slice(0, 10) ?? null,
        cardTier: deriveTier(card.ideaCount),
      })),
      tip: '',
    };
  }

  async refresh(userId: string): Promise<unknown> {
    await this.prisma.dailyGroup.deleteMany({
      where: { userId, groupDate: this.today() },
    });
    return this.getToday(userId);
  }

  private async ensureGroup(userId: string): Promise<string[] | null> {
    const groupDate = this.today();
    const existing = await this.prisma.dailyGroup.findUnique({
      where: { userId_groupDate: { userId, groupDate } },
    });
    if (existing) return existing.cardIds as string[];

    const candidates = await this.candidates(userId);
    if (candidates.length < CANDIDATE_THRESHOLD) return null;

    const picked = this.pick(candidates);
    await this.prisma.dailyGroup.create({
      data: { userId, groupDate, cardIds: picked },
    });
    await this.prisma.card.updateMany({
      where: { id: { in: picked }, userId },
      data: { lastReviewDate: groupDate },
    });
    return picked;
  }

  private async candidates(userId: string): Promise<Array<{
    id: string;
    content: string;
    cardDate: Date;
    createdAt: Date;
    cardStyle: string;
    lastReviewDate: Date | null;
    ideaCount: number;
    ideas: string[];
  }>> {
    const config = await this.prisma.userConfig.findUnique({
      where: { userId },
    });
    const rangeDays = config?.rangeDays ?? 90;
    const includeToday = config?.includeToday ?? false;
    const dedupeDays = config?.dedupeDays ?? 7;

    const today = this.today();
    const where: Prisma.CardWhereInput = {
      userId,
      deletedAt: null,
      OR: [
        { lastReviewDate: null },
        { lastReviewDate: { lte: this.daysAgo(dedupeDays, today) } },
      ],
    };
    if (rangeDays !== -1) {
      const cardDate: Prisma.DateTimeFilter = {
        gte: this.daysAgo(rangeDays, today),
      };
      if (!includeToday) cardDate.lt = this.addDays(today, 1);
      where.cardDate = cardDate;
    } else if (!includeToday) {
      where.cardDate = { lt: this.addDays(today, 1) };
    }

    const rows = await this.prisma.card.findMany({
      where,
      select: {
        id: true,
        content: true,
        cardDate: true,
        createdAt: true,
        cardStyle: true,
        lastReviewDate: true,
        _count: { select: { ideas: true } },
        ideas: { select: { content: true }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: { cardDate: 'desc' },
    });
    return rows.map((row) => ({
      id: row.id,
      content: row.content,
      cardDate: row.cardDate,
      createdAt: row.createdAt,
      cardStyle: row.cardStyle,
      lastReviewDate: row.lastReviewDate,
      ideaCount: row._count.ideas,
      ideas: row.ideas.map((idea) => idea.content),
    }));
  }

  private pick(candidates: Array<{ id: string; cardDate: Date }>): string[] {
    const today = this.today();
    const age = (item: { cardDate: Date }): number =>
      Math.floor((today.getTime() - item.cardDate.getTime()) / 86400000);

    const buckets = [
      candidates.filter((item) => age(item) <= 7),
      candidates.filter((item) => age(item) > 7 && age(item) <= 30),
      candidates.filter((item) => age(item) > 30),
    ];
    const weights = [2, 2, 1];
    const picked: typeof candidates = [];

    buckets.forEach((bucket, index) => {
      for (let i = 0; i < weights[index] && bucket.length > 0; i += 1) {
        const pos = Math.floor(Math.random() * bucket.length);
        picked.push(bucket.splice(pos, 1)[0]);
      }
    });

    const rest = candidates.filter(
      (item) => !picked.some((chosen) => chosen.id === item.id),
    );
    const shuffledRest = shuffle(rest);
    while (picked.length < DAILY_COUNT && shuffledRest.length > 0) {
      picked.push(shuffledRest.shift() as (typeof candidates)[number]);
    }
    return shuffle(picked).slice(0, DAILY_COUNT).map((item) => item.id);
  }

  private today(): Date {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    return new Date(Date.UTC(Number(get('year')), Number(get('month')) - 1, Number(get('day'))));
  }

  private daysAgo(days: number, from: Date): Date {
    return this.addDays(from, -days);
  }

  private addDays(from: Date, days: number): Date {
    const result = new Date(from);
    result.setUTCDate(result.getUTCDate() + days);
    return result;
  }
}
