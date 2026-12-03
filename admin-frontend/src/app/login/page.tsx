import type { Metadata } from "next";
import { LoginSignup } from "@/views/LoginSignup";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the EK Print admin panel",
};

export default function LoginPage() {
  return <LoginSignup />;
}
