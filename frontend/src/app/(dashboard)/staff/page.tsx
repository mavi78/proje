/**
 * Staff dashboard page
 * STAFF ve ADMIN rollü kullanıcılar erişebilir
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
  Users,
  CheckCircle,
  AlertCircle,
  LogOut
} from "lucide-react";

/**
 * Staff dashboard content component
 */
function StaffDashboardContent() {
  const { user, logout } = useAuthStore();

  const todayAppointments = [
    {
      id: 1,
      customerName: "Ayşe Yılmaz",
      service: "Saç Kesimi",
      time: "10:00",
      status: "confirmed",
    },
    {
      id: 2,
      customerName: "Mehmet Demir",
      service: "Saç Boyama",
      time: "14:30",
      status: "pending",
    },
    {
      id: 3,
      customerName: "Zeynep Kaya",
      service: "Manikür",
      time: "16:00",
      status: "confirmed",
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
              <h1 className="text-2xl font-bold">Personel Dashboard</h1>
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
        {/* Today's Schedule */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-8"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Bugünkü Randevular
              </CardTitle>
              <CardDescription>
                Bugün için planlanan randevularınız
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {todayAppointments.map((appointment, index) => (
                  <motion.div
                    key={appointment.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + index * 0.1 }}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{appointment.time}</span>
                      </div>
                      <div>
                        <p className="font-medium">{appointment.customerName}</p>
                        <p className="text-sm text-muted-foreground">
                          {appointment.service}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          appointment.status === "confirmed"
                            ? "default"
                            : "secondary"
                        }
                        className="flex items-center gap-1"
                      >
                        {appointment.status === "confirmed" ? (
                          <CheckCircle className="h-3 w-3" />
                        ) : (
                          <AlertCircle className="h-3 w-3" />
                        )}
                        {appointment.status === "confirmed"
                          ? "Onaylandı"
                          : "Bekliyor"}
                      </Badge>
                      <Button size="sm" variant="outline">
                        Detaylar
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Bugünkü Randevular
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12</div>
              <p className="text-xs text-muted-foreground">
                +2 tanesi onay bekliyor
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Tamamlanan Hizmet
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">8</div>
              <p className="text-xs text-muted-foreground">
                Bugün toplam 8 hizmet
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Müşteri Memnuniyeti
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">4.8</div>
              <p className="text-xs text-muted-foreground">
                Ortalama puan
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}

/**
 * Staff dashboard page
 * AuthProvider ile korunmuş staff sayfası
 */
export default function StaffDashboardPage() {
  return (
    <AuthProvider requiredRole="STAFF">
      <StaffDashboardContent />
    </AuthProvider>
  );
}