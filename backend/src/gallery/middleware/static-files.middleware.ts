import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Static files middleware
 * Galeri dosyalarını serve etmek için
 */
@Injectable()
export class StaticFilesMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Sadece /uploads/gallery path'i için çalış
    if (!req.path.startsWith('/uploads/gallery')) {
      return next();
    }

    const filePath = path.join(
      process.cwd(),
      'uploads',
      req.path.replace('/uploads/', ''),
    );

    // Dosya var mı kontrol et
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Dosya bulunamadı' });
    }

    // Güvenlik kontrolü - sadece uploads/gallery altındaki dosyalara erişim
    const normalizedPath = path.normalize(filePath);
    const uploadsPath = path.join(process.cwd(), 'uploads', 'gallery');

    if (!normalizedPath.startsWith(uploadsPath)) {
      return res.status(403).json({ message: 'Erişim reddedildi' });
    }

    // Cache headers ekle
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // 1 yıl
    res.setHeader('ETag', `"${fs.statSync(filePath).mtime.getTime()}"`);

    // Content-Type belirle
    const ext = path.extname(filePath).toLowerCase();
    const contentTypes: { [key: string]: string } = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.avi': 'video/x-msvideo',
    };

    const contentType = contentTypes[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);

    // Dosyayı stream et
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  }
}
