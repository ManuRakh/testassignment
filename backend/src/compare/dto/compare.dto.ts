import { IsIn, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CompareDto {
  @IsIn(['mortgages', 'savings', 'exchange', 'rates'])
  category!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  ltv?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(40)
  termYears?: number;

  @IsOptional()
  @IsString()
  preference?: string;
}
