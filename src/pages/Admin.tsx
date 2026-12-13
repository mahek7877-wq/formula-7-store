import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { ExternalLink, Home, Inbox, KeyRound, Loader2, Lock, LogOut, Package, Palette, Settings, ShoppingCart, ShieldAlert, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { useOrders, useTickets } from "@/hooks/useStore";
import { Logo } from "@/components/store/Logo";
import { OrdersTab } from "@/components/admin/OrdersTab";
import { ProductsTab } from "@/components/admin/ProductsTab";
import { BrandingTab } from "@/components/admin/BrandingTab";
import { InboxTab } from "@/components/admin/InboxTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { HomepageTab } from "@/components/admin/HomepageTab";
import { ChangePasswordDialog } from "@/components/admin/ChangePasswordDialog";
import { DEMO_LOGIN, demoSignedIn, demoSignIn, demoSignOut } from "@/components/admin/demoAuth";

type AuthState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "recovery" }
  | { status: "forbidden"; email: string }
  | { status: "admin"; session: Session }
  | { status: "demo-signed-out" }
  | { status: "demo" };

export default function Admin() {
  const [auth, setAuth] = useState<AuthState>(() =>
    isSupabaseConfigured ? { status: "loading" } : import.meta.env.DEV ? { status: demoSignedIn() ? "demo" : "demo-signed-out" } : { status: "signed-out" },
  );

  useEffect(() => {
    document.title = "Admin — Formula 7";
    // Admin is always English / left-to-right, even if the shopper picked Arabic on the store
    document.documentElement.dir = "ltr";
    document.documentElement.lang = "en";
    if (!supabase) return;

    const check = async (session: Session | null) => {
      if (!session) return setAuth({ status: "signed-out" });
      const { data: isAdmin } = await supabase!.rpc("is_admin");
      if (isAdmin) return setAuth({ status: "admin", session });
      // First-time setup: the first account to sign in while no admin exists becomes the admin
      const { data: claimed } = await supabase!.rpc("claim_first_admin");
      if (claimed) {
        toast.success("Welcome! You are now the store admin.");
        return setAuth({ status: "admin", session });
      }
      setAuth({ status: "forbidden", email: session.user.email ?? "" });
    };

    supabase.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") return setAuth({ status: "recovery" });
      // Defer to avoid running Supabase calls inside the auth callback
      setTimeout(() => check(session), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!isSupabaseConfigured && !import.meta.env.DEV) return <NotConfigured />;
  if (auth.status === "loading") return <Centered><Loader2 className="h-6 w-6 animate-spin text-primary" /></Centered>;
  if (auth.status === "demo-signed-out") return <DemoLoginScreen onSuccess={() => setAuth({ status: "demo" })} />;
  if (auth.status === "signed-out") return <LoginScreen />;
  if (auth.status === "recovery") return <SetNewPasswordScreen onDone={() => supabase!.auth.getSession().then(({ data }) => data.session && setAuth({ status: "admin", session: data.session }))} />;
  if (auth.status === "forbidden") return <Forbidden email={auth.email} />;
  return (
    <Dashboard
      email={auth.status === "admin" ? auth.session.user.email ?? "" : DEMO_LOGIN.email}
      demo={auth.status === "demo"}
      onDemoSignOut={() => {
        demoSignOut();
        setAuth({ status: "demo-signed-out" });
      }}
    />
  );
}

/* ───────────── Dashboard ───────────── */

function Dashboard({ email, demo, onDemoSignOut }: { email: string; demo: boolean; onDemoSignOut: () => void }) {
  const [pwOpen, setPwOpen] = useState(false);
  const { data: orders = [] } = useOrders();
  const { data: tickets = [] } = useTickets();
  const toShip = orders.filter((o) => (o.payment_status === "paid" || o.payment_status === "unverified") && o.status === "new").length;
  const openTickets = tickets.filter((t) => t.status === "open").length;

  return (
    <div className="min-h-screen bg-background">
      <header className="glass sticky top-0 z-30 border-b">
        <div className="container flex h-16 items-center gap-3">
          <Logo to="/admin" />
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">Admin</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground md:inline">{email}</span>
            <Button variant="outline" size="sm" asChild>
              <Link to="/" target="_blank">
                <ExternalLink /> <span className="hidden sm:inline">View store</span>
              </Link>
            </Button>
            {!demo && (
              <Button variant="ghost" size="sm" onClick={() => setPwOpen(true)}>
                <KeyRound /> <span className="hidden sm:inline">Change password</span>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => (demo ? onDemoSignOut() : supabase!.auth.signOut())}>
              <LogOut /> <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      {demo && (
        <div className="border-b border-gold/40 bg-gold-soft">
          <p className="container py-2 text-center text-xs font-medium text-gold-ink">
            Demo preview with sample data (local dev only). Connect Supabase to log in and save changes — see README.
          </p>
        </div>
      )}

      <main className="container py-6">
        <Tabs defaultValue="orders">
          <div className="no-scrollbar -mx-4 overflow-x-auto px-4">
            <TabsList>
              <TabsTrigger value="orders">
                <ShoppingCart /> Orders & CRM {toShip > 0 && <Count n={toShip} />}
              </TabsTrigger>
              <TabsTrigger value="products">
                <Package /> Products & Photos
              </TabsTrigger>
              <TabsTrigger value="homepage">
                <Home /> Homepage
              </TabsTrigger>
              <TabsTrigger value="brand">
                <Palette /> Brand & Certificates
              </TabsTrigger>
              <TabsTrigger value="inbox">
                <Inbox /> Support Inbox {openTickets > 0 && <Count n={openTickets} />}
              </TabsTrigger>
              <TabsTrigger value="settings">
                <Settings /> Store & Razorpay
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="orders">
            <OrdersTab />
          </TabsContent>
          <TabsContent value="products">
            <ProductsTab />
          </TabsContent>
          <TabsContent value="homepage">
            <HomepageTab />
          </TabsContent>
          <TabsContent value="brand">
            <BrandingTab />
          </TabsContent>
          <TabsContent value="inbox">
            <InboxTab />
          </TabsContent>
          <TabsContent value="settings">
            <SettingsTab />
          </TabsContent>
        </Tabs>
      </main>
      {!demo && <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />}
    </div>
  );
}

const Count = ({ n }: { n: number }) => <span className="rounded-full bg-gold px-1.5 text-[10px] font-bold text-gold-foreground">{n}</span>;

/* ───────────── Auth screens ───────────── */

function LoginScreen() {
  const [mode, setMode] = useState<"login" | "create" | "forgot">("login");
  const [canCreate, setCanCreate] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  // "Create admin account" is offered only until the first admin exists
  useEffect(() => {
    supabase!.rpc("admin_exists").then(({ data, error }) => {
      if (!error && data === false) {
        setCanCreate(true);
        setMode("create");
      }
    });
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setNotice("");
    const mail = email.trim().toLowerCase();
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase!.auth.signInWithPassword({ email: mail, password });
        if (error) toast.error(/invalid login/i.test(error.message) ? "Wrong email or password" : /not confirmed/i.test(error.message) ? "Please confirm your email first (check your inbox)" : error.message);
      } else if (mode === "create") {
        if (password.length < 8) return toast.error("Password must be at least 8 characters");
        if (password !== confirm) return toast.error("Passwords don't match");
        const { data, error } = await supabase!.auth.signUp({ email: mail, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
        if (error) return toast.error(error.message);
        if (!data.session) {
          setNotice(`We sent a confirmation link to ${mail}. Click it, then come back here and log in.`);
          setMode("login");
        }
        // With a session, onAuthStateChange → claim_first_admin makes this account the admin
      } else {
        const { error } = await supabase!.auth.resetPasswordForEmail(mail, { redirectTo: `${window.location.origin}/admin` });
        if (error) return toast.error(error.message);
        setNotice(`If ${mail} is an admin account, a password reset link has been sent. Open it on this device.`);
        setMode("login");
      }
    } finally {
      setBusy(false);
    }
  };

  const title = mode === "create" ? "Create admin account" : mode === "forgot" ? "Reset password" : "Admin login";
  const subtitle =
    mode === "create" ? "First-time setup — this account becomes the store admin" : mode === "forgot" ? "We'll email you a reset link" : "Sign in to manage your store";

  return (
    <Centered>
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-6 shadow-lift">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo />
          <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-primary">{mode === "create" ? <UserPlus className="h-5 w-5" /> : <Lock className="h-5 w-5" />}</span>
          <div>
            <h1 className="text-xl font-bold">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
        </div>

        {notice && <p className="rounded-lg border border-primary/20 bg-brand-soft p-3 text-sm">{notice}</p>}

        <div className="space-y-1.5">
          <Label htmlFor="adm-email">Email (Admin ID)</Label>
          <Input id="adm-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        {mode !== "forgot" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="adm-pass">Password</Label>
              {mode === "login" && (
                <button type="button" onClick={() => setMode("forgot")} className="text-xs font-medium text-primary hover:underline">
                  Forgot password?
                </button>
              )}
            </div>
            <Input id="adm-pass" type="password" autoComplete={mode === "create" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === "create" ? 8 : undefined} />
          </div>
        )}
        {mode === "create" && (
          <div className="space-y-1.5">
            <Label htmlFor="adm-pass2">Confirm password</Label>
            <Input id="adm-pass2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            <p className="text-xs text-muted-foreground">At least 8 characters. Use a strong password — this account controls orders and payments.</p>
          </div>
        )}

        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : mode === "create" ? <UserPlus /> : <Lock />}
          {mode === "create" ? "Create admin account" : mode === "forgot" ? "Send reset link" : "Sign in"}
        </Button>

        <div className="space-y-1 text-center text-xs text-muted-foreground">
          {mode !== "login" && (
            <button type="button" onClick={() => setMode("login")} className="block w-full font-medium text-primary hover:underline">
              Already have an account? Sign in
            </button>
          )}
          {mode === "login" && canCreate && (
            <button type="button" onClick={() => setMode("create")} className="block w-full font-medium text-primary hover:underline">
              First time? Create admin account
            </button>
          )}
          <Link to="/" className="block pt-1 hover:underline">
            ← Back to store
          </Link>
        </div>
      </form>
    </Centered>
  );
}

function SetNewPasswordScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return toast.error("Password must be at least 8 characters");
    if (password !== confirm) return toast.error("Passwords don't match");
    setBusy(true);
    const { error } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated");
    onDone();
  };
  return (
    <Centered>
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-6 shadow-lift">
        <div className="text-center">
          <KeyRound className="mx-auto h-8 w-8 text-primary" />
          <h1 className="mt-2 text-xl font-bold">Set a new password</h1>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="np1">New password</Label>
          <Input id="np1" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="np2">Confirm new password</Label>
          <Input id="np2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <KeyRound />} Save password
        </Button>
      </form>
    </Centered>
  );
}

