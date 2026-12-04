import Image from "next/image";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

const facts = [
  "Checks each endpoint every minute up to once a day.",
  "Opens an incident after the number of failures you choose, dated from the first failed check.",
  "Keeps 90 days of check history.",
];

type AuthLayoutProps = {
  title: string;
  description: string;
  footer: ReactNode;
  children: ReactNode;
};

export function AuthLayout({
  title,
  description,
  footer,
  children,
}: AuthLayoutProps) {
  return (
    <main className="grid min-h-screen bg-bg text-fg lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Logo />

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-fg-muted">{description}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-6 text-sm text-fg-muted">{footer}</p>
        </div>
      </div>

      {/* Hidden below lg, so the photo is not downloaded on small screens */}
      <aside className="relative hidden overflow-hidden border-l border-border lg:block">
        <Image
          src="/images/auth_panel.webp"
          alt=""
          fill
          sizes="50vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black/85 via-black/40 to-black/10"
        />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="max-w-md text-lg font-semibold">
            Know when your endpoints fail, and when they recover.
          </p>
          <ul className="mt-5 max-w-md space-y-2 text-sm text-white/80">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
      </aside>
    </main>
  );
}
