"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mic, ImageIcon, History, Home, Menu, X } from "lucide-react";
import styles from "./styles.module.css";

const NAV_ITEMS = [
  { href: "/", label: "首页", icon: Home },
  { href: "/interview", label: "智能访谈", icon: Mic },
  { href: "/gallery", label: "3D 展馆", icon: ImageIcon },
  { href: "/interview/history", label: "历史手稿", icon: History },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // 路由变化时关闭移动端菜单
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <nav
      className={`${styles.navbar} ${isScrolled ? styles.scrolled : ""}`}
      role="navigation"
      aria-label="主导航"
    >
      <div className={styles.inner}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoIcon}>✦</span>
          <span className={styles.logoText}>TimeScape</span>
        </Link>

        {/* 桌面端导航链接 */}
        <div className={styles.desktopLinks}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${
                  isActive(item.href) ? styles.active : ""
                }`}
              >
                <Icon size={16} className={styles.navIcon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* 移动端汉堡按钮 */}
        <button
          type="button"
          className={styles.menuButton}
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          aria-label={isMobileOpen ? "关闭菜单" : "打开菜单"}
        >
          {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* 移动端下拉菜单 */}
      {isMobileOpen && (
        <div className={styles.mobileMenu}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.mobileLink} ${
                  isActive(item.href) ? styles.active : ""
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
