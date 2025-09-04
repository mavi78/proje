/**
 * Salon temasına özel component variant'ları
 * Bu dosya beauty salon için özelleştirilmiş UI component'lerini içerir
 */

import Image from "next/image";
import { Button } from "./button";
import { Card } from "./card";
import { Badge } from "./badge";
import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

/**
 * Salon Button Variants - Lüks salon temasına uygun buton stilleri
 */
const salonButtonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        luxury:
          "bg-gradient-luxury text-white shadow-luxury hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5",
        elegant:
          "bg-gradient-elegant text-primary-900 border border-primary-200 hover:bg-primary-50 shadow-elegant",
        rosegold:
          "bg-primary-500 text-white hover:bg-primary-600 shadow-md hover:shadow-lg",
        lavender:
          "bg-secondary-500 text-white hover:bg-secondary-600 shadow-md hover:shadow-lg",
        champagne:
          "bg-accent-500 text-white hover:bg-accent-600 shadow-md hover:shadow-lg",
        outline:
          "border border-primary-300 bg-transparent hover:bg-primary-50 text-primary-700",
        ghost: "hover:bg-primary-50 text-primary-700 hover:text-primary-900",
      },
      size: {
        sm: "h-8 rounded-md px-3 text-xs",
        default: "h-9 px-4 py-2",
        lg: "h-10 rounded-md px-8",
        xl: "h-12 rounded-lg px-10 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "luxury",
      size: "default",
    },
  }
);

/**
 * Salon Card Variants - Salon hizmetleri ve içerik için özel kart stilleri
 */
const salonCardVariants = cva(
  "rounded-xl border bg-card text-card-foreground shadow transition-all duration-300",
  {
    variants: {
      variant: {
        service:
          "border-primary-200 bg-gradient-elegant hover:shadow-luxury hover:-translate-y-1 cursor-pointer",
        testimonial:
          "border-secondary-200 bg-white shadow-elegant hover:shadow-lg",
        gallery:
          "border-accent-200 bg-white overflow-hidden hover:shadow-xl hover:scale-105 transition-transform duration-300",
        pricing:
          "border-primary-300 bg-gradient-warm text-white shadow-lg hover:shadow-xl",
        staff:
          "border-neutral-200 bg-white shadow-md hover:shadow-luxury hover:-translate-y-2",
        appointment:
          "border-success-200 bg-success-50 shadow-sm hover:shadow-md",
      },
      padding: {
        none: "p-0",
        sm: "p-4",
        default: "p-6",
        lg: "p-8",
        xl: "p-10",
      },
    },
    defaultVariants: {
      variant: "service",
      padding: "default",
    },
  }
);

/**
 * Salon Badge Variants - Durum ve kategori gösterimi için özel badge'ler
 */
const salonBadgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        appointment:
          "border-success-200 bg-success-100 text-success-800 hover:bg-success-200",
        pending:
          "border-warning-200 bg-warning-100 text-warning-800 hover:bg-warning-200",
        cancelled:
          "border-error-200 bg-error-100 text-error-800 hover:bg-error-200",
        completed:
          "border-primary-200 bg-primary-100 text-primary-800 hover:bg-primary-200",
        vip: "border-accent-200 bg-gradient-luxury text-white shadow-md",
        new: "border-secondary-200 bg-secondary-100 text-secondary-800 hover:bg-secondary-200",
        popular: "border-primary-300 bg-primary-500 text-white shadow-sm",
      },
      size: {
        sm: "px-2 py-0.5 text-xs",
        default: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "appointment",
      size: "default",
    },
  }
);

/**
 * Salon Button Component - Lüks salon temasına uygun buton
 */
export interface SalonButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof salonButtonVariants> {
  asChild?: boolean;
}

