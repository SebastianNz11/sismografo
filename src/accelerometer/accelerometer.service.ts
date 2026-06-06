import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SeismicReading } from './entities/seismic-reading.entity';

export interface AccelReading {
  deviceId: string;
  x: number;
  y: number;
  z: number;
  timestamp: number;
}

@Injectable()
export class AccelerometerService {
  private readonly logger = new Logger(AccelerometerService.name);

  constructor(
    @InjectRepository(SeismicReading)
    private readonly readingRepository: Repository<SeismicReading>,
    private readonly configService: ConfigService,
  ) {}

  async saveReading(reading: AccelReading) {
    // Magnitud bruta del vector de aceleración
    const rawMagnitude = Math.sqrt(
      reading.x ** 2 +
      reading.y ** 2 +
      reading.z ** 2,
    );

    // Diferencia respecto a la gravedad terrestre
    const vibration = Math.abs(rawMagnitude - 9.81);

    // Escala logarítmica tipo Richter para visualización
    const magnitude = Math.max(
      0,
      Math.log10(vibration * 1000 + 1),
    );

    const entity = this.readingRepository.create({
      deviceId: reading.deviceId,
      x: reading.x,
      y: reading.y,
      z: reading.z,
      sensorTimestamp: reading.timestamp,
      magnitude,
    });

    await this.readingRepository.save(entity);

    this.logger.log(
      `[${reading.deviceId}] ` +
      `x=${reading.x.toFixed(3)} ` +
      `y=${reading.y.toFixed(3)} ` +
      `z=${reading.z.toFixed(3)} ` +
      `raw=${rawMagnitude.toFixed(3)} ` +
      `vib=${vibration.toFixed(3)} ` +
      `mag=${magnitude.toFixed(3)}`,
    );

    const threshold = this.getThreshold();

    if (magnitude >= threshold) {
      this.logger.warn(
        `🚨 ALERTA SÍSMICA | Dispositivo=${reading.deviceId} | Magnitud=${magnitude.toFixed(2)}`,
      );
    }

    return magnitude;
  }

  getThreshold(): number {
    return Number(
      this.configService.get('SEISMIC_ALERT_THRESHOLD', 2.0),
    );
  }
}