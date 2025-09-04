/**
 * Beauty Salon Management System - Prisma Configuration
 * Modern Prisma 7 uyumlu konfigürasyon dosyası
 *
 * Bu dosya Prisma CLI'ın nasıl çalışacağını ve veritabanı işlemlerini
 * nasıl yöneteceğini belirler. Package.json'dan taşınan konfigürasyonları
 * ve gelişmiş ayarları içerir.
 */

import path from 'node:path';
import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';

// .env dosyasını yükle
config();

export default defineConfig({
  /**
   * Schema dosyasının konumu
   * Prisma schema dosyasının tam yolunu belirtir
   */
  schema: path.join('prisma', 'schema.prisma'),

  /**
   * Migration konfigürasyonu
   * Veritabanı migration'larının nasıl yönetileceğini belirler
   */
  migrations: {
    /**
     * Migration dosyalarının saklanacağı dizin
     */
    path: path.join('prisma', 'migrations'),

    /**
     * Seed script konfigürasyonu
     * Prisma 7 uyumlu tsx kullanımı ile
     */
    seed: 'tsx prisma/seed.ts',
  },

  /**
   * Experimental özellikler
   * Gelişmiş Prisma özelliklerini etkinleştirir
   */
  experimental: {
    /**
     * Driver adapter desteği
     * Farklı veritabanı driver'ları için gerekli
     */
    adapter: false, // Şu an için kapalı, gerektiğinde açılabilir
  },
});
