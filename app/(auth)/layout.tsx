import Link from "next/link";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 px-4 py-12">
      <Link href="/" className="text-sm font-semibold tracking-tight text-blue-700">
        C.L.A.S.S.
      </Link>
      {children}
    </main>
  );
}
