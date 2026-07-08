"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  CheckCircle,
  Package,
  Clock,
  LogOut,
  RefreshCw,
  Bell,
  BarChart3,
  ShoppingCart,
  ShoppingBag,
  History,
  ChevronRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useDashboard } from "@/hooks/useDashboard";
import { useDashboardSync } from "@/hooks/useBackgroundSync";
import { useAuth } from "@/contexts/AuthContext";
import { useLogout } from "@/hooks/useLogout";
import dynamic from "next/dynamic";
import { cn } from "@/lib/cn";
import { Card, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { StockBadge, StockStatus } from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";

const modalLoading = () => (
  <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
    <div className="bg-card rounded-2xl p-6 flex items-center gap-3">
      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <span className="text-foreground">กำลังโหลด...</span>
    </div>
  </div>
);

// Dynamic imports for modals - loaded only when needed
const ShoppingListModal = dynamic(() => import("../../components/ShoppingListModal"), {
  ssr: false,
  loading: modalLoading,
});

const ProductModal = dynamic(() => import("../../components/ProductModal"), {
  ssr: false,
  loading: modalLoading,
});

type ModalFilter = "all" | "ok" | "lowStock" | "outOfStock";

// การ์ดสถิติ: ตัวเลขเป็นพระเอก จุดสีบอกสถานะ
const STAT_CARDS: Array<{
  key: "total" | "ok" | "lowStock" | "outOfStock";
  label: string;
  filter: ModalFilter;
  title: string;
  dot?: string;
}> = [
  { key: "total", label: "สินค้าทั้งหมด", filter: "all", title: "สินค้าทั้งหมด" },
  { key: "ok", label: "สถานะปกติ", filter: "ok", title: "สินค้าสถานะปกติ", dot: "bg-success" },
  { key: "lowStock", label: "ใกล้หมด", filter: "lowStock", title: "สินค้าใกล้หมด", dot: "bg-warning" },
  { key: "outOfStock", label: "หมดแล้ว", filter: "outOfStock", title: "สินค้าหมดแล้ว", dot: "bg-danger" },
];

const statusToBadge = (status: string): StockStatus =>
  status === "OUT_OF_STOCK" ? "out" : status === "LOW_STOCK" ? "low" : "ok";

const OwnerDashboard = () => {
  const { user } = useAuth();
  const { handleLogout, isLoggingOut } = useLogout();
  const { data: dashboardData, loading, error, refetch, isValidating } = useDashboard();
  const router = useRouter();

  // Enable background sync for dashboard
  useDashboardSync(true);

  const [showShoppingList, setShowShoppingList] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [productModalFilter, setProductModalFilter] = useState<ModalFilter>("all");
  const [productModalTitle, setProductModalTitle] = useState("");

  const handleRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const openProductModal = useCallback((filter: ModalFilter, title: string) => {
    setProductModalFilter(filter);
    setProductModalTitle(title);
    setShowProductModal(true);
  }, []);

  const memoizedData = useMemo(() => {
    if (!dashboardData) return null;

    return {
      formattedDate: new Date(dashboardData.lastUpdateDate).toLocaleDateString("th-TH"),
      summaryStats: dashboardData.summary,
    };
  }, [dashboardData]);

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-lg text-white">เกิดข้อผิดพลาดในการโหลดข้อมูล</p>
          <Button variant="secondary" onClick={handleRefresh}>ลองใหม่</Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-4 py-4 sm:py-6">
        {/* Header: แถบดำ + ข้อมูลอัปเดตล่าสุดในตัว */}
        <div className="bg-black rounded-2xl border border-zinc-800 mb-6 overflow-hidden anim-rise">
          <div className="h-1 bg-gradient-to-r from-zinc-600 via-zinc-300 to-zinc-600" />
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Image
                  src="/ns.logowhite.png"
                  alt="NS Logo"
                  width={64}
                  height={64}
                  className="object-contain flex-shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-2xl font-bold text-white truncate">
                    NS Coffee Dashboard
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
                    อัปเดตล่าสุด {memoizedData?.formattedDate || "-"} เวลา{" "}
                    {dashboardData?.lastUpdateTime || "--:--"} น. · โดย{" "}
                    {dashboardData?.updatedBy || "ระบบ"} · {user?.name || "ผู้ใช้"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setShowShoppingList(true)}
                  className="flex items-center gap-2 px-3.5 h-10 border border-zinc-700 hover:border-zinc-500 hover:bg-white/10 text-white text-sm font-semibold rounded-xl transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>รายการซื้อ</span>
                </button>
                <button
                  onClick={handleRefresh}
                  disabled={isValidating}
                  className="p-2.5 border border-zinc-700 hover:border-zinc-500 hover:bg-white/10 text-white rounded-xl transition-colors disabled:opacity-50"
                  title="รีเฟรชข้อมูล"
                >
                  <RefreshCw className={cn("w-4 h-4", isValidating && "animate-spin")} />
                </button>
                <button
                  onClick={() => router.push("/stock-history")}
                  className="p-2.5 border border-zinc-700 hover:border-zinc-500 hover:bg-white/10 text-white rounded-xl transition-colors"
                  title="ประวัติและแก้ไขสต็อก"
                >
                  <History className="w-4 h-4" />
                </button>
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="p-2.5 border border-zinc-700 hover:border-zinc-500 hover:bg-white/10 text-white rounded-xl transition-colors disabled:opacity-50"
                  title="ออกจากระบบ"
                >
                  <LogOut className={cn("w-4 h-4", isLoggingOut && "animate-spin")} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          {STAT_CARDS.map(({ key, label, filter, title, dot }, index) => (
            <button
              key={key}
              onClick={() => openProductModal(filter, title)}
              className="bg-card rounded-2xl p-4 sm:p-5 border border-border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all text-left anim-rise"
              style={{ animationDelay: `${80 + index * 70}ms` }}
            >
              <p className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground font-medium mb-1">
                {dot ? (
                  <span className={cn("w-2 h-2 rounded-full flex-shrink-0", dot)} />
                ) : (
                  <Package className="w-3.5 h-3.5 flex-shrink-0" />
                )}
                {label}
              </p>
              <p className="text-2xl sm:text-4xl font-bold text-foreground">
                {memoizedData?.summaryStats[key] || 0}
              </p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Low Stock Alerts */}
          <Card className="anim-rise" style={{ animationDelay: "300ms" }}>
            <CardHeader
              dark
              title={
                <span className="flex items-center gap-2">
                  <Bell className="w-4 h-4" />
                  แจ้งเตือนสินค้า
                  <span className="bg-zinc-700 text-white text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {dashboardData?.lowStockProducts?.length || 0}
                  </span>
                </span>
              }
              action={
                dashboardData?.lowStockProducts && dashboardData.lowStockProducts.length > 0 && (
                  <button
                    onClick={() => router.push("/stock-alerts")}
                    className="flex items-center gap-1 text-xs sm:text-sm text-zinc-400 hover:text-white font-medium transition-colors"
                  >
                    ดูทั้งหมด
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )
              }
            />

            {!dashboardData?.lowStockProducts || dashboardData.lowStockProducts.length === 0 ? (
              <EmptyState icon={CheckCircle} title="ไม่มีสินค้าที่ใกล้จะหมด" description="สต็อกทุกรายการอยู่ในเกณฑ์ปกติ" />
            ) : (
              <div className="divide-y divide-border max-h-96 overflow-y-auto scrollbar-thin px-4 sm:px-6">
                {dashboardData.lowStockProducts.slice(0, 10).map((product) => (
                  <div key={product.id} className="flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-lg hover:bg-muted transition-colors">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground text-sm sm:text-base truncate">
                        {product.name}
                      </p>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        คงเหลือ {product.currentStock} / ขั้นต่ำ {product.minStock} {product.unit}
                      </p>
                    </div>
                    <StockBadge status={statusToBadge(product.status)} className="flex-shrink-0" />
                  </div>
                ))}

                {dashboardData.lowStockProducts.length > 10 && (
                  <div className="text-center py-4">
                    <Button variant="secondary" size="sm" onClick={() => router.push("/stock-alerts")}>
                      ดูทั้งหมด {dashboardData.lowStockProducts.length} รายการ
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Today's Usage */}
          <Card className="anim-rise" style={{ animationDelay: "380ms" }}>
            <CardHeader
              dark
              title={
                <span className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  การใช้งานวันนี้
                  <span className="bg-zinc-700 text-white text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {dashboardData?.todayUsage?.length || 0}
                  </span>
                </span>
              }
              action={
                dashboardData?.todayUsage && dashboardData.todayUsage.length > 0 && (
                  <button
                    onClick={() => router.push("/daily-usage")}
                    className="flex items-center gap-1 text-xs sm:text-sm text-zinc-400 hover:text-white font-medium transition-colors"
                  >
                    ดูทั้งหมด
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )
              }
            />

            {!dashboardData?.todayUsage || dashboardData.todayUsage.length === 0 ? (
              <EmptyState icon={ShoppingCart} title="ยังไม่มีการใช้งานวันนี้" description="เมื่อพนักงานบันทึกสต็อก รายการใช้งานจะแสดงที่นี่" />
            ) : (
              <div className="divide-y divide-border max-h-96 overflow-y-auto scrollbar-thin px-4 sm:px-6">
                {dashboardData.todayUsage.slice(0, 10).map((item, index) => (
                  <div key={index} className="flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-lg hover:bg-muted transition-colors">
                    <p className="font-semibold text-foreground text-sm sm:text-base truncate min-w-0 flex-1">
                      {item.name}
                    </p>
                    <p className="text-sm text-muted-foreground flex-shrink-0">
                      ใช้ไป <span className="font-bold text-foreground">{item.used} {item.unit}</span>
                    </p>
                  </div>
                ))}

                {dashboardData.todayUsage.length > 10 && (
                  <div className="text-center py-4">
                    <Button variant="secondary" size="sm" onClick={() => router.push("/daily-usage")}>
                      ดูทั้งหมด {dashboardData.todayUsage.length} รายการ
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* Quick link ที่ไม่มีใน bottom nav */}
        <div className="mt-4 sm:mt-6 flex flex-wrap gap-3 anim-fade" style={{ animationDelay: "500ms" }}>
          <Button variant="secondary" size="sm" onClick={() => router.push("/stock-history")}>
            <Clock className="w-4 h-4" />
            ประวัติ & แก้ไขสต็อก
          </Button>
          <Button variant="secondary" size="sm" onClick={() => router.push("/stock-alerts")}>
            <Bell className="w-4 h-4" />
            แจ้งเตือนสินค้า
          </Button>
          <Button variant="secondary" size="sm" onClick={() => router.push("/daily-usage")}>
            <BarChart3 className="w-4 h-4" />
            การใช้งานรายวัน
          </Button>
        </div>
      </div>

      {/* Shopping List Modal */}
      <ShoppingListModal
        isOpen={showShoppingList}
        onClose={() => setShowShoppingList(false)}
        onStockUpdated={refetch}
      />

      {/* Product Modal */}
      <ProductModal
        isOpen={showProductModal}
        onClose={() => setShowProductModal(false)}
        filterType={productModalFilter}
        title={productModalTitle}
      />
    </div>
  );
};

export default OwnerDashboard;
