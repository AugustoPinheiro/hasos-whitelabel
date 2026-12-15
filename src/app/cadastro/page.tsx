import { AuthForm } from "@/components/AuthForm";
import { signUp } from "@/app/actions/auth";

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  return <AuthForm mode="cadastro" error={(await searchParams).erro} action={signUp} />;
}
