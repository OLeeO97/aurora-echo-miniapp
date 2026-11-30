import { Controller, Get, Req } from '@nestjs/common';
import { WarehouseService } from './warehouse.service';

interface AuthedRequest {
  userId: string;
}

@Controller('warehouse')
export class WarehouseController {
  constructor(private readonly warehouse: WarehouseService) {}

  @Get('stats')
  stats(@Req() req: AuthedRequest) {
    return this.warehouse.stats(req.userId);
  }
}
