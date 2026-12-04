import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateIdeaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  content!: string;
}

export class UpdateIdeaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  content!: string;
}
