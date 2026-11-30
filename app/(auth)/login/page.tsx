import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Sign in | C.L.A.S.S." };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <LoginForm initialError={error ?? null} />;
}
