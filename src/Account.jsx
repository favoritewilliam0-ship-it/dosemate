import { useState } from "react";
import { MIN_PASSWORD, checkEmailPassword, friendlyAuthError } from "./authText.js";
import {
  useAccount,
  createAccount,
  signInAccount,
  signOutAccount,
  resetPassword,
  continueWithGoogle,
} from "./account.js";

const BUTTON = "rounded-lg border border-teal bg-white px-4 py-3 font-semibold text-teal disabled:opacity-50";
const PRIMARY = "rounded-lg bg-teal px-4 py-3 font-semibold text-white disabled:opacity-50";

function GoogleButton({ onClick, busy, className }) {
  return (
    <button type="button" disabled={busy} onClick={onClick} className={className}>
      Continue with Google
    </button>
  );
}

// The "Your account" card at the top of Settings
export default function Account({ onChanged }) {
  const { account, refresh } = useAccount();
  const [mode, setMode] = useState("home"); // home | create | signin | reset | signout
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function go(next) {
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
    setShow(false);
  }

  async function run(action, done) {
    setBusy(true);
    setError("");
    try {
      const result = await action();
      refresh();
      setPassword("");
      setShow(false);
      done(result);
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    if (mode === "reset") {
      const problem = checkEmailPassword(email, "x");
      if (problem) return setError(problem);
      return run(
        () => resetPassword(email),
        () => {
          setMode("home");
          setNotice("If an account exists for that email, a reset link has been sent. Check your inbox and your spam folder.");
        }
      );
    }
    const problem = checkEmailPassword(email, password, mode === "create");
    if (problem) return setError(problem);
    if (mode === "create") {
      return run(
        () => createAccount(email, password),
        () => {
          setMode("home");
          setNotice("Account created. Your medicines are now saved to your account.");
        }
      );
    }
    return run(
      () => signInAccount(email, password),
      () => {
        setMode("home");
        setNotice("Signed in. You are now seeing the medicines saved in this account.");
        onChanged?.();
      }
    );
  }

  // A guest's own user is linked to the Google account, so nothing already saved is lost.
  // If that Google account already has medicines saved here, it is opened instead.
  function google() {
    run(
      () => continueWithGoogle(),
      (result) => {
        setMode("home");
        if (result === "linked") {
          setNotice("Signed in with Google. Your medicines are now saved to your account.");
        } else {
          setNotice("Signed in with Google. You are now seeing the medicines saved in this account. Medicines you added as a guest in this browser were not moved.");
          onChanged?.();
        }
      }
    );
  }

  function confirmSignOut() {
    run(
      () => signOutAccount(),
      () => {
        setMode("home");
        setNotice("You are signed out. Sign in to see your medicines again.");
        onChanged?.();
      }
    );
  }

  const form = mode === "create" || mode === "signin" || mode === "reset";

  return (
    <div className="mb-4 rounded-2xl bg-white p-6 shadow">
      <h3 className="font-bold text-slate">Your account</h3>

      {account === null && <p className="mt-2 text-sm text-gray-600">Checking...</p>}

      {account && !form && mode !== "signout" && (
        <>
          {account.guest ? (
            <>
              <p className="mt-2 text-sm text-slate">
                You are using the app as a guest. Your medicines are saved in this browser only. If you
                clear your browser data or change phone, you will not see them again.
              </p>
              <div className="mt-3 flex flex-col items-start gap-2">
                <GoogleButton onClick={google} busy={busy} className={PRIMARY} />
                <button type="button" onClick={() => go("create")} className={BUTTON}>
                  Create a free account
                </button>
                <button type="button" onClick={() => go("signin")} className={BUTTON}>
                  I already have an account
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-slate">
                Signed in{account.google ? " with Google" : ""} as <span className="break-all font-semibold">{account.email}</span>. Your medicines and
                history are saved to this account.
              </p>
              <button type="button" onClick={() => go("signout")} className={`${BUTTON} mt-3`}>
                Sign out
              </button>
            </>
          )}
        </>
      )}

      {account && mode === "signout" && (
        <>
          <p className="mt-2 text-sm text-slate">
            Sign out? You will not see your medicines on this phone until you sign in again.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={confirmSignOut} className={PRIMARY}>
              Yes, sign out
            </button>
            <button type="button" disabled={busy} onClick={() => go("home")} className={BUTTON}>
              Cancel
            </button>
          </div>
        </>
      )}

      {account && form && (
        <form onSubmit={submit} noValidate className="mt-2">
          <p className="mb-3 text-sm text-slate">
            {mode === "create" && "Create a free account with your email and a password. Everything you have saved so far stays with you."}
            {mode === "signin" && "Sign in to see the medicines saved in your account. Medicines you added as a guest in this browser will not be moved into it."}
            {mode === "reset" && "Type your email and we will send you a link to choose a new password."}
          </p>

          {mode !== "reset" && (
            <>
              <GoogleButton onClick={google} busy={busy} className={`${BUTTON} w-full`} />
              <p className="my-3 text-center text-sm text-slate">or use your email</p>
            </>
          )}

          <label className="mb-2 block text-slate" htmlFor="account-email">
            Email
          </label>
          <input
            id="account-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className="mb-3 w-full rounded-lg border p-3"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {mode !== "reset" && (
            <>
              <label className="mb-2 block text-slate" htmlFor="account-password">
                Password
              </label>
              <input
                id="account-password"
                type={show ? "text" : "password"}
                autoComplete={mode === "create" ? "new-password" : "current-password"}
                className="mb-1 w-full rounded-lg border p-3"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === "create" && (
                <p className="mb-1 text-xs text-gray-600">At least {MIN_PASSWORD} characters. Check your email spelling, because it is how you reset a forgotten password.</p>
              )}
              <label className="mb-3 flex items-center gap-2 text-sm text-slate">
                <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
                Show password
              </label>
            </>
          )}

          {error && (
            <p role="alert" className="mb-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={PRIMARY}>
              {busy
                ? "Please wait..."
                : mode === "create"
                ? "Create account"
                : mode === "signin"
                ? "Sign in"
                : "Send reset link"}
            </button>
            <button type="button" disabled={busy} onClick={() => go("home")} className={BUTTON}>
              Cancel
            </button>
          </div>

          {mode === "signin" && (
            <button type="button" onClick={() => go("reset")} className="mt-3 text-sm font-semibold text-teal">
              Forgot password?
            </button>
          )}
        </form>
      )}

      {error && !form && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="mt-3 text-sm font-semibold text-teal">
          {notice}
        </p>
      )}
    </div>
  );
}
