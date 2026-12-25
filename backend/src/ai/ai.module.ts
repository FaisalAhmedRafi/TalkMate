import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { OpenRouterService } from './openrouter.service';
import { SharedLessonService } from './shared-lessons.service';

@Module({
  controllers: [AiController],
  providers: [AiService, OpenRouterService, SharedLessonService],
  exports: [OpenRouterService, SharedLessonService], // every mode asks the AI through the same client
})
export class AiModule {}
