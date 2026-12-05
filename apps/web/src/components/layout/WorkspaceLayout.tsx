import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Coins,
  FolderClosed,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useProfile, useLogout } from "../../api";
import { useAuthenticated } from "../../api/session";

export function WorkspaceLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useLogout();
  const { data: profile } = useProfile();
  const authenticated = useAuthenticated();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const links = [
    { path: "/dashboard", label: "Beranda", icon: Home },
    { path: "/projects", label: "Proyek", icon: FolderClosed },
    { path: "/billing", label: "Kuota", icon: Coins },
    { path: "/portfolio", label: "Portofolio", icon: LayoutGrid },
    { path: "/settings", label: "Pengaturan", icon: Settings },
    ...(profile?.isAdmin
      ? [{ path: "/admin/payments", label: "Admin", icon: ShieldCheck }]
      : []),
  ];

  const firstName = profile?.displayName || "Pengguna";
  const initial = profile?.displayName?.[0]?.toUpperCase() || "?";

  const isLinkActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClick);
      return () => document.removeEventListener("mousedown", handleClick);
    }
  }, [dropdownOpen]);

  if (!authenticated) return <Navigate to="/login" replace state={{ from: location }} />;

  function handleLogout() {
    logout();
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate("/login");
  }

  return (
    <div
      data-theme="skillcoach"
      className="min-h-screen bg-background pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0"
    >
      <header className="sticky top-0 z-40 border-b border-base-300/80 bg-base-100/95 shadow-sm shadow-foreground/[0.02] backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight"
          >
            <img
              src="/images/logo.svg"
              alt=""
              className="size-9 rounded-xl object-cover shadow-sm"
            />
            <span>skill coach</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 rounded-2xl bg-base-200/70 p-1 md:flex"
          >
            {links.map((link) => {
              const active = isLinkActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-base-100 font-semibold text-primary shadow-sm"
                      : "text-muted-foreground hover:text-primary"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop User Dropdown */}
          <div className="relative hidden md:block" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-medium text-foreground hover:bg-base-200"
            >
              <div className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                {initial}
              </div>
              <span>{firstName}</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-full z-30 mt-2 w-60 rounded-2xl border border-base-300 bg-base-100 py-2 shadow-xl">
                <div className="border-b border-base-300 px-4 py-2">
                  <p className="text-sm font-medium text-slate-900">
                    {profile?.displayName || "Pengguna"}
                  </p>
                  <p className="text-xs text-slate-500">{profile?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-foreground hover:bg-base-200"
                >
                  <LogOut className="size-4" />
                  Keluar
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label="Menu akun"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-xl p-2 text-primary hover:bg-secondary md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="size-6" />
            ) : (
              <Menu className="size-6" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-base-300 bg-base-100 px-5 py-3 shadow-lg md:hidden">
            <div className="mb-2 flex items-center gap-3 pb-2">
              <div className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                {initial}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {profile?.displayName || "Pengguna"}
                </p>
                <p className="text-xs text-slate-500">{profile?.email}</p>
              </div>
            </div>
            <nav
              aria-label="Menu akun"
              className="grid grid-cols-2 gap-2 border-t border-base-300 py-3"
            >
              {links.map((link) => {
                const Icon = link.icon;
                const active = isLinkActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium ${active ? "bg-secondary text-secondary-foreground" : "text-foreground hover:bg-base-200"}`}
                  >
                    <Icon className="size-4" /> {link.label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-foreground hover:bg-base-200"
            >
              <LogOut className="size-4" />
              Keluar
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-base-300 bg-base-100/95 px-2 pt-2 pb-[calc(.5rem+env(safe-area-inset-bottom))] shadow-[0_-8px_30px_-20px_rgba(32,24,73,.25)] backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-4">
          {links.slice(0, 3).map((link) => {
            const Icon = link.icon;
            const active = isLinkActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition ${
                  active
                    ? "font-semibold text-primary"
                    : "text-muted-foreground hover:text-primary"
                }`}
              >
                <Icon className="size-5" strokeWidth={active ? 2.2 : 1.75} />
                <span>{link.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium ${mobileMenuOpen ? "text-primary" : "text-muted-foreground"}`}
          >
            {mobileMenuOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
            <span>Lainnya</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
