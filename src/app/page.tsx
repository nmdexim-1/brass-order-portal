"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Loader2 } from "lucide-react";

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.push("/catalog");
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const result = await login(email);
    if (result.success) {
      router.push("/catalog");
    } else {
      setError(result.error || "Login failed");
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) return null;

  return (
    <div className="min-h-screen flex">
      {/* Left side — branding with product hero */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        {/* Product image as full background */}
        <img
          src="/product-1.jpg"
          alt="Premium brass gauge parts"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Dark gradient overlay for text legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Logo at top */}
          <div>
            <img src="/logo.png" alt="NMD Exim" className="h-16 w-auto drop-shadow-lg" />
          </div>

          {/* Bottom content over the image */}
          <div className="space-y-6">
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-white drop-shadow-md">
              Precision brass components,<br />ordered effortlessly.
            </h1>
            <p className="text-base text-white/70 max-w-md leading-relaxed">
              Browse our catalog, add items to your cart, and place orders in seconds. Track every order from placement to delivery.
            </p>

            {/* Stats */}
            <div className="flex gap-10 pt-2">
              <div>
                <div className="text-3xl font-bold text-white">500+</div>
                <div className="text-sm text-white/50 mt-0.5">Products</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-white">24h</div>
                <div className="text-sm text-white/50 mt-0.5">Processing</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-white">98%</div>
                <div className="text-sm text-white/50 mt-0.5">On-time delivery</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side — login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <img src="/logo.png" alt="NMD Exim" className="h-14 w-auto" />
          </div>

          <div className="space-y-2 mb-8">
            <h2 className="text-2xl font-semibold tracking-tight">Welcome back</h2>
            <p className="text-muted-foreground">
              Sign in with your registered email to continue.
            </p>
          </div>

          <Card className="border-0 shadow-none">
            <CardContent className="p-0">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="h-11"
                    autoComplete="email"
                    autoFocus
                  />
                </div>

                {error && (
                  <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 text-sm font-medium"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Don&apos;t have an account?{" "}
            <span className="text-primary font-medium">Contact NMD Exim</span>
          </p>
        </div>
      </div>
    </div>
  );
}
