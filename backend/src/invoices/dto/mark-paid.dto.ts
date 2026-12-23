import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class MarkPaidDto {
  @ApiPropertyOptional({
    example: 'quickbooks',
    description: 'Third-party payment provider name',
  })
  @IsOptional()
  @IsString()
  provider?: string;

  @ApiPropertyOptional({
    example: 'txn_456',
    description: 'External payment / transaction reference',
  })
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional({ example: 'Imported from accounting sync' })
  @IsOptional()
  @IsString()
  note?: string;
}
