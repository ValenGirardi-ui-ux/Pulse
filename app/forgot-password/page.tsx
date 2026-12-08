import type { Metadata } from "next";
import { Sora } from "next/font/google";
import Link from "next/link";
import { T } from "../i18n";
import { ForgotPasswordForm } from "./forgot-password-form";

const pulse = Sora({
  weight: ["400", "600"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Forgot your password? · Pulse",
};

export default function ForgotPasswordPage() {
  return (
    <div className={`${pulse.className} relative min-h-screen bg-white text-black`}>
      <Link
        href="/login"
        className="absolute top-5 right-6 text-sm text-neutral-500 transition-colors duration-200 hover:text-black"
      >
        <T en="Close" es="Cerrar" />
      </Link>
      <main className="mx-auto flex min-h-screen w-full max-w-[27rem] flex-col items-center justify-start px-5 pt-24 pb-10 sm:justify-center sm:py-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight sm:text-2xl">
          <T en="Forgot your password?" es="¿Olvidaste tu contraseña?" />
        </h1>
        <p className="mt-1 text-center text-sm text-neutral-500">
          <T en="Enter your email and we'll send you a link to choose a new one." es="Poné tu email y te mandamos un link para elegir una nueva." />
        </p>
        <ForgotPasswordForm />
      </main>
    </div>
  );
}
