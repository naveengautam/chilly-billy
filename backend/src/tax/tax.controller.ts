import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateTaxRateDto } from './dto/create-tax-rate.dto';
import { TaxService } from './tax.service';

@ApiTags('Tax')
@ApiBearerAuth('bearer')
@Controller('tax-rates')
export class TaxController {
  constructor(private readonly taxService: TaxService) {}

  @Post()
  create(@Body() dto: CreateTaxRateDto) {
    return this.taxService.create(dto);
  }

  @Get()
  findAll(@Query('accountId') accountId?: string) {
    return this.taxService.findAll(accountId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.taxService.findOne(id);
  }
}
