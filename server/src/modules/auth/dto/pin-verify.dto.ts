import { IsString, Length } from 'class-validator';

export class PinVerifyDto {
  @IsString()
  @Length(4, 6)
  pin: string;
}
