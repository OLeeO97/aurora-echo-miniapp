import { IsInt, IsIn } from 'class-validator';

export class UpdateConfigDto {
  @IsInt()
  @IsIn([30, 90, 365, -1])
  rangeDays!: number;
}
