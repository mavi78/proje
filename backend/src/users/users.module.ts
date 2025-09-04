import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Users Module - Kullanıcı yönetimi modülü
 * Kullanıcı CRUD operasyonları ve profil yönetimi
 */
@Module({
  controllers: [UsersController],
  providers: [UsersService, PrismaService],
  exports: [UsersService], // AuthModule'da kullanılmak üzere export edilir
})
export class UsersModule {}
