import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class ChangePlanDto {
  @IsString()
  @IsNotEmpty()
  priceId!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;
}
