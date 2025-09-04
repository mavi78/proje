/**
 * Admin dashboard page
 * Sadece admin rolüne sahip kullanıcılar erişebilir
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
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  Settings,
  LogOut
} from "lucide-react";

/**
 * Admin dashboard content component
 */
function AdminDashboardContent() {
  const { user, logout } = useAuthStore();

  const stats = [
    {
      title: "Toplam Kullanıcı",
      value: "1,234",
      icon: Users,
      color: "text-blue-600",
    },
    {
      title: "Bugünkü Randevular",
      value: "45",
      icon: Calendar,
      color: "text-green-600",
    },
    {
      title: "Aylık Gelir",
      value: "₺45,230",
      icon: DollarSign,
      color: "text-purple-600",
    },
    {
      title: "Büyüme Oranı",
      value: "+12.5%",
      icon: TrendingUp,
      color: "text-orange-600",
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
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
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
        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + index * 0.1 }}
            >
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {stat.title}
                  </CardTitle>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Kullanıcı Yönetimi
              </CardTitle>
              <CardDescription>
                Kullanıcıları görüntüleyin ve yönetin
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">Kullanıcıları Görüntüle</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Randevu Yönetimi
              </CardTitle>
              <CardDescription>
                Randevuları onaylayın ve düzenleyin
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">Randevuları Görüntüle</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Sistem Ayarları
              </CardTitle>
              <CardDescription>
                Sistem ayarlarını yapılandırın
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">Ayarlara Git</Button>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}

/**
 * Admin dashboard page
 * AuthProvider ile korunmuş admin sayfası
 */
export default function AdminDashboardPage() {
  return (
    <AuthProvider requiredRole="ADMIN">
      <AdminDashboardContent />
    </AuthProvider>
  );
}