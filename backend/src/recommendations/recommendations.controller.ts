import { Controller, Get, Query } from '@nestjs/common';
import { RecommendationsQueryDto } from './dto/recommendations-query.dto';
import { RecommendationsService } from './recommendations.service';

@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly recommendationsService: RecommendationsService) {}

  @Get()
  getRecommendations(@Query() query: RecommendationsQueryDto) {
    return this.recommendationsService.getRecommendations(
      query.criteria,
      query.category ?? 'mortgages',
    );
  }
}
