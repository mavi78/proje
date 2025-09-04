import { SetMetadata } from '@nestjs/common';

/**
 * API versiyonu belirlemek için decorator
 * @param version - API versiyonu (örn: '1', '2')
 */
export const ApiVersion = (version: string) => SetMetadata('version', version);

/**
 * API versiyonları enum'u
 */
export enum ApiVersions {
  V1 = '1',
  V2 = '2',
}

/**
 * Varsayılan API versiyonu
 */
export const DEFAULT_API_VERSION = ApiVersions.V1;
