import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RecommendationsQueryDto {
  @IsString()
  @IsNotEmpty()
  criteria!: string;

  @IsOptional()
  @IsIn(['mortgages', 'savings', 'exchange', 'rates'])
  category?: string;
}