/** Local demo login (npm run dev without Supabase). Not used once Supabase is connected. */
function DemoLoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (demoSignIn(email, password)) onSuccess();
    else toast.error("Wrong email or password");
  };
  return (
    <Centered>
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-6 shadow-lift">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo />
          <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-primary">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold">Admin login</h1>
            <p className="text-sm text-muted-foreground">Demo preview (local only)</p>
          </div>
        </div>
        <p className="rounded-lg border border-gold/40 bg-gold-soft p-3 text-xs text-gold-ink">
          Supabase is not connected, so this is a local demo login:
          <br />
          ID: <strong className="font-mono">{DEMO_LOGIN.email}</strong>
          <br />
          Password: <strong className="font-mono">{DEMO_LOGIN.password}</strong>
          <br />
          After connecting Supabase you will create your own secure ID & password.
        </p>
        <div className="space-y-1.5">
          <Label htmlFor="d-email">Email (Admin ID)</Label>
          <Input id="d-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="d-pass">Password</Label>
          <Input id="d-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button type="submit" className="w-full">
          <Lock /> Sign in
        </Button>
        <Link to="/" className="block text-center text-xs text-muted-foreground hover:underline">
          ← Back to store
        </Link>
      </form>
    </Centered>
  );
}

function Forbidden({ email }: { email: string }) {
  return (
    <Centered>
      <div className="max-w-md space-y-4 rounded-2xl border bg-card p-6 text-center shadow-lift">
        <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
        <h1 className="text-xl font-bold">Not an admin</h1>
        <p className="text-sm text-muted-foreground">
          <strong>{email}</strong> is signed in, but an admin account already exists for this store. To add this person as an extra admin, run this in Supabase → SQL Editor:
        </p>
        <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-left text-xs">
          {`insert into public.admin_users (user_id)\nselect id from auth.users where email = '${email}';`}
        </pre>
        <Button variant="outline" onClick={() => supabase!.auth.signOut()}>
          <LogOut /> Sign out
        </Button>
      </div>
    </Centered>
  );
}

function NotConfigured() {
  return (
    <Centered>
      <div className="max-w-md space-y-3 rounded-2xl border bg-card p-6 text-center shadow-lift">
        <ShieldAlert className="mx-auto h-10 w-10 text-gold" />
        <h1 className="text-xl font-bold">Supabase isn't connected</h1>
        <p className="text-sm text-muted-foreground">
          Set <code className="font-mono">VITE_SUPABASE_URL</code> and <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code>, then run the SQL in{" "}
          <code className="font-mono">supabase/migrations</code>. See README.
        </p>
      </div>
    </Centered>
  );
}

const Centered = ({ children }: { children: React.ReactNode }) => <div className="grid min-h-screen place-items-center bg-background p-4">{children}</div>;
