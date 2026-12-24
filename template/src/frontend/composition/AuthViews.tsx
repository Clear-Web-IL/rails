"use client";

import { hasRoute } from "./contributions";
import { RegisterView, SignInView } from "@/frontend/features/authentication/public";

function destination(role: string) {
  if (role === "customer") {
    if (hasRoute("/book")) return "/book";
    if (hasRoute("/profile")) return "/profile";
    return "/";
  }
  if (hasRoute("/schedule")) return "/schedule";
  if (hasRoute("/customers")) return "/customers";
  if (hasRoute("/admin")) return "/admin";
  return "/";
}

export function ComposedSignInView() {
  return <SignInView destination={destination} />;
}

export function ComposedRegisterView() {
  return <RegisterView afterRegister={hasRoute("/book") ? "/book" : "/"} />;
}
