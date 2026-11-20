import type { Metadata } from "next";
import { LoginView } from "@/views/LoginView";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to EK Print",
};

export default function LoginPage() {
  return <LoginView />;
}
