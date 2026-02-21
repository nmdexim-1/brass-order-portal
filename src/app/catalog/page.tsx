"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Plus,
  ShoppingCart,
  Trash2,
  Package,
  Loader2,
  CheckCircle2,
  ImageOff,
  Send,
} from "lucide-react";
import { toast } from "sonner";

interface InventoryItemDisplay {
  id: string;
  name: string;
  description: string;
  status: string;
  image: string | null;
  sku: string;
  category: string;
  unitPrice: number;
  stockQuantity: number;
}

export default function CatalogPage() {
  const { user, loading: authLoading } = useAuth();
  const {
    items: cartItems,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    totalItems,
  } = useCart();
  const router = useRouter();

  const [items, setItems] = useState<InventoryItemDisplay[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingItems, setLoadingItems] = useState(true);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    async function fetchInventory() {
      try {
        const res = await fetch("/api/inventory");
        const data = await res.json();
        setItems(data.items);
        setCategories(data.categories);
      } catch {
        toast.error("Failed to load inventory");
      } finally {
        setLoadingItems(false);
      }
    }
    if (user) fetchInventory();
  }, [user]);

  const filteredItems = items.filter((item) => {
    const matchesCategory =
      selectedCategory === "all" || item.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const handleAddToCart = (item: InventoryItemDisplay) => {
    const qty = quantities[item.id] || 1;
    addItem({
      recordId: item.id,
      itemName: item.name,
      sku: item.sku,
      unitPrice: item.unitPrice,
      quantity: qty,
      imageUrl: item.image || undefined,
    });
    setQuantities((prev) => ({ ...prev, [item.id]: 1 }));
    toast.success(`Added ${qty}x ${item.name} to cart`);
  };

  const handleSubmitOrder = async () => {
    if (!user || cartItems.length === 0) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: user.clientId,
          items: cartItems.map((ci) => ({
            itemId: ci.recordId,
            quantity: ci.quantity,
            notes: "",
          })),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Failed to submit order");
      } else {
        toast.success(
          `Order submitted! ${data.orderCount} line item(s) created.`
        );
        clearCart();
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const cartTotal = cartItems.reduce(
    (sum, ci) => sum + ci.unitPrice * ci.quantity,
    0
  );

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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Catalog</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Browse our inventory and add items to your order.
            </p>
          </div>
          {!loadingItems && (
            <p className="text-sm text-muted-foreground">
              {filteredItems.length} product{filteredItems.length !== 1 ? "s" : ""}
            </p>
          )}
        </div>

        {/* Search & filter bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, SKU, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10"
            />
          </div>
          <Select
            value={selectedCategory}
            onValueChange={setSelectedCategory}
          >
            <SelectTrigger className="w-full sm:w-[200px] h-10">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Product grid */}
        {loadingItems ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Package className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <p className="text-muted-foreground font-medium">
              No products found
            </p>
            <p className="text-sm text-muted-foreground/60 mt-1">
              Try adjusting your search or filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredItems.map((item) => {
              const inCart = cartItems.find((c) => c.recordId === item.id);
              return (
                <Card
                  key={item.id}
                  className="group overflow-hidden transition-all duration-200 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5"
                >
                  {/* Image */}
                  <div className="aspect-square bg-muted/50 relative overflow-hidden">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <ImageOff className="h-10 w-10 text-muted-foreground/30" />
                      </div>
                    )}
                    {inCart && (
                      <div className="absolute top-3 right-3">
                        <Badge className="bg-primary text-primary-foreground shadow-sm">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          In cart
                        </Badge>
                      </div>
                    )}
                    {item.stockQuantity <= 0 && (
                      <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px] flex items-center justify-center">
                        <Badge variant="secondary" className="text-sm">
                          Out of stock
                        </Badge>
                      </div>
                    )}
                  </div>

                  <CardContent className="p-4">
                    {/* Category + SKU */}
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="secondary" className="text-[10px] font-medium px-1.5 py-0">
                        {item.category}
                      </Badge>
                      {item.sku && (
                        <span className="text-[10px] text-muted-foreground">
                          {item.sku}
                        </span>
                      )}
                    </div>

                    {/* Name */}
                    <h3 className="font-semibold text-sm leading-snug mb-1 line-clamp-2 min-h-[2.5rem]">
                      {item.name}
                    </h3>

                    {/* Description */}
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                      {item.description || "No description available"}
                    </p>

                    {/* Price + Stock */}
                    <div className="flex items-center justify-between mb-4">
                      {item.unitPrice > 0 ? (
                        <span className="text-lg font-bold text-foreground">
                          ${item.unitPrice.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground italic">
                          Price on request
                        </span>
                      )}
                      {item.stockQuantity > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {item.stockQuantity.toLocaleString()} available
                        </span>
                      )}
                    </div>

                    {/* Add to cart controls */}
                    {item.stockQuantity > 0 && (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min={1}
                          max={item.stockQuantity}
                          value={quantities[item.id] || ""}
                          placeholder="Qty"
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "") {
                              setQuantities((prev) => ({ ...prev, [item.id]: 0 }));
                            } else {
                              const num = parseInt(val);
                              if (!isNaN(num) && num >= 0) {
                                setQuantities((prev) => ({
                                  ...prev,
                                  [item.id]: Math.min(item.stockQuantity, num),
                                }));
                              }
                            }
                          }}
                          onBlur={(e) => {
                            const num = parseInt(e.target.value);
                            if (!num || num < 1) {
                              setQuantities((prev) => ({ ...prev, [item.id]: 1 }));
                            }
                          }}
                          className="w-24 h-9 text-sm text-center [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                        <Button
                          onClick={() => handleAddToCart(item)}
                          size="sm"
                          className="flex-1 h-9 text-xs"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add to Cart
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Cart section */}
        <div id="cart" className="mt-16 scroll-mt-24">
          <div className="flex items-center gap-3 mb-6">
            <ShoppingCart className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold tracking-tight">
              Your Cart
            </h2>
            {totalItems > 0 && (
              <Badge variant="secondary" className="text-xs">
                {totalItems} item{totalItems !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>

          {cartItems.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <ShoppingCart className="h-10 w-10 text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground font-medium">
                  Your cart is empty
                </p>
                <p className="text-sm text-muted-foreground/60 mt-1">
                  Add items from the catalog above to get started.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y">
                  {cartItems.map((ci) => (
                    <div
                      key={ci.recordId}
                      className="flex items-center gap-4 p-4 sm:p-5"
                    >
                      {/* Image */}
                      <div className="h-14 w-14 rounded-lg bg-muted/50 overflow-hidden flex-shrink-0">
                        {ci.imageUrl ? (
                          <img
                            src={ci.imageUrl}
                            alt={ci.itemName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center">
                            <ImageOff className="h-5 w-5 text-muted-foreground/30" />
                          </div>
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">
                          {ci.itemName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          SKU: {ci.sku}
                          {ci.unitPrice > 0 && (
                            <span> &middot; ${ci.unitPrice.toFixed(2)} each</span>
                          )}
                        </p>
                      </div>

                      {/* Quantity */}
                      <Input
                        type="number"
                        min={1}
                        value={ci.quantity}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "") {
                            updateQuantity(ci.recordId, 1);
                          } else {
                            const num = parseInt(val);
                            if (!isNaN(num) && num >= 1) {
                              updateQuantity(ci.recordId, num);
                            }
                          }
                        }}
                        className="w-24 h-8 text-sm text-center [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />

                      {/* Line total */}
                      {ci.unitPrice > 0 && (
                        <span className="text-sm font-semibold w-20 text-right hidden sm:block">
                          ${(ci.unitPrice * ci.quantity).toFixed(2)}
                        </span>
                      )}

                      {/* Remove */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(ci.recordId)}
                        className="text-muted-foreground hover:text-destructive h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Footer */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCart}
                    className="text-muted-foreground"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear cart
                  </Button>

                  <div className="flex items-center gap-6">
                    {cartTotal > 0 && (
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Estimated total</p>
                        <p className="text-xl font-bold">${cartTotal.toFixed(2)}</p>
                      </div>
                    )}
                    <Button
                      onClick={handleSubmitOrder}
                      disabled={submitting}
                      size="lg"
                      className="min-w-[160px]"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          Submit Order
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
