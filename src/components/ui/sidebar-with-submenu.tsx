"use client";

import { cn } from "@/lib/utils";
import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

interface SidebarItem {
  icon: ReactNode;
  label: string;
  href?: string;
  onClick?: () => void;
  submenu?: SidebarItem[];
}

interface SidebarContextValue {
  openSubmenu: string | null;
  setOpenSubmenu: (label: string | null) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used within Sidebar");
  return ctx;
}

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  return (
    <SidebarContext.Provider value={{ openSubmenu, setOpenSubmenu }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function Sidebar({
  items,
  className,
  children,
}: {
  items?: SidebarItem[];
  className?: string;
  children?: ReactNode;
}) {
  return (
    <aside
      className={cn(
        "flex h-full w-64 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)]",
        className,
      )}
    >
      {children}
      {items && (
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {items.map((item) => (
              <SidebarNavItem key={item.label} item={item} />
            ))}
          </ul>
        </nav>
      )}
    </aside>
  );
}

function SidebarNavItem({ item }: { item: SidebarItem }) {
  const { openSubmenu, setOpenSubmenu } = useSidebar();
  const hasSubmenu = item.submenu && item.submenu.length > 0;
  const isOpen = openSubmenu === item.label;

  if (hasSubmenu) {
    return (
      <li>
        <button
          type="button"
          onClick={() => setOpenSubmenu(isOpen ? null : item.label)}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
            "text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]",
          )}
        >
          <span className="flex h-5 w-5 items-center justify-center">
            {item.icon}
          </span>
          <span className="flex-1 text-left">{item.label}</span>
          <svg
            className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")}
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div
          className={cn(
            "grid transition-all duration-300",
            isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <ul className="mt-1 space-y-1 overflow-hidden pl-10">
            {item.submenu?.map((sub) => (
              <li key={sub.label}>
                <button
                  type="button"
                  onClick={sub.onClick}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    "text-[var(--color-text-3)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]",
                  )}
                >
                  {sub.icon && (
                    <span className="flex h-4 w-4 items-center justify-center">
                      {sub.icon}
                    </span>
                  )}
                  <span>{sub.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        onClick={item.onClick}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
          "text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]",
        )}
      >
        <span className="flex h-5 w-5 items-center justify-center">
          {item.icon}
        </span>
        <span>{item.label}</span>
      </button>
    </li>
  );
}
