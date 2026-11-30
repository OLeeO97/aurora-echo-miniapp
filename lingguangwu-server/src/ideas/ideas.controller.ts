import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { IdeasService } from './ideas.service';

interface AuthedRequest {
  userId: string;
}

@Controller()
export class IdeasController {
  constructor(private readonly ideas: IdeasService) {}

  @Post('cards/:id/ideas')
  create(
    @Req() req: AuthedRequest,
    @Param('id') cardId: string,
    @Body() body: { content: string },
  ) {
    if (!body.content || !body.content.trim()) {
      return { error: '内容不能为空' };
    }
    if (body.content.length > 200) {
      return { error: '想法不能超过 200 字' };
    }
    return this.ideas.create(req.userId, cardId, body.content.trim());
  }

  @Get('cards/:id/ideas')
  findByCard(@Req() req: AuthedRequest, @Param('id') cardId: string) {
    return this.ideas.findByCard(req.userId, cardId);
  }

  @Patch('ideas/:id')
  update(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() body: { content: string },
  ) {
    if (!body.content || !body.content.trim()) {
      return { error: '内容不能为空' };
    }
    if (body.content.length > 200) {
      return { error: '想法不能超过 200 字' };
    }
    return this.ideas.update(req.userId, id, body.content.trim());
  }

  @Delete('ideas/:id')
  remove(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.ideas.remove(req.userId, id);
  }
}
