import Link from "next/link"

export default function ClinicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4 md:px-0">
          <Link href="/clinic" className="font-heading text-2xl">
            Clinician desk
          </Link>
          <Link href="/" className="text-sm text-sidebar-foreground/80 underline-offset-4 hover:underline">
            Back to the patient file
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-6">{children}</main>
    </div>
  )
}
