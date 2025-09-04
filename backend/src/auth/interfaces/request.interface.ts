import { Request } from 'express';

/**
 * Authenticated Request Interface
 * JWT guard tarafından doğrulanmış kullanıcı bilgilerini içeren request interface'i
 */
export interface AuthenticatedRequest extends Request {
  user: {
    id: number;
    sub: number; // Passport.js standardı
    email: string;
    role: string;
    firstName: string;
    lastName: string;
  };
}
