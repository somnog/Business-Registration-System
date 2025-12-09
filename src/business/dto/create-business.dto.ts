import { IsNotEmpty, IsOptional, IsString, IsEnum, IsInt } from 'class-validator';
import { BusinessType } from '@prisma/client';

export class CreateBusinessDto {
  @IsNotEmpty()
  businessName: string;

  @IsEnum(BusinessType)
  businessType: BusinessType;

  @IsNotEmpty()
  industry: string;

  @IsNotEmpty()
  description: string;

  @IsNotEmpty()
  address: string;

  @IsNotEmpty()
  city: string;

  @IsNotEmpty()
  phoneNumber: string;

  @IsOptional()
  email?: string;

  @IsOptional()
  website?: string;

  @IsOptional()
  @IsInt()
  numberOfEmployees?: number;
}
