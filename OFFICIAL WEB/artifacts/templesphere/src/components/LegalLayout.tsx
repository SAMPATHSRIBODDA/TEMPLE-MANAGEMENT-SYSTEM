import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";

export function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-10 scroll-mt-24">
      <h2 className="text-xl font-bold mb-4 text-foreground">{title}</h2>
      <div className="text-muted-foreground text-sm leading-relaxed space-y-3">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc pl-5 space-y-2">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#EDE2CF]">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/40 text-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-[#EDE2CF] align-top">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Mail({ to }: { to: string }) {
  return (
    <a href={`mailto:${to}`} className="text-primary underline underline-offset-2">{to}</a>
  );
}

export function LegalLayout({
  title,
  summary,
  children,
}: {
  title: string;
  summary?: string;
  children: React.ReactNode;
}) {
  const [location] = useLocation();

  useEffect(() => {
    document.title = `${title} | ${LEGAL.brand}`;
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="pt-20 pb-10 bg-muted/20 border-b">
          <div className="container mx-auto px-4 md:px-8">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Legal</p>
              <h1 className="text-4xl font-bold tracking-tight mb-3">{title}</h1>
              {summary && <p className="text-muted-foreground max-w-2xl mb-3">{summary}</p>}
              <p className="text-sm text-muted-foreground">Last updated: {LEGAL.lastUpdated}</p>
            </motion.div>
          </div>
        </section>
        <section className="py-14 bg-background">
          <div className="container mx-auto px-4 md:px-8 grid gap-10 lg:grid-cols-[240px_1fr]">
            <aside className="lg:sticky lg:top-24 self-start">
              <nav aria-label="Legal documents" className="rounded-2xl border border-[#EDE2CF] bg-card p-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3 px-2">Policies</p>
                <ul className="space-y-1 text-sm">
                  {LEGAL_PAGES.map((p) => {
                    const active = location === p.href;
                    return (
                      <li key={p.href}>
                        <Link
                          href={p.href}
                          aria-current={active ? "page" : undefined}
                          className={`block rounded-lg px-2 py-2 transition-colors ${
                            active ? "bg-primary/10 text-primary font-semibold" : "text-muted-foreground hover:text-primary"
                          }`}
                        >
                          {p.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </aside>
            <article className="max-w-3xl">{children}</article>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
