"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  Package,
  ArrowRight,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  Factory,
  ClipboardList,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface OrderDisplay {
  id: string;
  orderReference: string;
  orderDate: string | null;
  itemName: string;
  quantity: number;
  status: string;
  notes: string;
}

const statusConfig: Record<
  string,
  { color: string; icon: React.ElementType }
> = {
  Pending: { color: "bg-amber-100 text-amber-800 border-amber-200", icon: Clock },
  Confirmed: { color: "bg-blue-100 text-blue-800 border-blue-200", icon: CheckCircle2 },
  "In Production": { color: "bg-violet-100 text-violet-800 border-violet-200", icon: Factory },
  Processing: { color: "bg-violet-100 text-violet-800 border-violet-200", icon: Factory },
  Shipped: { color: "bg-orange-100 text-orange-800 border-orange-200", icon: Truck },
  Delivered: { color: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: CheckCircle2 },
  Cancelled: { color: "bg-red-100 text-red-800 border-red-200", icon: XCircle },
};

function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || {
    color: "bg-gray-100 text-gray-800 border-gray-200",
    icon: Clock,
  };
  const Icon = config.icon;
  return (
    <Badge
      variant="outline"
      className={`${config.color} border font-medium gap-1 text-[11px]`}
    >
      <Icon className="h-3 w-3" />
      {status}
    </Badge>
  );
}

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderDisplay[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    async function fetchOrders() {
      if (!user) return;
      try {
        const res = await fetch(`/api/orders?clientName=${encodeURIComponent(user.clientName)}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to load orders");
        } else {
          setOrders(data.orders);
        }
      } catch {
        setError("Network error. Please try again.");
      } finally {
        setLoadingOrders(false);
      }
    }
    if (user) fetchOrders();
  }, [user]);

  // Stats
  const pending = orders.filter(
    (o) => o.status === "Pending" || o.status === "Confirmed"
  ).length;
  const inProgress = orders.filter(
    (o) => o.status === "In Production" || o.status === "Processing" || o.status === "Shipped"
  ).length;
  const completed = orders.filter((o) => o.status === "Delivered").length;

  const startEditing = (order: OrderDisplay) => {
    setEditingId(order.id);
    setEditQuantity(order.quantity);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditQuantity(0);
  };

  const saveQuantity = async (orderId: string) => {
    if (editQuantity < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, newQuantity: editQuantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update order");
      } else {
        toast.success(`Quantity updated from ${data.oldQuantity} to ${data.newQuantity}`);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, quantity: editQuantity } : o
          )
        );
        setEditingId(null);
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              My Orders
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Track and manage your order history.
            </p>
          </div>
          <Button onClick={() => router.push("/catalog")} size="sm">
            <Package className="h-4 w-4 mr-2" />
            New Order
          </Button>
        </div>

        {/* Stats cards */}
        {orders.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <Clock className="h-5 w-5 text-amber-700" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{pending}</p>
                  <p className="text-xs text-muted-foreground">Pending</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-violet-100 flex items-center justify-center flex-shrink-0">
                  <Truck className="h-5 w-5 text-violet-700" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{inProgress}</p>
                  <p className="text-xs text-muted-foreground">In Progress</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{completed}</p>
                  <p className="text-xs text-muted-foreground">Delivered</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Content */}
        {loadingOrders ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-destructive">{error}</p>
            </CardContent>
          </Card>
        ) : orders.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-20">
              <ClipboardList className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground font-medium mb-1">
                No orders yet
              </p>
              <p className="text-sm text-muted-foreground/60 mb-6">
                Place your first order from the catalog.
              </p>
              <Button onClick={() => router.push("/catalog")} size="sm">
                Browse Catalog
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Desktop table */}
            <Card className="hidden sm:block overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="font-medium">Reference</TableHead>
                    <TableHead className="font-medium">Date</TableHead>
                    <TableHead className="font-medium">Item</TableHead>
                    <TableHead className="font-medium text-right">Qty</TableHead>
                    <TableHead className="font-medium">Status</TableHead>
                    <TableHead className="font-medium">Notes</TableHead>
                    <TableHead className="font-medium w-[80px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium text-sm">
                        {order.orderReference}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {order.orderDate
                          ? new Date(order.orderDate).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )
                          : "--"}
                      </TableCell>
                      <TableCell className="text-sm">{order.itemName}</TableCell>
                      <TableCell className="text-sm text-right font-medium">
                        {editingId === order.id ? (
                          <Input
                            type="number"
                            min={1}
                            value={editQuantity}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              if (!isNaN(val) && val >= 0) setEditQuantity(val);
                              if (e.target.value === "") setEditQuantity(0);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveQuantity(order.id);
                              if (e.key === "Escape") cancelEditing();
                            }}
                            className="w-24 h-8 text-sm text-right ml-auto [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            autoFocus
                            disabled={saving}
                          />
                        ) : (
                          order.quantity.toLocaleString()
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.status} />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                        {order.notes || "--"}
                      </TableCell>
                      <TableCell>
                        {order.status === "Pending" && (
                          editingId === order.id ? (
                            <div className="flex items-center gap-1 justify-end">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-primary hover:text-primary"
                                onClick={() => saveQuantity(order.id)}
                                disabled={saving}
                              >
                                {saving ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                onClick={cancelEditing}
                                disabled={saving}
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                              onClick={() => startEditing(order)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          )
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>

            {/* Mobile cards */}
            <div className="sm:hidden space-y-3">
              {orders.map((order) => (
                <Card key={order.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-sm">
                          {order.orderReference}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {order.orderDate
                            ? new Date(order.orderDate).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                }
                              )
                            : ""}
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-sm">{order.itemName}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {editingId === order.id ? (
                        <>
                          <span className="text-xs text-muted-foreground">Qty:</span>
                          <Input
                            type="number"
                            min={1}
                            value={editQuantity}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              if (!isNaN(val) && val >= 0) setEditQuantity(val);
                              if (e.target.value === "") setEditQuantity(0);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveQuantity(order.id);
                              if (e.key === "Escape") cancelEditing();
                            }}
                            className="w-24 h-7 text-xs [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            autoFocus
                            disabled={saving}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-primary"
                            onClick={() => saveQuantity(order.id)}
                            disabled={saving}
                          >
                            {saving ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-muted-foreground"
                            onClick={cancelEditing}
                            disabled={saving}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <p className="text-xs text-muted-foreground">
                            Qty: {order.quantity.toLocaleString()}
                          </p>
                          {order.status === "Pending" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-primary"
                              onClick={() => startEditing(order)}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                    {order.notes && (
                      <p className="text-xs text-muted-foreground mt-2 border-t pt-2">
                        {order.notes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
