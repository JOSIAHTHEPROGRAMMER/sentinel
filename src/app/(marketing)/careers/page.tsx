import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/marketing/page-intro";
import { Photo } from "@/components/marketing/photo";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Careers",
  description: "How the Sentinel team works, and whether we are hiring.",
};

const ways = [
  {
    title: "Write it down",
    text: "Definitions, decisions and trade-offs live in documents, so a new teammate can read why something works the way it does.",
  },
  {
    title: "Small and reviewed",
    text: "Changes are small and tested. Anything touching data isolation or outbound requests gets a second pair of eyes.",
  },
  {
    title: "Reliability is the product",
    text: "A monitoring tool that is wrong is worse than none, so correctness comes before new features.",
  },
];

export default function CareersPage() {
  return (
    <>
      <PageIntro
        title="Work on software people rely on when things break."
        description="Sentinel is a small project with a clear scope. This page explains how we work, and is honest about hiring."
      />

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:items-center md:gap-16">
        <Photo src="/images/workers-on-laptop.webp" />
        <div>
          <h2 className="text-xl font-semibold">How we work</h2>
          <div className="mt-5 space-y-5">
            {ways.map((item) => (
              <div key={item.title}>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="mt-1 text-fg-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:items-center md:gap-16">
          <div>
            <h2 className="text-xl font-semibold">Open positions</h2>
            <div className="mt-5 rounded-panel border border-border bg-surface p-5">
              <p className="text-sm font-medium">
                There are no open positions right now.
              </p>
              <p className="mt-1 text-sm text-fg-muted">
                We are not hiring at the moment. If that changes, roles will be
                listed here.
              </p>
            </div>
            <p className="mt-4 text-sm text-fg-muted">
              You are welcome to introduce yourself in the meantime.
            </p>
            <div className="mt-5">
              <Link
                href="/contact"
                className={buttonStyles({ variant: "secondary" })}
              >
                Get in touch
              </Link>
            </div>
          </div>
          <Photo src="/images/office.webp" />
        </div>
      </section>
    </>
  );
}
