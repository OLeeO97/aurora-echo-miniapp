import { BadRequestException } from '@nestjs/common';
import { ConfigService } from './config.service';
import { PrismaService } from '../prisma.service';

describe('ConfigService.put', () => {
  let service: ConfigService;
  const upsert = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ConfigService({ userConfig: { upsert } } as any as PrismaService);
  });

  it('合法 rangeDays 写入数据库', async () => {
    await service.put('user-1', { rangeDays: 365 });
    expect(upsert).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      create: { userId: 'user-1', rangeDays: 365 },
      update: { rangeDays: 365 },
    });
  });

  it('非法 rangeDays 抛 BadRequestException 且不写库', async () => {
    await expect(service.put('user-1', { rangeDays: 999 }))
      .rejects.toThrow(BadRequestException);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('rangeDays 为 -1（全部）时合法', async () => {
    await expect(service.put('user-1', { rangeDays: -1 })).resolves.toEqual({ rangeDays: -1 });
  });
});
