"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartPulse } from "lucide-react";

export default function Footer() {
  const pathname = usePathname();

  // Internal routes detection (includes patients portal)
  const isInternalRoute = [
    "/patients",
    "/dashboard",
    "/add-medicine",
    "/upload",
    "/reminders",
    "/caregiver",
    "/report",
    "/consultation"
  ].some((path) => pathname.startsWith(path));

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (pathname === "/" && href.startsWith("/#")) {
      e.preventDefault();
      const id = href.replace("/#", "");
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.pushState(null, "", href);
      }
    }
  };

  return (
    <footer className="mt-auto border-t border-slate-200 dark:border-dark-border-subtle bg-slate-900 dark:bg-dark-bg-primary text-slate-300 dark:text-dark-text-muted print:hidden">
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Logo & Contact details */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="rounded-lg bg-teal-900 dark:bg-dark-card-primary border border-transparent dark:border-dark-border-subtle p-1.5 text-teal-400 dark:text-teal-primary">
                <HeartPulse className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">
                Care<span className="text-teal-400 dark:text-teal-primary">Companion</span> AI
              </span>
            </Link>
            <p className="text-xs text-slate-300 dark:text-dark-text-secondary">
              Providing medical compliance solutions and family monitoring frameworks to support dignified aging.
            </p>
            <div className="text-xs text-slate-300 dark:text-dark-text-secondary space-y-1">
              <p>📍 Metro Health Parkway, Suite 400</p>
              <p>📞 Adherence Helpline: 1-800-555-0199</p>
              <p>✉️ clinic-support@carecompanion.ai</p>
            </div>
          </div>

          {/* Navigation Links */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100 dark:text-white">
              {isInternalRoute ? "Patient Workspace" : "Platform Links"}
            </h3>
            {isInternalRoute ? (
              <ul className="mt-4 space-y-2 text-sm text-slate-300 dark:text-dark-text-secondary">
                <li>
                  <Link href="/dashboard" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Daily Schedule
                  </Link>
                </li>
                <li>
                  <Link href="/add-medicine" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Log New Medication
                  </Link>
                </li>
                <li>
                  <Link href="/upload" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Upload Prescription
                  </Link>
                </li>
                <li>
                  <Link href="/reminders" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Voice Reminders Setup
                  </Link>
                </li>
              </ul>
            ) : (
              <ul className="mt-4 space-y-2 text-sm text-slate-300 dark:text-dark-text-secondary">
                <li>
                  <Link href="/#hero" onClick={(e) => handleAnchorClick(e, "/#hero")} className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Home Overview
                  </Link>
                </li>
                <li>
                  <Link href="/#features" onClick={(e) => handleAnchorClick(e, "/#features")} className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Platform Features
                  </Link>
                </li>
                <li>
                  <Link href="/#how-it-works" onClick={(e) => handleAnchorClick(e, "/#how-it-works")} className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link href="/#about" onClick={(e) => handleAnchorClick(e, "/#about")} className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    About Adherence
                  </Link>
                </li>
              </ul>
            )}
          </div>

          {/* Caregiver Portal */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100 dark:text-white">
              {isInternalRoute ? "Portals & Summary" : "Get Started"}
            </h3>
            {isInternalRoute ? (
              <ul className="mt-4 space-y-2 text-sm text-slate-300 dark:text-dark-text-secondary">
                <li>
                  <Link href="/caregiver" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Caregiver Monitoring Panel
                  </Link>
                </li>
                <li>
                  <Link href="/consultation" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Consultation Summarizer
                  </Link>
                </li>
                <li>
                  <Link href="/report" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Doctor-Friendly Summary
                  </Link>
                </li>
                <li>
                  <Link href="/report" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Print Patient Report
                  </Link>
                </li>
              </ul>
            ) : (
              <ul className="mt-4 space-y-2 text-sm text-slate-300 dark:text-dark-text-secondary">
                <li>
                  <Link href="/patients" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Register New Account
                  </Link>
                </li>
                <li>
                  <Link href="/patients" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Select Patient File
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-teal-400 dark:hover:text-teal-highlight transition-colors">
                    Daily Schedule Tracker
                  </Link>
                </li>
              </ul>
            )}
          </div>
        </div>

        <div className="mt-12 border-t border-slate-800 dark:border-dark-border-subtle pt-6 flex flex-col md:flex-row justify-between items-center text-xs text-slate-400 dark:text-dark-text-muted">
          <p>© 2026 CareCompanion AI. Designed for elder independence and clinical adherence.</p>
          <div className="flex gap-4 mt-4 md:mt-0">
            <span>HIPAA Compliant Architecture</span>
            <span>•</span>
            <span>Real-time Medication Escalation</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
