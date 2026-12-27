import { IsEnum } from 'class-validator';
import { PlanWeb } from '../entities/web-store.types';

export class UpdatePlanWebDto {
  @IsEnum(PlanWeb, {
    message: `planWeb debe ser uno de: ${Object.values(PlanWeb).join(', ')}`,
  })
  planWeb: PlanWeb;
}
