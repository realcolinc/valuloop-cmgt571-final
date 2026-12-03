import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, LoaderCircle, ShieldCheck } from "lucide-react";
import { getAccount, completeProfile, checkUsername } from "@/lib/accounts.functions";
import { connectMail, MAIL_DENIED } from "@/lib/mail-connect";
import {
  disconnectMail,
  finishDirectGoogleMailConnect,
  finishMailConnect,
} from "@/lib/mail-accounts.functions";
import { connectorSchema, mailName, type MailConnector } from "@/lib/mail-providers";
import { MicrosoftMark } from "./MicrosoftMark";
import { GoogleMark } from "./GoogleMark";
import {
  daysInMonth,
  emailProvider,
  normalizeEmail,
  registrationSchema,
  usernameSchema,
  validBirthday,
} from "@/lib/account-rules";
import { useLiveSubscriptions } from "./LiveSubscriptions";

type Account = Awaited<ReturnType<typeof getAccount>>;
type AccountContext = {
  account: Account | null;
  email: string | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  logout: (preserveDraft?: boolean) => Promise<void>;
  loginPending: boolean;
  acceptLogin: () => void;
};
const Context = createContext<AccountContext | null>(null);
export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loginPending, setLoginPending] = useState(false);
  const [error, setError] = useState("");
  const finishingDirectGmail = useRef(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  async function finishPendingDirectGmail(session?: Session | null) {
    const directGmail = sessionStorage.getItem("valuloop-gmail-connect");
    if (!directGmail || finishingDirectGmail.current) return false;
    let pending: {
      expectedEmail?: string;
      startedAt?: number;
      appUserId?: string;
      appAccessToken?: string;
      appRefreshToken?: string;
    };
    try {
      pending = JSON.parse(directGmail) as typeof pending;
    } catch {
      sessionStorage.removeItem("valuloop-gmail-connect");
      return false;
    }
    if (!pending.expectedEmail) {
      sessionStorage.removeItem("valuloop-gmail-connect");
      return false;
    }

    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    const callbackError = hash.get("error_description") ?? query.get("error_description");
    if (callbackError) {
      sessionStorage.removeItem("valuloop-gmail-connect");
      setError(`Gmail was not connected: ${callbackError}`);
      return false;
    }
    const currentSession = session ?? (await supabase.auth.getSession()).data.session;
    const accessToken = currentSession?.provider_token ?? hash.get("provider_token");
    const refreshToken =
      currentSession?.provider_refresh_token ?? hash.get("provider_refresh_token");
    // Supabase emits the provider token once during the OAuth callback. Keep the
    // pending marker until that event arrives instead of consuming it early.
    if (!accessToken) return false;

    finishingDirectGmail.current = true;
    try {
      if (pending.appAccessToken && pending.appRefreshToken && pending.appUserId) {
        const { data: restored, error: restoreError } = await supabase.auth.setSession({
          access_token: pending.appAccessToken,
          refresh_token: pending.appRefreshToken,
        });
        if (restoreError || restored.user?.id !== pending.appUserId) {
          throw new Error("Could not return to your ValuLoop account. Please sign in and retry.");
        }
      }
      const result = await finishDirectGoogleMailConnect({
        data: {
          expectedEmail: pending.expectedEmail,
          accessToken,
          refreshToken: refreshToken || null,
        },
      });
      sessionStorage.removeItem("valuloop-gmail-connect");
      setError(
        result.ok
          ? "Gmail connected. Finding subscription receipts now."
          : `You connected ${result.email}. Please reconnect with ${pending.expectedEmail}.`,
      );
      if (result.ok) sessionStorage.setItem("valuloop-start-gmail-sync", result.connectionId);
      return result.ok;
    } catch (connectError) {
      setError(connectError instanceof Error ? connectError.message : MAIL_DENIED);
      return false;
    } finally {
      finishingDirectGmail.current = false;
    }
  }
  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const { data, error: authError } = await supabase.auth.getUser();
      if (authError || !data.user) {
        setAccount(null);
        setEmail(null);
        return;
      }
      setEmail(data.user.email ?? null);
      await finishPendingDirectGmail();
      const callback = new URLSearchParams(window.location.hash.slice(1));
      if (callback.has("mail_result")) {
        window.history.replaceState(null, "", window.location.pathname);
        if (callback.get("mail_result") === "appUserConnectorOAuthComplete") {
          try {
            const result = await finishMailConnect({
              data: {
                code: callback.get("mail_code") ?? "",
                state: callback.get("mail_attempt") ?? "",
              },
            });
            setError(
              result.ok
                ? "Email connected"
                : `You signed in as ${result.email}. Reconnect using the email you entered.`,
            );
          } catch {
            setError(MAIL_DENIED);
          }
        } else setError(MAIL_DENIED);
      }
      const draft = JSON.parse(sessionStorage.getItem("valuloop-registration") ?? "null");
      setLoginPending(Boolean(draft));
      setAccount(await getAccount());
    } catch {
      setAccount(null);
      setError("Could not load your account. Please try again.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      if (event === "SIGNED_OUT") {
        setAccount(null);
        setEmail(null);
        setLoading(false);
      }
      router.invalidate();
      if (event !== "SIGNED_OUT") {
        queryClient.invalidateQueries();
        window.setTimeout(async () => {
          await finishPendingDirectGmail(session);
          await refresh();
        }, 0);
      }
    });
    void refresh();
    return () => data.subscription.unsubscribe();
  }, []);
  async function logout(preserveDraft = false) {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setAccount(null);
    setEmail(null);
    setLoginPending(false);
    sessionStorage.removeItem("valuloop-login-return");
    if (!preserveDraft) sessionStorage.removeItem("valuloop-registration");
    await router.navigate({ to: "/", replace: true });
  }
  return (
    <Context.Provider
      value={{
        account,
        email,
        loading,
        error,
        refresh,
        logout,
        loginPending,
        acceptLogin: () => {
          setLoginPending(false);
          sessionStorage.removeItem("valuloop-login-return");
          sessionStorage.removeItem("valuloop-registration");
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAccount() {
  const context = useContext(Context);
  if (!context) throw new Error("Account provider missing");
  return context;
}

export function AccountsScreen({ onContinueAsGuest }: { onContinueAsGuest?: () => void }) {
  const { account, email, loading, error: loadError, refresh, logout, acceptLogin } = useAccount();
  const [mode, setMode] = useState<"welcome" | "signup" | "login">("welcome");
  const [username, setUsername] = useState("");
  const [enteredEmail, setEnteredEmail] = useState("");
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [year, setYear] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState<"google" | "microsoft">("google");
  const [mailMismatch, setMailMismatch] = useState<string | null>(null);
  const [taken, setTaken] = useState(false);
  const [checking, setChecking] = useState(false);
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    setToday(new Date());
    try {
      const saved = JSON.parse(sessionStorage.getItem("valuloop-registration") ?? "null");
      if (saved) {
        setMode(saved.mode === "login" ? "login" : "signup");
        setChosen(saved.provider === "microsoft" ? "microsoft" : "google");
        setUsername(saved.username ?? "");
        setEnteredEmail(saved.email ?? "");
        setYear(saved.year ?? "");
        setMonth(saved.month ?? "");
        setDay(saved.day ?? "");
      }
    } catch {
      sessionStorage.removeItem("valuloop-registration");
    }
  }, []);
  useEffect(() => {
    if (email && !account?.profile.completed) {
      if (mode === "login")
        setError("Google sign-in complete. Finish creating your ValuLoop account.");
      setMode("signup");
      if (!enteredEmail) setEnteredEmail(email);
    }
  }, [email, account]);
  useEffect(() => {
    if (!email || !usernameSchema.safeParse(username).success) {
      setChecking(false);
      return;
    }
    let active = true;
    setChecking(true);
    const timer = window.setTimeout(async () => {
      try {
        const result = await checkUsername({ data: username });
        if (active) setTaken(!result.available);
      } catch {
        if (active) setError("Could not check username. Please retry.");
      } finally {
        if (active) setChecking(false);
      }
    }, 400);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [username, email]);
  const birthday =
    year && month && day ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}` : "";
  const values = { username, birthday, email: enteredEmail };
  const valid = registrationSchema.safeParse(values).success;
  const provider = emailProvider(enteredEmail);
  const mismatch = Boolean(
    email && enteredEmail && normalizeEmail(email) !== normalizeEmail(enteredEmail),
  );
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(enteredEmail));
  const disabled = busy || !emailValid || (mode === "signup" && (!valid || checking || taken));
  function saveDraft(p: "google" | "microsoft") {
    sessionStorage.setItem(
      "valuloop-registration",
      JSON.stringify({
        mode,
        provider: p,
        username,
        email: normalizeEmail(enteredEmail),
        year,
        month,
        day,
      }),
    );
  }
  async function providerLogin(p: "google" | "microsoft") {
    setChosen(p);
    setBusy(true);
    setError("");
    saveDraft(p);
    // This marker belongs only to account sign-in/sign-up. Connecting another
    // mailbox uses a separate marker, so a Gmail link never changes app screens.
    sessionStorage.setItem("valuloop-login-return", "app-home");
    try {
      const result = await lovable.auth.signInWithOAuth(p, {
        redirect_uri: window.location.origin,
        extraParams: { prompt: "select_account", login_hint: normalizeEmail(enteredEmail) },
      });
      if (result.error) throw new Error(result.error.message);
      if (!result.redirected) await refresh();
    } catch (err) {
      sessionStorage.removeItem("valuloop-login-return");
      setError(err instanceof Error ? err.message : "Sign-in did not finish. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(p = chosen) {
    setChosen(p);
    setError("");
    if (!email) {
      await providerLogin(p);
      return;
    }
    if (mismatch) return;
    // A successful OAuth sign-in creates the Supabase auth user before the
    // ValuLoop profile is complete. Never submit the empty login form as
    // profile data; move first-time users into the profile-completion flow.
    if (mode === "login" && !account?.profile.completed) {
      setMode("signup");
      setError("Finish creating your ValuLoop account.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const available = await checkUsername({ data: username });
        if (!available.available) {
          setTaken(true);
          return;
        }
      }
      if (account?.capabilities.mailConnection) {
        const connectorId: MailConnector = p === "google" ? "google_mail" : "microsoft_outlook";
        if (
          !account.connections.some(
            (c) => c.connector_id === connectorId && c.email === normalizeEmail(enteredEmail),
          )
        ) {
          const result = await connectMail(connectorId, normalizeEmail(enteredEmail));
          if (!result.ok) {
            setMailMismatch(result.email);
            return;
          }
        }
      }
      if (!account?.profile.completed)
        await completeProfile({ data: { ...values, email: normalizeEmail(enteredEmail) } });
      sessionStorage.removeItem("valuloop-registration");
      acceptLogin();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : MAIL_DENIED);
    } finally {
      setBusy(false);
    }
  }
  function providerButtons() {
    if (!emailValid)
      return (
        <Button variant="outline" disabled className="h-12 w-full">
          Continue
        </Button>
      );
    const options: ("google" | "microsoft")[] =
      provider === "google"
        ? ["google"]
        : provider === "outlook"
          ? ["microsoft"]
          : ["google", "microsoft"];
    return (
      <div className="space-y-3">
        {provider === "ask" && (
          <p className="text-xs text-muted-foreground">
            Choose the provider that hosts this email.
          </p>
        )}
        {options.map((p) => (
          <Button
            key={p}
            variant="outline"
            disabled={disabled || mismatch}
            className="vl-google-button h-12 w-full"
            onClick={() => void (email ? submit(p) : providerLogin(p))}
          >
            {busy ? (
              <LoaderCircle className="animate-spin" />
            ) : p === "google" ? (
              <GoogleMark />
            ) : (
              <MicrosoftMark />
            )}
            {email
              ? account?.capabilities.mailConnection
                ? `Connect my ${p === "google" ? "Gmail" : "Outlook"}`
                : mode === "signup"
                  ? "Create my account"
                  : "Continue to ValuLoop"
              : `Continue with ${p === "google" ? "Google" : "Microsoft"}`}
          </Button>
        ))}
      </div>
    );
  }
  function mismatchNotice() {
    return (
      mismatch && (
        <div className="space-y-2 rounded-md border p-3 text-sm">
          <p className="break-words">
            You signed in as {email}, but entered {enteredEmail}. Use {email} instead?
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setEnteredEmail(email ?? "");
              setChosen(emailProvider(email ?? "") === "outlook" ? "microsoft" : chosen);
              saveDraft(chosen);
              acceptLogin();
            }}
          >
            Yes
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              saveDraft(chosen);
              void logout(true);
            }}
          >
            Try again
          </Button>
        </div>
      )
    );
  }
  return (
    <div className="flex min-h-full flex-col px-6 pb-8 pt-10">
      {mode !== "welcome" && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to welcome"
          onClick={() => {
            setMode("welcome");
            setError("");
          }}
        >
          <ArrowLeft />
        </Button>
      )}
      <div className="my-8">
        <img src="/valuloop-logo.png" alt="ValuLoop" className="mx-auto size-24 object-contain" />
        <h1 className="mt-5 text-center text-3xl font-extrabold">
          {mode === "welcome"
            ? "ValuLoop"
            : mode === "signup"
              ? "Create your account"
              : "Welcome back"}
        </h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          {mode === "welcome"
            ? "See every subscription in one place"
            : mode === "signup"
              ? "Your account. Your email. Your control."
              : "Sign in with your email provider"}
        </p>
      </div>
      {loading ? (
        <LoaderCircle aria-label="Loading account" className="mx-auto animate-spin text-primary" />
      ) : mode === "welcome" ? (
        <div className="space-y-3">
          <Button className="h-12 w-full shadow-glow" onClick={() => setMode("signup")}>
            Sign up
          </Button>
          <Button variant="outline" className="h-12 w-full" onClick={() => setMode("login")}>
            Log in
          </Button>
          {onContinueAsGuest && (
            <>
              <div className="flex items-center gap-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or{" "}
                <span className="h-px flex-1 bg-border" />
              </div>
              <Button
                variant="outline"
                className="h-12 w-full border-primary text-primary"
                onClick={onContinueAsGuest}
              >
                Continue as Guest
              </Button>
              <p className="px-2 text-center text-xs leading-relaxed text-muted-foreground">
                Explore a private sample workspace. No account, email access, or personal data is
                required.
              </p>
            </>
          )}
        </div>
      ) : mode === "login" ? (
        <>
          <label className="text-sm font-semibold" htmlFor="login-email">
            Email address
          </label>
          <Input
            id="login-email"
            type="email"
            className="mt-2 h-12"
            value={enteredEmail}
            onChange={(e) => setEnteredEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <div className="mt-6">{providerButtons()}</div>
          {mismatchNotice()}
          <Button variant="link" className="mt-3" onClick={() => setMode("signup")}>
            No account? Sign up instead
          </Button>
        </>
      ) : (
        <div className="space-y-5">
          <div>
            <label className="text-sm font-semibold" htmlFor="account-username">
              Username
            </label>
            <Input
              id="account-username"
              className="mt-2 h-12"
              maxLength={20}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setTaken(false);
              }}
              placeholder="GanGan"
              autoComplete="nickname"
            />
            {taken && (
              <p role="alert" className="mt-2 text-sm font-bold">
                Username taken
              </p>
            )}
            {username && !usernameSchema.safeParse(username).success && (
              <p className="mt-2 text-xs">Use 3–20 letters, numbers or underscores.</p>
            )}
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">Birthday</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {["Month", "Day", "Year"].map((label, i) => (
                <select
                  key={label}
                  aria-label={label}
                  className="h-12 min-w-0 rounded-md border border-input bg-background px-2 text-sm"
                  value={[month, day, year][i]}
                  onChange={(e) => {
                    if (i === 0) {
                      const nextMonth = e.target.value;
                      setMonth(nextMonth);
                      if (
                        day &&
                        Number(day) > daysInMonth(Number(year) || 2000, Number(nextMonth) || 1)
                      )
                        setDay("");
                    }
                    if (i === 1) setDay(e.target.value);
                    if (i === 2) {
                      const nextYear = e.target.value;
                      setYear(nextYear);
                      if (
                        day &&
                        Number(day) > daysInMonth(Number(nextYear) || 2000, Number(month) || 1)
                      )
                        setDay("");
                    }
                  }}
                >
                  <option value="">{label}</option>
                  {i === 0
                    ? Array.from({ length: 12 }, (_, m) => (
                        <option key={m + 1} value={m + 1}>
                          {new Date(2000, m, 1).toLocaleString("en-US", { month: "short" })}
                        </option>
                      ))
                    : i === 1
                      ? Array.from(
                          { length: daysInMonth(Number(year) || 2000, Number(month) || 1) },
                          (_, d) => (
                            <option key={d + 1} value={d + 1}>
                              {d + 1}
                            </option>
                          ),
                        )
                      : today &&
                        Array.from({ length: today.getUTCFullYear() - 1919 }, (_, y) => (
                          <option key={y} value={today.getUTCFullYear() - y}>
                            {today.getUTCFullYear() - y}
                          </option>
                        ))}
                </select>
              ))}
            </div>
            {birthday && today && !validBirthday(birthday, today) && (
              <p role="alert" className="mt-2 text-sm font-bold">
                You must be 13 or older to use ValuLoop.
              </p>
            )}
          </fieldset>
          <div>
            <label className="text-sm font-semibold" htmlFor="account-email">
              Email address
            </label>
            <Input
              id="account-email"
              type="email"
              className="mt-2 h-12"
              value={enteredEmail}
              onChange={(e) => {
                setEnteredEmail(e.target.value);
                setMailMismatch(null);
              }}
              placeholder="you@gmail.com"
              autoComplete="email"
            />
          </div>
          {mismatchNotice()}
          {email && (
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-xs text-primary">
                <ShieldCheck className="size-4" /> Google sign-in complete
              </p>
              {!account?.capabilities.mailConnection && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  This local preview can create your ValuLoop account. Gmail receipt sync is a
                  separate permission and is not configured locally yet.
                </p>
              )}
            </div>
          )}
          {providerButtons()}
          {mailMismatch && (
            <div className="space-y-2 border p-3 text-sm">
              <p className="break-words">
                You signed in as {mailMismatch}, but entered {enteredEmail}. Use {mailMismatch}{" "}
                instead?
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setEnteredEmail(mailMismatch);
                  setMailMismatch(null);
                }}
              >
                Yes
              </Button>
              <Button variant="ghost" onClick={() => setMailMismatch(null)}>
                Try again
              </Button>
            </div>
          )}
        </div>
      )}
      {(error || loadError) && (
        <div
          role="alert"
          className="mt-4 rounded-md border-2 border-foreground p-3 text-sm font-semibold"
        >
          {error || loadError}
          {loadError && (
            <Button variant="link" onClick={() => void refresh()}>
              Try again
            </Button>
          )}
        </div>
      )}
      <p className="mt-8 flex gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-primary" />
        Read-only email access. Only receipt-like emails are searched; full email bodies are never
        stored.
      </p>
    </div>
  );
}
export function GmailAccountSection() {
  const { account, refresh, error: accountError } = useAccount();
  const live = useLiveSubscriptions();
  type MailConnection = NonNullable<typeof account>["connections"][number];
  const [confirm, setConfirm] = useState<MailConnection | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [target, setTarget] = useState<MailConnector | null>(null);
  const [address, setAddress] = useState("");
  const [mismatch, setMismatch] = useState<string | null>(null);
  const [rescan, setRescan] = useState<MailConnection | null>(null);
  async function perform(id: MailConnector, remove?: MailConnection, addressOverride?: string) {
    setBusy(true);
    setNotice("");
    try {
      if (remove) await disconnectMail({ data: { connectionId: remove.id } });
      else {
        const requestedAddress = addressOverride ?? address;
        const result = await connectMail(id, requestedAddress);
        if (!result.ok) {
          setMismatch(result.email);
          return;
        }
        void live.sync(true, id, false, result.connectionId);
      }
      await refresh();
      await live.refresh();
      setConfirm(null);
      setTarget(null);
      setNotice(
        remove ? `${remove.email} disconnected` : `Connected to ${addressOverride ?? address}`,
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : MAIL_DENIED);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="my-4 border-y py-4">
      <h2 className="mb-3 text-sm font-bold">Connected Accounts</h2>
      {(["google_mail", "microsoft_outlook"] as const).map((id) => {
        const connections = account?.connections.filter((c) => c.connector_id === id) ?? [];
        return (
          <div key={id} className="border-t py-4">
            <div className="flex items-center gap-3">
              {id === "google_mail" ? <GoogleMark /> : <MicrosoftMark />}
              <p className="text-sm font-bold">{mailName(id)}</p>
            </div>
            {connections.length === 0 && (
              <p className="mt-3 text-xs text-muted-foreground">Not connected</p>
            )}
            <div className="mt-3 space-y-3">
              {connections.map((connection) => {
                const state = live.data?.syncs.find((sync) => sync.connection_id === connection.id);
                return (
                  <div key={connection.id} className="rounded-lg border p-3">
                    <p className="break-all text-sm font-semibold">{connection.email}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Read-only · Receipt-like emails only
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Last synced:{" "}
                      {state?.last_synced_at
                        ? new Date(state.last_synced_at).toLocaleString()
                        : "Never"}
                    </p>
                    {state?.phase === "running" && (
                      <p role="status" className="mt-1 text-xs">
                        {state.processed} / {state.total} receipts
                      </p>
                    )}
                    {state?.error && (
                      <p role="alert" className="mt-1 text-xs font-semibold">
                        {state.error}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                          if (state?.reconnect_required) {
                            void perform(id, undefined, connection.email);
                          } else setConfirm(connection);
                        }}
                      >
                        {state?.reconnect_required ? "Reconnect" : "Disconnect"}
                      </Button>
                      <Button
                        variant="outline"
                        disabled={busy || live.busy || state?.reconnect_required}
                        onClick={() => void live.sync(true, id, false, connection.id)}
                      >
                        Sync now
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={busy || live.busy || state?.reconnect_required}
                        onClick={() => setRescan(connection)}
                      >
                        Re-scan
                      </Button>
                    </div>
                  </div>
                );
              })}
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setTarget(id);
                  setAddress("");
                  setMismatch(null);
                }}
              >
                {connections.length ? `Connect another ${mailName(id)}` : `Connect ${mailName(id)}`}
              </Button>
            </div>
          </div>
        );
      })}
      {target && (
        <div className="space-y-3 border-t py-3">
          <label className="text-sm font-semibold" htmlFor="mail-account-address">
            {mailName(target)} email address
          </label>
          <Input
            id="mail-account-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            type="email"
          />
          {mismatch && (
            <p className="break-words text-sm">
              You signed in as {mismatch}, but entered {address}. Use {mismatch} instead?
            </p>
          )}
          {mismatch && (
            <Button
              variant="outline"
              onClick={() => {
                setAddress(mismatch);
                setMismatch(null);
              }}
            >
              Yes
            </Button>
          )}
          <Button
            disabled={busy || !/^\S+@\S+\.\S+$/.test(normalizeEmail(address))}
            onClick={() => void perform(target)}
          >
            Connect my {mailName(target)}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setTarget(null);
              setMismatch(null);
            }}
          >
            Not now
          </Button>
        </div>
      )}
      {confirm && (
        <div
          role="dialog"
          aria-label={`Disconnect ${confirm.email}`}
          className="mt-3 rounded-md border-2 border-foreground p-3"
        >
          <p className="mb-3 text-sm">
            Disconnect {confirm.email}? Subscriptions found only in this mailbox will immediately
            disappear from your current list and totals. They will return if you reconnect it.
          </p>
          <Button
            disabled={busy}
            onClick={() => void perform(connectorSchema.parse(confirm.connector_id), confirm)}
          >
            Confirm disconnect
          </Button>
          <Button variant="ghost" onClick={() => setConfirm(null)}>
            Not now
          </Button>
        </div>
      )}
      {rescan && (
        <div
          role="dialog"
          aria-label="Re-scan receipts"
          className="mt-3 border-2 border-foreground p-3"
        >
          <p className="mb-3 text-sm">
            Re-scan receipt-like emails from {rescan.email}? Your approved edits stay unchanged.
          </p>
          <Button
            onClick={() => {
              void live.sync(true, connectorSchema.parse(rescan.connector_id), true, rescan.id);
              setRescan(null);
            }}
          >
            Confirm re-scan
          </Button>
          <Button variant="ghost" onClick={() => setRescan(null)}>
            Not now
          </Button>
        </div>
      )}
      {notice && (
        <p role="status" className="mt-3 text-xs">
          {notice}
        </p>
      )}
      {accountError && (
        <p role="alert" className="mt-3 text-xs font-semibold">
          {accountError}
        </p>
      )}
      {live.error && (
        <p role="alert" className="mt-3 text-xs">
          {live.error}
        </p>
      )}
    </section>
  );
}
