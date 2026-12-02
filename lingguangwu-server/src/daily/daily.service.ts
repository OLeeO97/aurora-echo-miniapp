import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as cron from 'node-cron';
import { PrismaService } from '../prisma.service';

const DAILY_COUNT = 5;
const CANDIDATE_THRESHOLD = 5;
const INSUFFICIENT_TIP = '需要 5 条卡片才能开始随机推送';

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
      () => void this.generateForAllUsers('定时任务'),
      { timezone: 'Asia/Shanghai' },
    );
    this.logger.log('已注册定时任务：每天 08:00 (Asia/Shanghai) 生成当日组');
    void this.catchUpToday();
  }

  /** 服务在 08:00 之后重启时补生成当天组；ensureGroup 幂等，不会重复 */
  private async catchUpToday(): Promise<void> {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Shanghai',
        hour: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(new Date());
      const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
      if (hour < 8) return;
      await this.generateForAllUsers('启动补偿');
    } catch (error) {
      this.logger.error('启动补偿生成当日组失败', error as Error);
    }
  }

  async generateForAllUsers(reason = '定时任务'): Promise<void> {
    const configs = await this.prisma.userConfig.findMany({
      select: { userId: true },
    });
    this.logger.log(`${reason}触发：为 ${configs.length} 个用户生成当日组`);
    for (const item of configs) {
      await this.ensureGroup(item.userId);
    }
  }

  async getToday(userId: string): Promise<unknown> {
    const today = this.today();
    // 08:00 前当天组尚未生成，回退展示昨天的组
    const group =
      (await this.prisma.dailyGroup.findUnique({
        where: { userId_groupDate: { userId, groupDate: today } },
      })) ??
      (await this.prisma.dailyGroup.findUnique({
        where: {
          userId_groupDate: { userId, groupDate: this.addDays(today, -1) },
        },
      }));
    if (!group) {
      const candidates = await this.candidates(userId);
      if (candidates.length < CANDIDATE_THRESHOLD) {
        return { insufficient: true, reason: 'insufficient', tip: INSUFFICIENT_TIP };
      }
      return { insufficient: true, reason: 'notGenerated', tip: '今日卡片将在 08:00 生成' };
    }

    const cards = await this.prisma.card.findMany({
      where: { id: { in: group.cardIds as string[] }, userId, deletedAt: null },
    });
    if (cards.length === 0) {
      return { insufficient: true, reason: 'insufficient', tip: INSUFFICIENT_TIP };
    }
    const view = cards.map((card) => ({
      id: card.id,
      content: card.content,
      createdAt: card.createdAt.toISOString(),
    }));

    return { cards: view, reason: 'ok', tip: '' };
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
  }>> {
    const config = await this.prisma.userConfig.findUnique({
      where: { userId },
    });
    const rangeDays = config?.rangeDays ?? 90;

    const today = this.today();
    const where: Prisma.CardWhereInput = {
      userId,
      deletedAt: null,
    };
    if (rangeDays !== -1) {
      where.cardDate = { gte: this.daysAgo(rangeDays, today) };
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
