import Link from "@/src/compat/Link";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-void text-primary flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Subtle Architectural Grid */}
      <div
        className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-accent) 1px, transparent 1px), linear-gradient(90deg, var(--color-accent) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <main className="relative z-10 w-full max-w-content mx-auto flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-6 px-4 py-1.5 border border-glass-border rounded-lg bg-card flex items-center gap-2"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
            Storefront Maintenance
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="text-6xl sm:text-7xl md:text-9xl font-display font-bold tracking-tight leading-none mb-6 text-primary"
        >
          neverbe.
        </motion.h1>

        {/* Clean Progress Track */}
        <div className="w-full max-w-sm h-1.5 bg-surface rounded-full overflow-hidden mb-10 border border-glass-border">
          <motion.div
            className="h-full bg-accent w-1/2 origin-left rounded-full"
            animate={{ x: ["-100%", "200%"] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
          />
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="space-y-3 max-w-lg"
        >
          <h2 className="font-display text-xl md:text-2xl font-bold tracking-tight text-primary m-0">
            System Upgrade In Progress
          </h2>
          <p className="text-secondary font-medium text-xs md:text-sm leading-relaxed m-0">
            We are fine-tuning our studio storefront for a faster shopping experience. We&apos;ll be back online shortly.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="mt-8"
        >
          <a
            href="mailto:support@neverbe.lk"
            className="commerce-primary"
          >
            <span>Contact Support</span>
            <ArrowRight size={16} />
          </a>
        </motion.div>
      </main>

      <footer className="absolute bottom-8 w-full text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-px bg-glass-border" />
          <p className="font-mono text-[10px] font-bold uppercase text-muted tracking-[0.25em] m-0">
            &copy; {new Date().getFullYear()} neverbe. Sri Lanka
          </p>
        </div>
      </footer>
    </div>
  );
}
