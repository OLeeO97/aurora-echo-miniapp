import { NotFoundException } from '@nestjs/common';
import { CardsService } from './cards.service';
import { PrismaService } from '../prisma.service';

describe('CardsService', () => {
  let service: CardsService;
  const findFirst = jest.fn();
  const update = jest.fn();
  const create = jest.fn();
  const prisma = {
    card: { findFirst, update, create, findMany: jest.fn(), delete: jest.fn() },
  } as any as PrismaService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CardsService(prisma);
  });

  it('卡片不存在时 update 抛 NotFoundException', async () => {
    findFirst.mockResolvedValue(null);
    await expect(service.update('user-1', 'bad-id', '内容'))
      .rejects.toThrow(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });

  it('创建卡片自动填北京时间日期', async () => {
    create.mockResolvedValue({ id: 'new-id' });
    const result = await service.create('user-1', '  想法  ');
    expect(result).toEqual({ id: 'new-id' });
    const callArg = create.mock.calls[0][0];
    expect(callArg.data.content).toBeTruthy();
    expect(callArg.data.userId).toBe('user-1');
    expect(callArg.data.cardDate).toBeInstanceOf(Date);
  });
});
