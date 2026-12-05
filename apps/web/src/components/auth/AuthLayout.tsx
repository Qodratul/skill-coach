import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { Brand } from "../landing/shared";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-theme="skillcoach"
      className="min-h-screen bg-background text-foreground"
    >
      <header className="border-b border-base-300/70 bg-base-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8 lg:px-12">
          <Brand />
          <Link
            to="/#pertanyaan"
            className="rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-primary sm:text-sm"
          >
            Butuh bantuan?
          </Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-7 px-4 py-7 sm:px-8 sm:py-10 lg:grid-cols-2 lg:items-start lg:gap-16 lg:px-12 lg:py-14">
        {children}
      </main>
    </div>
  );
}
