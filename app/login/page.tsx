/**
 * /login — redirects to BetterAuth sign-in page.
 * BetterAuth handles its own UI at /auth/sign-in (via the [...path] route).
 * This page exists so any old links to /login still work.
 */
import { redirect } from "next/navigation";

export default function LoginPage() {
  redirect("/auth/sign-in");
}
