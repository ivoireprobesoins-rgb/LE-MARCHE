"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn, input, label } from "@/components/ui";

export function LoginForm({ staffOnly = false, next = "/compte" }: { staffOnly?: boolean; next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/v1/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: f.get("email"), password: f.get("password"), staffOnly }) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Connexion impossible.");
    router.replace(staffOnly ? "/admin" : next);
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div><label className={label} htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="username" className={input} /></div>
      <div><label className={label} htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" required autoComplete="current-password" className={input} /></div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy} className={`${btn.primary} w-full`}>{busy ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const body = { fullName: f.get("fullName"), email: f.get("email"), phone: f.get("phone"), password: f.get("password") };
    const res = await fetch("/api/v1/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) { setBusy(false); return setError(data.error ?? "Création impossible."); }
    const login = await fetch("/api/v1/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: body.email, password: body.password }) });
    setBusy(false);
    if (!login.ok) return setError("Compte créé. Connectez-vous avec votre e-mail et mot de passe.");
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div><label className={label} htmlFor="r-name">Nom complet</label><input id="r-name" name="fullName" required minLength={2} className={input} /></div>
      <div><label className={label} htmlFor="r-email">E-mail</label><input id="r-email" name="email" type="email" required className={input} /></div>
      <div><label className={label} htmlFor="r-phone">Téléphone</label><input id="r-phone" name="phone" inputMode="tel" className={input} /></div>
      <div><label className={label} htmlFor="r-pass">Mot de passe (10 caractères minimum, lettres et chiffres)</label><input id="r-pass" name="password" type="password" required minLength={10} autoComplete="new-password" className={input} /></div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy} className={`${btn.gold} w-full`}>{busy ? "Création…" : "Créer mon compte"}</button>
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button className={btn.smallGhost} onClick={async () => { await fetch("/api/v1/auth/logout", { method: "POST" }); router.replace("/"); router.refresh(); }}>
      Se déconnecter
    </button>
  );
}
