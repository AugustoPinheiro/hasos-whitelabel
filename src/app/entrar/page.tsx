import { AuthForm } from "@/components/AuthForm";
import { signIn } from "@/app/actions/auth";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  return <AuthForm mode="entrar" error={(await searchParams).erro} action={signIn} />;
}
