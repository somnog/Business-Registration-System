
import { IsNotEmpty } from 'class-validator';

export class SubmitApplicationDto {
  @IsNotEmpty()
  businessId: string;
}
