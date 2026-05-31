import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/Logo";

export const metadata = {
  title: "Sign in — LiveLuxe Owner Portal",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="bg-charcoal">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-6">
          <Logo />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h1 className="font-heading text-2xl font-bold text-charcoal">Owner Portal</h1>
            <p className="mt-2 text-sm text-charcoal/60">
              Sign in to view your property performance, bookings and statements.
            </p>
          </div>
          <div className="ll-card p-6 sm:p-8">
            <Suspense fallback={null}>
              <LoginForm />
            </Suspense>
          </div>
          <p className="mt-6 text-center text-xs text-charcoal/40">
            LiveLuxe · Melbourne short-stay management
          </p>
        </div>
      </main>
    </div>
  );
}
