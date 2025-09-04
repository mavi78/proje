/**
 * Design System Test Sayfası
 * Tailwind CSS v4 @theme direktifi ile tanımlanan renk paleti ve tipografi sistemini test eder
 */
export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-neutral-50 p-8">
      <div className="mx-auto max-w-7xl space-y-12">
        {/* Header */}
        <div className="space-y-4 text-center">
          <h1 className="font-luxury text-gradient-luxury text-6xl">
            Beauty Salon Design System
          </h1>
          <p className="mx-auto max-w-2xl text-xl text-neutral-600">
            Tailwind CSS v4 @theme direktifi ile oluşturulan lüks salon tasarım
            sistemi
          </p>
        </div>

        {/* Color Palette */}
        <section className="space-y-8">
          <h2 className="font-heading text-4xl text-neutral-900">
            Renk Paleti
          </h2>

          {/* Primary Colors - Rose Gold */}
          <div className="space-y-4">
            <h3 className="font-heading text-2xl text-neutral-800">
              Primary - Rose Gold
            </h3>
            <div className="grid grid-cols-11 gap-2">
              {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map(
                shade => (
                  <div key={shade} className="space-y-2">
                    <div
                      className={`shadow-elegant h-16 w-full rounded-lg bg-primary-${shade}`}
                    />
                    <p className="text-center text-xs text-neutral-600">
                      {shade}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Secondary Colors - Lavender */}
          <div className="space-y-4">
            <h3 className="font-heading text-2xl text-neutral-800">
              Secondary - Lavender
            </h3>
            <div className="grid grid-cols-11 gap-2">
              {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map(
                shade => (
                  <div key={shade} className="space-y-2">
                    <div
                      className={`shadow-elegant h-16 w-full rounded-lg bg-secondary-${shade}`}
                    />
                    <p className="text-center text-xs text-neutral-600">
                      {shade}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Accent Colors - Champagne Gold */}
          <div className="space-y-4">
            <h3 className="font-heading text-2xl text-neutral-800">
              Accent - Champagne Gold
            </h3>
            <div className="grid grid-cols-11 gap-2">
              {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map(
                shade => (
                  <div key={shade} className="space-y-2">
                    <div
                      className={`shadow-elegant h-16 w-full rounded-lg bg-accent-${shade}`}
                    />
                    <p className="text-center text-xs text-neutral-600">
                      {shade}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        </section>

        {/* Typography System */}
        <section className="space-y-8">
          <h2 className="font-heading text-4xl text-neutral-900">
            Tipografi Sistemi
          </h2>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {/* Font Families */}
            <div className="space-y-4">
              <h3 className="font-heading text-2xl text-neutral-800">
                Font Aileleri
              </h3>
              <div className="space-y-3">
                <p className="font-heading text-xl">
                  Playfair Display - Başlıklar
                </p>
                <p className="font-body text-lg">Inter - Gövde Metni</p>
                <p className="font-luxury text-lg">Cinzel - Lüks Vurgu</p>
              </div>
            </div>

            {/* Font Sizes */}
            <div className="space-y-4">
              <h3 className="font-heading text-2xl text-neutral-800">
                Font Boyutları
              </h3>
              <div className="space-y-2">
                <p className="text-xs">Extra Small (xs)</p>
                <p className="text-sm">Small (sm)</p>
                <p className="text-base">Base</p>
                <p className="text-lg">Large (lg)</p>
                <p className="text-xl">Extra Large (xl)</p>
                <p className="text-2xl">2XL</p>
                <p className="text-3xl">3XL</p>
              </div>
            </div>
          </div>
        </section>

        {/* Gradients */}
        <section className="space-y-8">
          <h2 className="font-heading text-4xl text-neutral-900">Gradyanlar</h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="space-y-3">
              <div className="bg-gradient-luxury shadow-luxury h-24 rounded-xl"></div>
              <p className="text-center text-neutral-700">Luxury Gradient</p>
            </div>
            <div className="space-y-3">
              <div className="bg-gradient-elegant shadow-elegant h-24 rounded-xl"></div>
              <p className="text-center text-neutral-700">Elegant Gradient</p>
            </div>
            <div className="space-y-3">
              <div className="bg-gradient-warm shadow-luxury h-24 rounded-xl"></div>
              <p className="text-center text-neutral-700">Warm Gradient</p>
            </div>
          </div>
        </section>

        {/* Shadows */}
        <section className="space-y-8">
          <h2 className="font-heading text-4xl text-neutral-900">Gölgeler</h2>

          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <p className="text-center text-neutral-700">Small</p>
            </div>
            <div className="rounded-xl bg-white p-6 shadow-md">
              <p className="text-center text-neutral-700">Medium</p>
            </div>
            <div className="shadow-elegant rounded-xl bg-white p-6">
              <p className="text-center text-neutral-700">Elegant</p>
            </div>
            <div className="shadow-luxury rounded-xl bg-white p-6">
              <p className="text-center text-neutral-700">Luxury</p>
            </div>
          </div>
        </section>

        {/* Interactive Elements */}
        <section className="space-y-8">
          <h2 className="font-heading text-4xl text-neutral-900">
            Etkileşimli Elementler
          </h2>

          <div className="flex flex-wrap gap-4">
            <button className="bg-primary-500 shadow-elegant animate-luxury-hover rounded-lg px-6 py-3 text-white">
              Primary Button
            </button>
            <button className="bg-secondary-500 shadow-elegant animate-luxury-hover rounded-lg px-6 py-3 text-white">
              Secondary Button
            </button>
            <button className="bg-accent-500 shadow-elegant animate-luxury-hover rounded-lg px-6 py-3 text-white">
              Accent Button
            </button>
            <button className="bg-gradient-luxury shadow-luxury animate-luxury-hover rounded-lg px-6 py-3 text-white">
              Gradient Button
            </button>
          </div>
        </section>

        {/* Responsive Breakpoints */}
        <section className="space-y-8">
          <h2 className="font-heading text-4xl text-neutral-900">
            Responsive Breakpoints
          </h2>

          <div className="shadow-elegant rounded-xl bg-white p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              <div className="bg-primary-100 rounded-lg p-4 text-center">
                <p className="text-sm font-medium">xs: 475px+</p>
              </div>
              <div className="bg-secondary-100 rounded-lg p-4 text-center">
                <p className="text-sm font-medium">sm: 640px+</p>
              </div>
              <div className="bg-accent-100 rounded-lg p-4 text-center">
                <p className="text-sm font-medium">md: 768px+</p>
              </div>
              <div className="bg-primary-200 rounded-lg p-4 text-center">
                <p className="text-sm font-medium">lg: 1024px+</p>
              </div>
              <div className="bg-secondary-200 rounded-lg p-4 text-center">
                <p className="text-sm font-medium">xl: 1280px+</p>
              </div>
              <div className="bg-accent-200 rounded-lg p-4 text-center">
                <p className="text-sm font-medium">2xl: 1536px+</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
