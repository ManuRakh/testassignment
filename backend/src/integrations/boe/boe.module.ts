import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { BoeService } from './boe.service';

@Module({
  imports: [HttpModule],
  providers: [BoeService],
  exports: [BoeService],
})
export class BoeModule {}
