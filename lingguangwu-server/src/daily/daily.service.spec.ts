import { Test, TestingModule } from '@nestjs/testing';
import { DailyService } from './daily.service';
import { PrismaService } from '../prisma.service';

describe('DailyService.pick', () => {
  let service: DailyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DailyService,
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();
    service = module.get<DailyService>(DailyService);
  });

  const pick = (candidates: Array<{ id: string; cardDate: Date }>) =>
    (service as any).pick(candidates);

  const daysAgo = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
  };

  it('候选不足5张时返回全部', () => {
    const candidates = [
      { id: 'a', cardDate: daysAgo(1) },
      { id: 'b', cardDate: daysAgo(2) },
      { id: 'c', cardDate: daysAgo(3) },
    ];
    const result = pick(candidates);
    expect(result).toHaveLength(3);
    expect(result.sort()).toEqual(['a', 'b', 'c']);
  });

  it('候选充足时返回恰好5张且不重复', () => {
    const candidates = Array.from({ length: 20 }, (_, i) => ({
      id: `c${i}`,
      cardDate: daysAgo(i % 40),
    }));
    const result = pick(candidates);
    expect(result).toHaveLength(5);
    expect(new Set(result).size).toBe(5);
  });

  it('分桶权重：近期卡(≤7天)至少抽中1张', () => {
    const recent = Array.from({ length: 10 }, (_, i) => ({
      id: `r${i}`, cardDate: daysAgo(i),
    }));
    const old = Array.from({ length: 10 }, (_, i) => ({
      id: `o${i}`, cardDate: daysAgo(100 + i),
    }));
    const result = pick([...recent, ...old]);
    const recentPicked = result.filter((id: string) => id.startsWith('r'));
    expect(recentPicked.length).toBeGreaterThanOrEqual(1);
  });

  it('结果来自候选集，不凭空生成ID', () => {
    const candidates = [
      { id: 'a', cardDate: daysAgo(1) },
      { id: 'b', cardDate: daysAgo(50) },
    ];
    const result = pick(candidates);
    result.forEach((id: string) => expect(['a', 'b']).toContain(id));
  });
});
