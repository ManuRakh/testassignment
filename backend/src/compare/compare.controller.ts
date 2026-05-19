import { Body, Controller, Post } from '@nestjs/common';
import { CompareService } from './compare.service';
import { CompareDto } from './dto/compare.dto';

@Controller('compare')
export class CompareController {
  constructor(private readonly compareService: CompareService) {}

  @Post()
  compare(@Body() dto: CompareDto) {
    return this.compareService.compare(dto);
  }
}
