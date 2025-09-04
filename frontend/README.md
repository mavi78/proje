# Beauty Salon Frontend

Modern ve lüks bayan kuaför salonu için Next.js 15 tabanlı frontend uygulaması.

## Teknoloji Stack

- **Next.js 15+**: App Router, Server Components, SSR/SSG
- **TypeScript**: Strict mode ile type safety
- **Tailwind CSS v4**: @theme directive ve OKLCH renk sistemi
- **React 19**: En son React özellikleri
- **Inter, Playfair Display, Cinzel**: Lüks tipografi sistemi

## Özellikler

- 🎨 Modern ve şık tasarım (Rose Gold, Lavender, Champagne Gold renk paleti)
- 📱 Responsive tasarım (mobil, tablet, desktop)
- ⚡ Next.js 15 ile optimize edilmiş performans
- 🔒 TypeScript ile type safety
- 🎭 Tailwind CSS v4 ile modern styling
- 🌟 Lüks salon temasına uygun animasyonlar

## Geliştirme

### Gereksinimler

- Node.js 18+
- npm veya yarn

### Kurulum

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev
```

Tarayıcınızda [http://localhost:3000](http://localhost:3000) adresini açın.

### Komutlar

```bash
# Geliştirme sunucusu (Turbopack ile)
npm run dev

# Production build
npm run build

# Production sunucusu
npm start

# Linting
npm run lint
npm run lint:fix

# Code formatting
npm run format
npm run format:check

# Type checking
npm run type-check
```

## Proje Yapısı

```
src/
├── app/                    # Next.js 15 App Router
│   ├── (auth)/            # Authentication routes
│   ├── (dashboard)/       # Dashboard routes
│   ├── appointments/      # Randevu sayfaları
│   ├── services/          # Hizmetler sayfası
│   ├── gallery/           # Galeri sayfası
│   └── about/             # Hakkımızda sayfası
├── components/            # React bileşenleri
│   ├── ui/               # Temel UI bileşenleri
│   ├── forms/            # Form bileşenleri
│   ├── layout/           # Layout bileşenleri
│   └── features/         # Özellik-specific bileşenler
├── lib/                  # Utility fonksiyonları
├── hooks/                # Custom React hooks
├── stores/               # State management
├── types/                # TypeScript type definitions
└── __tests__/            # Test dosyaları
```

## Renk Paleti

### Primary (Rose Gold)

- 50: `oklch(0.98 0.02 30.5)`
- 500: `oklch(0.65 0.185 30.5)`
- 900: `oklch(0.35 0.12 30.5)`

### Secondary (Lavender)

- 50: `oklch(0.98 0.02 325.8)`
- 500: `oklch(0.63 0.195 325.8)`
- 900: `oklch(0.33 0.13 325.8)`

### Accent (Champagne Gold)

- 50: `oklch(0.98 0.02 100.5)`
- 500: `oklch(0.68 0.185 100.5)`
- 900: `oklch(0.38 0.12 100.5)`

## Tipografi

- **Heading**: Playfair Display (serif)
- **Body**: Inter (sans-serif)
- **Luxury**: Cinzel (serif)

## Environment Variables

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_WS_URL=http://localhost:3001
NODE_ENV=development
```

## Deployment

Bu proje Vercel, Netlify veya herhangi bir Next.js destekleyen platformda deploy edilebilir.

```bash
# Production build
npm run build

# Build'i test et
npm start
```
