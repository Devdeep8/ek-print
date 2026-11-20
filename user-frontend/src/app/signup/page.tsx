import type { Metadata } from "next";
import { SignupView } from "@/views/SignupView";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your EK Print account",
};

export default function SignupPage() {
  return <SignupView />;
}
