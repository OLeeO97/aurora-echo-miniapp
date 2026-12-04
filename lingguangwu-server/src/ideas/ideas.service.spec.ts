import { NotFoundException } from '@nestjs/common';
import { IdeasService } from './ideas.service';
import { PrismaService } from '../prisma.service';

describe('IdeasService', () => {
  let service: IdeasService;
  const cardFindFirst = jest.fn();
  const ideaFindFirst = jest.fn();
  const ideaFindMany = jest.fn();
  const ideaCreate = jest.fn();
  const ideaUpdate = jest.fn();
  const ideaDelete = jest.fn();
  const prisma = {
    card: { findFirst: cardFindFirst },
    idea: {
      findFirst: ideaFindFirst,
      findMany: ideaFindMany,
      create: ideaCreate,
      update: ideaUpdate,
      delete: ideaDelete,
    },
  } as any as PrismaService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new IdeasService(prisma);
  });

  it('卡片不存在或不属于该用户时 create 抛 NotFoundException', async () => {
    cardFindFirst.mockResolvedValue(null);
    await expect(service.create('user-1', 'bad-id', '想法'))
      .rejects.toThrow(NotFoundException);
    expect(ideaCreate).not.toHaveBeenCalled();
  });

  it('创建想法写入 cardId、userId 与 content', async () => {
    cardFindFirst.mockResolvedValue({ id: 'card-1' });
    ideaCreate.mockResolvedValue({ id: 'idea-1' });
    const result = await service.create('user-1', 'card-1', '  后续想法  ');
    expect(result).toEqual({ id: 'idea-1' });
    expect(ideaCreate.mock.calls[0][0].data).toEqual({
      cardId: 'card-1',
      userId: 'user-1',
      content: '  后续想法  ',
    });
  });

  it('想法不属于该用户时 update 抛 NotFoundException', async () => {
    ideaFindFirst.mockResolvedValue(null);
    await expect(service.update('user-1', 'idea-1', '内容'))
      .rejects.toThrow(NotFoundException);
    expect(ideaUpdate).not.toHaveBeenCalled();
  });

  it('删除不存在的想法抛 NotFoundException', async () => {
    ideaFindFirst.mockResolvedValue(null);
    await expect(service.remove('user-1', 'bad-id'))
      .rejects.toThrow(NotFoundException);
    expect(ideaDelete).not.toHaveBeenCalled();
  });
});
