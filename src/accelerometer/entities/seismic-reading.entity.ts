import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('seismic_readings')
export class SeismicReading {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  deviceId!: string;

  @Column('double precision')
  x!: number;

  @Column('double precision')
  y!: number;

  @Column('double precision')
  z!: number;

  @Column('bigint')
  sensorTimestamp!: number;

  @Column('double precision')
  magnitude!: number;

  @CreateDateColumn()
  createdAt!: Date;
}