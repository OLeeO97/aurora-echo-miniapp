import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateCardDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string;
}

export class UpdateCardDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string;
}
