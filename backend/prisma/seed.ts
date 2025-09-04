/**
 * Beauty Salon Management System - Database Seed
 * Bu dosya veritabanını başlangıç verileri ile doldurur
 * Prisma 7 uyumlu modern seed implementasyonu
 *
 * Artık prisma.config.ts dosyasından yönetilen seed script
 * tsx ile çalıştırılır ve modern ES modules desteği sağlar
 */

import {
  PrismaClient,
  UserRole,
  AppointmentStatus,
  DayOfWeek,
  PaymentMethod,
  PaymentStatus,
  MediaType,
  ReviewStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Prisma Client'ı performans optimizasyonları ile başlat
// Prisma 7 ile gelen gelişmiş logging ve error handling
const prisma = new PrismaClient({
  log: [
    { level: 'query', emit: 'event' },
    { level: 'info', emit: 'stdout' },
    { level: 'warn', emit: 'stdout' },
    { level: 'error', emit: 'stdout' },
  ],
  errorFormat: 'pretty',
});

// Query logging için event listener (Prisma 7 özelliği)
prisma.$on('query', (e) => {
  console.log('Query: ' + e.query);
  console.log('Duration: ' + e.duration + 'ms');
});

/**
 * Ana seed fonksiyonu
 * Tüm başlangıç verilerini oluşturur
 */
async function main() {
  console.log('🌱 Veritabanı seed işlemi başlatılıyor...');

  // Şifreleri hash'le
  const hashedPassword = await bcrypt.hash('123456', 12);

  // 1. Admin kullanıcısı oluştur (upsert ile)
  console.log('👤 Admin kullanıcısı oluşturuluyor...');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@beautysalon.com' },
    update: {},
    create: {
      email: 'admin@beautysalon.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      phone: '+90 555 000 0001',
      role: UserRole.ADMIN,
    },
  });

  // 2. Çalışan kullanıcıları oluştur (upsert ile)
  console.log('👥 Çalışan kullanıcıları oluşturuluyor...');
  const staffUser1 = await prisma.user.upsert({
    where: { email: 'ayse@beautysalon.com' },
    update: {},
    create: {
      email: 'ayse@beautysalon.com',
      password: hashedPassword,
      firstName: 'Ayşe',
      lastName: 'Yılmaz',
      phone: '+90 555 000 0002',
      role: UserRole.STAFF,
    },
  });

  const staffUser2 = await prisma.user.upsert({
    where: { email: 'fatma@beautysalon.com' },
    update: {},
    create: {
      email: 'fatma@beautysalon.com',
      password: hashedPassword,
      firstName: 'Fatma',
      lastName: 'Kaya',
      phone: '+90 555 000 0003',
      role: UserRole.STAFF,
    },
  });

  // 3. Çalışan profillerini oluştur (upsert ile)
  console.log('💼 Çalışan profilleri oluşturuluyor...');
  const staff1 = await prisma.staff.upsert({
    where: { userId: staffUser1.id },
    update: {},
    create: {
      userId: staffUser1.id,
      specialization: 'Saç Kesimi ve Boyama',
      isActive: true,
    },
  });

  const staff2 = await prisma.staff.upsert({
    where: { userId: staffUser2.id },
    update: {},
    create: {
      userId: staffUser2.id,
      specialization: 'Makyaj ve Cilt Bakımı',
      isActive: true,
    },
  });

  // 4. Müşteri kullanıcıları oluştur (upsert ile)
  console.log('🛍️ Müşteri kullanıcıları oluşturuluyor...');
  const customer1 = await prisma.user.upsert({
    where: { email: 'zeynep@example.com' },
    update: {},
    create: {
      email: 'zeynep@example.com',
      password: hashedPassword,
      firstName: 'Zeynep',
      lastName: 'Demir',
      phone: '+90 555 111 1111',
      role: UserRole.CUSTOMER,
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: 'elif@example.com' },
    update: {},
    create: {
      email: 'elif@example.com',
      password: hashedPassword,
      firstName: 'Elif',
      lastName: 'Özkan',
      phone: '+90 555 222 2222',
      role: UserRole.CUSTOMER,
    },
  });

  // 5. Hizmetleri oluştur
  console.log('✂️ Hizmetler oluşturuluyor...');
  const services = await Promise.all([
    prisma.service.create({
      data: {
        name: 'Saç Kesimi',
        description: 'Profesyonel saç kesimi hizmeti',
        price: 150.0,
        duration: 60, // 60 dakika
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: 'Saç Boyama',
        description: 'Kaliteli boyalarla saç boyama',
        price: 300.0,
        duration: 120, // 120 dakika
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: 'Makyaj',
        description: 'Özel gün makyajı',
        price: 200.0,
        duration: 90, // 90 dakika
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: 'Cilt Bakımı',
        description: 'Profesyonel cilt bakım tedavisi',
        price: 250.0,
        duration: 75, // 75 dakika
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: 'Kaş Dizaynı',
        description: 'Kaş şekillendirme ve dizayn',
        price: 100.0,
        duration: 30, // 30 dakika
        isActive: true,
      },
    }),
  ]);

  // 6. Çalışma saatlerini oluştur
  console.log('🕐 Çalışma saatleri oluşturuluyor...');

  // Genel salon çalışma saatleri (Pazartesi-Cumartesi)
  const workingDays = [
    DayOfWeek.MONDAY,
    DayOfWeek.TUESDAY,
    DayOfWeek.WEDNESDAY,
    DayOfWeek.THURSDAY,
    DayOfWeek.FRIDAY,
    DayOfWeek.SATURDAY,
  ];

  for (const day of workingDays) {
    await prisma.workingHours.create({
      data: {
        dayOfWeek: day,
        startTime: '09:00',
        endTime: '19:00',
        isSpecialDay: false,
      },
    });
  }

  // Çalışan 1 için özel çalışma saatleri
  for (const day of workingDays) {
    await prisma.workingHours.create({
      data: {
        staffId: staff1.id,
        dayOfWeek: day,
        startTime: '09:00',
        endTime: '18:00',
        isSpecialDay: false,
      },
    });
  }

  // Çalışan 2 için özel çalışma saatleri
  for (const day of workingDays) {
    await prisma.workingHours.create({
      data: {
        staffId: staff2.id,
        dayOfWeek: day,
        startTime: '10:00',
        endTime: '19:00',
        isSpecialDay: false,
      },
    });
  }

  // 7. İndirimler oluştur (upsert ile)
  console.log('🎫 İndirimler oluşturuluyor...');
  const discounts = await Promise.all([
    prisma.discount.upsert({
      where: { code: 'YENIMUSTER' },
      update: {},
      create: {
        name: 'Yeni Müşteri İndirimi',
        code: 'YENIMUSTER',
        percentage: 20.0,
        validFrom: new Date('2024-01-01'),
        validTo: new Date('2024-12-31'),
        isActive: true,
      },
    }),
    prisma.discount.upsert({
      where: { code: 'OGRENCI' },
      update: {},
      create: {
        name: 'Öğrenci İndirimi',
        code: 'OGRENCI',
        percentage: 15.0,
        validFrom: new Date('2024-01-01'),
        validTo: new Date('2024-12-31'),
        isActive: true,
      },
    }),
    prisma.discount.upsert({
      where: { code: 'SABIT50' },
      update: {},
      create: {
        name: 'Sabit Tutar İndirimi',
        code: 'SABIT50',
        fixedAmount: 50.0,
        validFrom: new Date('2024-01-01'),
        validTo: new Date('2024-06-30'),
        isActive: true,
      },
    }),
  ]);

  // 8. Örnek randevular oluştur
  console.log('📅 Örnek randevular oluşturuluyor...');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(14, 0, 0, 0);

  const appointment1 = await prisma.appointment.create({
    data: {
      userId: customer1.id,
      serviceId: services[0].id, // Saç Kesimi
      staffId: staff1.id,
      appointmentDate: tomorrow,
      status: AppointmentStatus.CONFIRMED,
      notes: 'Müşteri kısa saç istiyor',
    },
  });

  const appointment2 = await prisma.appointment.create({
    data: {
      userId: customer2.id,
      serviceId: services[2].id, // Makyaj
      staffId: staff2.id,
      appointmentDate: nextWeek,
      status: AppointmentStatus.PENDING,
      notes: 'Düğün makyajı',
    },
  });

  // 9. Galeri öğeleri oluştur
  console.log('🖼️ Galeri öğeleri oluşturuluyor...');
  await Promise.all([
    prisma.gallery.create({
      data: {
        title: 'Saç Kesimi Örneği 1',
        description: 'Modern bob kesim',
        mediaUrl: '/images/gallery/hair-cut-1.jpg',
        mediaType: MediaType.IMAGE,
        isActive: true,
      },
    }),
    prisma.gallery.create({
      data: {
        title: 'Saç Boyama Örneği',
        description: 'Ombre saç boyama tekniği',
        mediaUrl: '/images/gallery/hair-color-1.jpg',
        mediaType: MediaType.IMAGE,
        isActive: true,
      },
    }),
    prisma.gallery.create({
      data: {
        title: 'Makyaj Örneği',
        description: 'Gece makyajı',
        mediaUrl: '/images/gallery/makeup-1.jpg',
        mediaType: MediaType.IMAGE,
        isActive: true,
      },
    }),
    prisma.gallery.create({
      data: {
        title: 'Salon Tanıtım Videosu',
        description: 'Salonumuzun genel tanıtımı',
        mediaUrl: '/videos/gallery/salon-intro.mp4',
        mediaType: MediaType.VIDEO,
        isActive: true,
      },
    }),
  ]);

  // 10. Müşteri notları oluştur
  console.log('📝 Müşteri notları oluşturuluyor...');
  await Promise.all([
    prisma.customerNote.create({
      data: {
        userId: customer1.id,
        staffId: staff1.id,
        note: 'Müşteri saçlarının çok hassas olduğunu belirtti. Yumuşak ürünler kullanılmalı.',
      },
    }),
    prisma.customerNote.create({
      data: {
        userId: customer2.id,
        staffId: staff2.id,
        note: 'Cilt tipi karma. Yağlı T bölgesi var, yanaklar kuru.',
      },
    }),
  ]);

  console.log('✅ Seed işlemi başarıyla tamamlandı!');
  console.log(`
📊 Oluşturulan veriler:
- ${await prisma.user.count()} kullanıcı
- ${await prisma.staff.count()} çalışan
- ${await prisma.service.count()} hizmet
- ${await prisma.workingHours.count()} çalışma saati kaydı
- ${await prisma.discount.count()} indirim
- ${await prisma.appointment.count()} randevu
- ${await prisma.gallery.count()} galeri öğesi
- ${await prisma.customerNote.count()} müşteri notu

🔑 Test kullanıcıları:
- Admin: admin@beautysalon.com / 123456
- Çalışan 1: ayse@beautysalon.com / 123456
- Çalışan 2: fatma@beautysalon.com / 123456
- Müşteri 1: zeynep@example.com / 123456
- Müşteri 2: elif@example.com / 123456
  `);
}

/**
 * Seed işlemini çalıştır ve hataları yakala
 */
main()
  .catch((e) => {
    console.error('❌ Seed işlemi sırasında hata oluştu:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
