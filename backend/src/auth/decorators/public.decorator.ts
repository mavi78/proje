import { SetMetadata } from '@nestjs/common';

/**
 * Public decorator
 * Bu decorator ile işaretlenen endpoint'ler authentication gerektirmez
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
