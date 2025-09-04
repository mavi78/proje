/**
 * ShadCN/UI Component Test Sayfası
 * Yüklenen component'lerin doğru çalıştığını test etmek için
 */

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SalonButton,
  SalonBadge,
  SalonServiceCard,
  SalonStaffCard,
} from "@/components/ui/salon-variants";

export default function TestComponentsPage() {
  return (
    <div className="container mx-auto space-y-12 p-8">
      {/* Sayfa başlığı */}
      <div className="space-y-4 text-center">
        <h1 className="font-luxury text-gradient-luxury text-4xl font-bold">
          ShadCN/UI Component Test
        </h1>
        <p className="mx-auto max-w-2xl text-neutral-600">
          Beauty salon management sistemi için yüklenen ShadCN/UI
          component&apos;lerinin test sayfası
        </p>
      </div>

      {/* Temel Component'ler */}
      <section className="space-y-6">
        <h2 className="text-primary-900 text-2xl font-semibold">
          Temel Component&apos;ler
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Button Test */}
          <Card>
            <CardHeader>
              <CardTitle>Button Component</CardTitle>
              <CardDescription>Temel buton component&apos;i</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button>Default Button</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
            </CardContent>
          </Card>

          {/* Input Test */}
          <Card>
            <CardHeader>
              <CardTitle>Input Component</CardTitle>
              <CardDescription>Form input component&apos;i</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="Email adresiniz" />
              <Input type="password" placeholder="Şifreniz" />
              <Input disabled placeholder="Disabled input" />
            </CardContent>
          </Card>

          {/* Badge Test */}
          <Card>
            <CardHeader>
              <CardTitle>Badge Component</CardTitle>
              <CardDescription>Durum gösterici badge&apos;ler</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="destructive">Destructive</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Avatar Test */}
          <Card>
            <CardHeader>
              <CardTitle>Avatar Component</CardTitle>
              <CardDescription>Kullanıcı avatar&apos;ları</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-3">
                <Avatar>
                  <AvatarImage src="https://github.com/shadcn.png" />
                  <AvatarFallback>CN</AvatarFallback>
                </Avatar>
                <Avatar>
                  <AvatarFallback>AB</AvatarFallback>
                </Avatar>
              </div>
            </CardContent>
          </Card>

          {/* Skeleton Test */}
          <Card>
            <CardHeader>
              <CardTitle>Skeleton Component</CardTitle>
              <CardDescription>Loading skeleton&apos;ları</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-8 w-1/2" />
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Salon Özel Component'ler */}
      <section className="space-y-6">
        <h2 className="text-primary-900 text-2xl font-semibold">
          Salon Özel Component&apos;ler
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Salon Button Test */}
          <Card>
            <CardHeader>
              <CardTitle>Salon Button Variants</CardTitle>
              <CardDescription>Salon temasına özel butonlar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <SalonButton variant="luxury">Luxury Button</SalonButton>
              <SalonButton variant="elegant">Elegant Button</SalonButton>
              <SalonButton variant="rosegold">Rose Gold</SalonButton>
              <SalonButton variant="lavender">Lavender</SalonButton>
              <SalonButton variant="champagne">Champagne</SalonButton>
            </CardContent>
          </Card>

          {/* Salon Badge Test */}
          <Card>
            <CardHeader>
              <CardTitle>Salon Badge Variants</CardTitle>
              <CardDescription>
                Salon durumları için özel badge&apos;ler
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <SalonBadge variant="appointment">Randevu</SalonBadge>
                <SalonBadge variant="pending">Bekliyor</SalonBadge>
                <SalonBadge variant="completed">Tamamlandı</SalonBadge>
                <SalonBadge variant="cancelled">İptal</SalonBadge>
                <SalonBadge variant="vip">VIP</SalonBadge>
                <SalonBadge variant="popular">Popüler</SalonBadge>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Salon Service Cards */}
      <section className="space-y-6">
        <h2 className="text-primary-900 text-2xl font-semibold">
          Salon Hizmet Kartları
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <SalonServiceCard
            title="Saç Kesimi & Şekillendirme"
            description="Profesyonel saç kesimi ve şekillendirme hizmeti. Yüz şeklinize uygun modern kesimler."
            price="₺150"
            duration="45 dk"
            isPopular={true}
          />

          <SalonServiceCard
            title="Makyaj & Güzellik"
            description="Özel günleriniz için profesyonel makyaj hizmeti. Doğal ve şık görünüm."
            price="₺200"
            duration="60 dk"
            isNew={true}
          />

          <SalonServiceCard
            title="Cilt Bakımı"
            description="Derinlemesine cilt temizliği ve bakım hizmeti. Cildinizi yenileyin."
            price="₺180"
            duration="90 dk"
          />
        </div>
      </section>

      {/* Salon Staff Cards */}
      <section className="space-y-6">
        <h2 className="text-primary-900 text-2xl font-semibold">
          Salon Çalışan Kartları
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <SalonStaffCard
            name="Ayşe Yılmaz"
            title="Baş Kuaför"
            specialties={["Saç Kesimi", "Renklendirme", "Şekillendirme"]}
            rating={4.9}
            experience="8 yıl"
          />

          <SalonStaffCard
            name="Mehmet Demir"
            title="Güzellik Uzmanı"
            specialties={["Cilt Bakımı", "Makyaj"]}
            rating={4.8}
            experience="5 yıl"
          />

          <SalonStaffCard
            name="Zeynep Kaya"
            title="Nail Art Uzmanı"
            specialties={["Manikür", "Pedikür", "Nail Art"]}
            rating={4.7}
            experience="3 yıl"
          />

          <SalonStaffCard
            name="Can Özkan"
            title="Masaj Terapisti"
            specialties={["Masaj", "Aromaterapi"]}
            rating={4.9}
            experience="6 yıl"
          />
        </div>
      </section>

      {/* Component Installation Info */}
      <section className="bg-gradient-elegant rounded-xl p-8">
        <h2 className="text-primary-900 mb-4 text-2xl font-semibold">
          Yüklenen Component&apos;ler
        </h2>
        <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3 lg:grid-cols-5">
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Button
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Input
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Card
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Form
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Dialog
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Table
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Badge
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Avatar
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Skeleton
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-success-500 h-2 w-2 rounded-full"></div>
            Sonner (Toast)
          </div>
        </div>
      </section>
    </div>
  );
}