export function SalonButton({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: SalonButtonProps) {
  return (
    <Button
      className={cn(salonButtonVariants({ variant, size, className }))}
      asChild={asChild}
      {...props}
    />
  );
}

/**
 * Salon Card Component - Salon içerikleri için özelleştirilmiş kart
 */
export interface SalonCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof salonCardVariants> {}

export function SalonCard({
  className,
  variant,
  padding,
  ...props
}: SalonCardProps) {
  return (
    <Card
      className={cn(salonCardVariants({ variant, padding, className }))}
      {...props}
    />
  );
}

/**
 * Salon Badge Component - Durum ve kategori gösterimi için özel badge
 */
export interface SalonBadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof salonBadgeVariants> {}

export function SalonBadge({
  className,
  variant,
  size,
  ...props
}: SalonBadgeProps) {
  return (
    <Badge
      className={cn(salonBadgeVariants({ variant, size, className }))}
      {...props}
    />
  );
}

/**
 * Salon Service Card - Hizmet gösterimi için özel kart component'i
 */
export interface SalonServiceCardProps
  extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description: string;
  price: string;
  duration: string;
  image?: string;
  isPopular?: boolean;
  isNew?: boolean;
}

export function SalonServiceCard({
  title,
  description,
  price,
  duration,
  image,
  isPopular = false,
  isNew = false,
  className,
  ...props
}: SalonServiceCardProps) {
  return (
    <SalonCard
      variant="service"
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      {/* Popüler veya yeni badge'i */}
      {(isPopular || isNew) && (
        <div className="absolute top-4 right-4 z-10">
          <SalonBadge variant={isPopular ? "popular" : "new"}>
            {isPopular ? "Popüler" : "Yeni"}
          </SalonBadge>
        </div>
      )}

      {/* Hizmet görseli */}
      {image && (
        <div className="relative aspect-video w-full overflow-hidden rounded-t-xl">
          <Image
            src={image}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 hover:scale-110"
          />
        </div>
      )}

      {/* Hizmet içeriği */}
      <div className="p-6">
        <div className="mb-2 flex items-start justify-between">
          <h3 className="font-luxury text-primary-900 text-xl font-semibold">
            {title}
          </h3>
          <span className="text-accent-600 text-lg font-bold">{price}</span>
        </div>

        <p className="mb-4 line-clamp-2 text-sm text-neutral-600">
          {description}
        </p>

        <div className="flex items-center justify-between">
          <span className="text-xs text-neutral-500">Süre: {duration}</span>
          <SalonButton variant="rosegold" size="sm">
            Randevu Al
          </SalonButton>
        </div>
      </div>
    </SalonCard>
  );
}

/**
 * Salon Staff Card - Çalışan gösterimi için özel kart component'i
 */
export interface SalonStaffCardProps
  extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  title: string;
  specialties: string[];
  image?: string;
  rating?: number;
  experience?: string;
}

export function SalonStaffCard({
  name,
  title,
  specialties,
  image,
  rating,
  experience,
  className,
  ...props
}: SalonStaffCardProps) {
  return (
    <SalonCard
      variant="staff"
      className={cn("text-center", className)}
      {...props}
    >
      {/* Çalışan fotoğrafı */}
      {image && (
        <div className="relative mx-auto mb-4 h-24 w-24 overflow-hidden rounded-full">
          <Image src={image} alt={name} fill className="object-cover" />
        </div>
      )}

      {/* Çalışan bilgileri */}
      <div className="space-y-2">
        <h3 className="font-luxury text-primary-900 text-lg font-semibold">
          {name}
        </h3>
        <p className="text-secondary-600 text-sm">{title}</p>

        {experience && (
          <p className="text-xs text-neutral-500">{experience} deneyim</p>
        )}

        {rating && (
          <div className="flex items-center justify-center gap-1">
            <span className="text-accent-600 text-sm font-medium">
              {rating}
            </span>
            <span className="text-accent-400">★</span>
          </div>
        )}

        {/* Uzmanlık alanları */}
        <div className="flex flex-wrap justify-center gap-1">
          {specialties.map((specialty, index) => (
            <SalonBadge key={index} variant="new" size="sm">
              {specialty}
            </SalonBadge>
          ))}
        </div>
      </div>
    </SalonCard>
  );
}
