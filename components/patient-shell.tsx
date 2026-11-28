"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Activity,
  CalendarDays,
  FolderOpen,
  Pill,
  ShieldPlus,
  Share2,
  SunMedium,
} from "lucide-react"
import { toast } from "sonner"

import { Choice } from "@/components/choice"
import { HouseholdProvider, useHousehold } from "@/components/household"
import { ShareDialog } from "@/components/share-dialog"
import { Button } from "@/components/ui/button"
import { ageFromDob } from "@/lib/dates"
import { cn } from "@/lib/utils"

const links = [
  { href: "/", label: "Timeline", icon: CalendarDays },
  { href: "/today", label: "Today", icon: SunMedium },
  { href: "/medications", label: "Meds", icon: Pill },
  { href: "/vitals", label: "Vitals", icon: Activity },
  { href: "/documents", label: "Files", icon: FolderOpen },
]

export function PatientShell({ children }: { children: React.ReactNode }) {
  return (
    <HouseholdProvider>
      <Frame>{children}</Frame>
    </HouseholdProvider>
  )
}

function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { patients, patient, select, reset, ephemeral } = useHousehold()

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="px-5 pt-6 pb-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-sidebar-primary font-heading text-lg text-sidebar-primary-foreground">
              Af
            </span>
            <span>
              <span className="block font-heading text-xl leading-none">AfyaFile</span>
              <span className="text-xs text-sidebar-foreground/70">Household health file</span>
            </span>
          </Link>
        </div>
        <div className="px-4 pb-4">
          <p className="px-1 pb-1.5 text-xs tracking-wide text-sidebar-foreground/70 uppercase">
            Person
          </p>
          <Choice
            tone="cover"
            value={patient.id}
            onChange={select}
            options={patients.map((item) => ({
              value: item.id,
              label: `${item.name} · ${item.role}`,
            }))}
          />
        </div>
        <nav className="grid gap-1 px-3">
          {links.map((link) => (
            <NavLink key={link.href} href={link.href} active={isActive(pathname, link.href)} dark>
              <link.icon />
              {link.label === "Meds" ? "Medications" : link.label === "Files" ? "Documents" : link.label}
            </NavLink>
          ))}
          <NavLink href="/emergency" active={pathname === "/emergency"} dark>
            <ShieldPlus />
            Emergency card
          </NavLink>
        </nav>
        <div className="mt-auto px-3 py-4">
          <Link
            href="/clinic"
            className="block rounded-lg bg-sidebar-accent px-3 py-2 text-sm text-sidebar-accent-foreground"
          >
            Clinician desk
          </Link>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
            <div className="min-w-0">
              <p className="font-heading text-xl leading-none md:hidden">AfyaFile</p>
              <p className="truncate text-sm text-muted-foreground md:text-base md:text-foreground">
                <span className="font-medium text-foreground">{patient.name}</span>
                <span>
                  {" "}
                  · {ageFromDob(patient.dob)} · {patient.bloodGroup}
                </span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                className="h-10"
                nativeButton={false}
                render={<Link href="/emergency" aria-label="Emergency card" />}
              >
                <ShieldPlus />
                <span className="sm:hidden">Card</span>
                <span className="hidden sm:inline">Emergency</span>
              </Button>
              <ShareDialog
                patient={patient}
                trigger={
                  <Button className="h-10">
                    <Share2 />
                    Share
                  </Button>
                }
              />
            </div>
          </div>
          <div className="border-t px-4 py-2 md:hidden">
            <Choice
              value={patient.id}
              onChange={select}
              options={patients.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
            />
          </div>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-clay-soft/70 px-4 py-2 text-sm md:px-8">
          <p>
            Sample household in Nairobi. This file lives on the demo server, not in a hospital
            system, and AfyaFile does not give medical advice.
            {ephemeral
              ? " This Vercel deploy has no database, so edits reset when the server sleeps. Attach Postgres and set POSTGRES_URL to keep the household file."
              : ""}
          </p>
          <button
            className="shrink-0 underline-offset-4 hover:underline"
            onClick={() => {
              if (!window.confirm("Replace the household with the original sample?")) return
              reset()
                .then(() => toast.success("Sample household restored"))
                .catch(() => toast.error("The sample could not be restored"))
            }}
          >
            Restore sample
          </button>
        </div>
        <main className="mx-auto w-full max-w-3xl px-4 pt-6 pb-28 md:px-8 md:pb-12">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {links.map((link) => {
          const active = isActive(pathname, link.href)
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex flex-col items-center gap-1 py-2 text-[11px]",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <link.icon className="size-5" />
              {link.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

function NavLink({
  href,
  active,
  dark,
  children,
}: {
  href: string
  active: boolean
  dark?: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm [&_svg]:size-4",
        dark
          ? active
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70"
          : active
            ? "bg-accent text-accent-foreground"
            : "hover:bg-muted"
      )}
    >
      {children}
    </Link>
  )
}
