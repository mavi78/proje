/**
 * Customer dashboard page
 * CUSTOMER, STAFF ve ADMIN rollü kullanıcılar erişebilir
 * AuthProvider ile korunmuş
 */
"use client";

import React from "react";
import { motion } from "framer-motion";
import { AuthProvider } from "@/components/providers/auth-provider";
import { useAuthStore } from "@/stores/auth-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Clock,
  Star,
  User,
  LogOut,
  Plus
} from "lucide-react";

/**
 * Customer dashboard content component
 */
function CustomerDashboardContent() {
  const { user, logout } = useAuthStore();

  const upcomingAppointments = [
    {
      id: 1,
      service: "Saç Kesimi",
      staff: "Ayşe Çalışkan",
      date: "2024-09-05",
      time: "10:00",
      status: "confirmed",
    },
    {
      id: 2,
      service: "Manikür",
      staff: "Zeynep Kaya",
      date: "2024-09-10",
      time: "14:30",
      status: "pending",
    },
  ];

  const recentServices = [
    {
      id: 1,
      service: "Saç Boyama",
      staff: "Ayşe Çalışkan",
      date: "2024-08-28",
      rating: 5,
    },
    {
      id: 2,
      service: "Saç Kesimi",
      staff: "Ayşe Çalışkan",
      date: "2024-08-15",
      rating: 5,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b bg-card"
      >
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <h1 className="text-2xl font-bold">Müşteri Paneli</h1>
              <p className="text-muted-foreground">
                Hoş geldiniz, {user?.firstName} {user?.lastName}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-4"
            >
              <Badge variant="secondary" className="px-3 py-1">
                {user?.role}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                Çıkış
              </Button>
            </motion.div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-8"
        >
          <Card>
            <CardHeader>
              <CardTitle>Hızlı İşlemler</CardTitle>
              <CardDescription>
                Randevu oluşturmak veya hizmetleri görüntülemek için
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Yeni Randevu Oluştur
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Randevularımı Görüntüle
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Upcoming Appointments */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Yaklaşan Randevular
              </CardTitle>
              <CardDescription>
                Önümüzdeki randevularınız
              </CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingAppointments.length > 0 ? (
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment, index) => (
                    <motion.div
                      key={appointment.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.1 }}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{appointment.date}</p>
                            <p className="text-sm text-muted-foreground">
                              {appointment.time}
                            </p>
                          </div>
                        </div>
                        <div>
                          <p className="font-medium">{appointment.service}</p>
                          <p className="text-sm text-muted-foreground">
                            {appointment.staff}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          appointment.status === "confirmed"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {appointment.status === "confirmed"
                          ? "Onaylandı"
                          : "Onay Bekliyor"}
                      </Badge>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground mb-4">
                    Henüz randevunuz bulunmuyor
                  </p>
                  <Button>Yeni Randevu Oluştur</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Services */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mb-8"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Geçmiş Hizmetler
              </CardTitle>
              <CardDescription>
                Aldığınız hizmetler ve değerlendirmeleriniz
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentServices.map((service, index) => (
                  <motion.div
                    key={service.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.9 + index * 0.1 }}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{service.service}</p>
                      <p className="text-sm text-muted-foreground">
                        {service.staff} • {service.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < service.rating
                              ? "text-yellow-400 fill-current"
                              : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Profile Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Toplam Randevu
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">24</div>
              <p className="text-xs text-muted-foreground">
                Bu yıldaki toplam randevu
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Favori Hizmet
              </CardTitle>
              <User className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Saç Kesimi</div>
              <p className="text-xs text-muted-foreground">
                En çok tercih ettiğiniz hizmet
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Ortalama Puan
              </CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">4.9</div>
              <p className="text-xs text-muted-foreground">
                Hizmet değerlendirme ortalamanız
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}

/**
 * Customer dashboard page
 * AuthProvider ile korunmuş customer sayfası
 */
export default function CustomerDashboardPage() {
  return (
    <AuthProvider requiredRole="CUSTOMER">
      <CustomerDashboardContent />
    </AuthProvider>
  );
}