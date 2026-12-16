"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ProfileCardsSkeleton } from "@/components/page-skeletons";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { UserProfile } from "@/lib/types";

export default function ProfilePage() {
  const { data: session, status: sessionStatus } = useSession();
  const authLoading = sessionStatus === "loading";
  const user = !session?.error ? (session?.user ?? null) : null;
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fetched, setFetched] = useState(false);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const load = async () => {
      try {
        const res = await apiRequest<UserProfile>("/users/me", { auth: true });
        if (!active) return;
        setProfile(res);
        setName(res.name || "");
        setAddress(res.address || "");
        setPhone(res.phone || "");
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          setName(user.name);
        } else {
          showToast(
            error instanceof ApiError ? error.message : "Failed to load profile",
            "error",
          );
        }
      } finally {
        if (active) setFetched(true);
      }
    };

    const timer = setTimeout(() => void load(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user, authLoading, showToast]);

  const loading = authLoading || (Boolean(user) && !fetched);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        name,
        ...(address ? { address } : {}),
        ...(phone ? { phone } : {}),
      };

      const saved = profile
        ? await apiRequest<UserProfile>(`/users/${profile.id}`, {
            method: "PUT",
            body: payload,
            auth: true,
          })
        : await apiRequest<UserProfile>("/users/me", {
            method: "POST",
            body: payload,
            auth: true,
          });

      setProfile(saved);
      showToast("Profile saved", "success");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to save profile",
        "error",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await apiRequest("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword },
        auth: true,
      });
      setCurrentPassword("");
      setNewPassword("");
      showToast("Password updated", "success");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to change password",
        "error",
      );
    } finally {
      setSavingPw(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <p className="font-mono text-sm text-slate-400 mb-4">
          SIGN IN TO MANAGE YOUR PROFILE
        </p>
        <Link
          href="/login"
          className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200"
        >
          ⚡ CONNECT
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <p className="font-mono text-xs text-amber-400 mb-1">
          03 · IDENTITY & PROFILE
        </p>
        <h1 className="text-3xl font-bold text-white">Account Settings</h1>
      </div>

      {loading ? (
        <ProfileCardsSkeleton />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="card-surface rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs text-amber-400">
                USER PROFILE
              </h2>
              <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {user?.role}
              </span>
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 mb-1">
                EMAIL
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full rounded-xl border border-white/5 bg-[#080a10]/60 px-4 py-2 text-sm text-slate-400"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 mb-1">
                NAME
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white focus:border-amber-400/50 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 mb-1">
                ADDRESS
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="123 Main St"
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white focus:border-amber-400/50 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 mb-1">
                PHONE
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0100"
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white focus:border-amber-400/50 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-2.5 font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
            >
              {savingProfile ? "SAVING..." : "SAVE PROFILE"}
            </button>
          </form>

          <form
            onSubmit={(e) => void handleChangePassword(e)}
            className="card-surface rounded-2xl p-6 space-y-4 self-start"
          >
            <h2 className="font-mono text-xs text-rose-400">
              CHANGE PASSWORD
            </h2>

            <div>
              <label className="block font-mono text-xs text-slate-400 mb-1">
                CURRENT PASSWORD
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white focus:border-rose-400/50 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 mb-1">
                NEW PASSWORD (MIN 8 CHARS)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white focus:border-rose-400/50 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingPw}
              className="glow-coral w-full rounded-xl border border-rose-500/40 bg-rose-500/15 py-2.5 font-mono text-xs font-semibold text-rose-100 hover:bg-rose-500/25 disabled:opacity-40 cursor-pointer"
            >
              {savingPw ? "UPDATING..." : "UPDATE PASSWORD"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
