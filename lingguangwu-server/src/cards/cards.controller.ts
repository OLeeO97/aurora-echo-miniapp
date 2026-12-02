import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { CardsService } from './cards.service';
import { CreateCardDto, UpdateCardDto } from './dto/cards.dto';

interface AuthedRequest {
  userId: string;
}

@Controller('cards')
export class CardsController {
  constructor(private readonly cards: CardsService) {}

  @Post()
  create(@Req() req: AuthedRequest, @Body() body: CreateCardDto) {
    return this.cards.create(req.userId, body.content.trim());
  }

  @Get()
  findAll(@Req() req: AuthedRequest, @Query('group') group?: string) {
    return this.cards.findAll(req.userId, group);
  }

  @Patch(':id')
  update(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() body: UpdateCardDto,
  ) {
    return this.cards.update(req.userId, id, body.content.trim());
  }

  @Delete(':id')
  softDelete(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.cards.softDelete(req.userId, id);
  }

  @Post(':id/restore')
  restore(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.cards.restore(req.userId, id);
  }

  @Delete(':id/purge')
  purge(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.cards.purge(req.userId, id);
  }
}
