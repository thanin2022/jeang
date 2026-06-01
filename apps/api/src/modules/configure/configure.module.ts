import { Module } from '@nestjs/common';
import { ConfigureController } from './configure.controller';
import { ConfigureService } from './configure.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ConfigureController],
  providers: [ConfigureService],
  exports: [ConfigureService],
})
export class ConfigureModule {}
