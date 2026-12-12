import { Global, Injectable, Module } from '@nestjs/common';

@Injectable()
export class ClockService {
  now(): Date {
    return new Date();
  }
}

@Global()
@Module({
  providers: [ClockService],
  exports: [ClockService],
})
export class ClockModule {}
