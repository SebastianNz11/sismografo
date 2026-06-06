import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AccelerometerGateway } from './accelerometer.gateway';
import { AccelerometerService } from './accelerometer.service';

import { SeismicReading } from './entities/seismic-reading.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SeismicReading,
    ]),
  ],
  providers: [
    AccelerometerGateway,
    AccelerometerService,
  ],
})
export class AccelerometerModule {}