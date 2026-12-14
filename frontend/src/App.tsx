import { FaDiscord, FaGoogle } from "react-icons/fa6";
import { authClient } from "./auth-client";
import Notification from "./components/Notification/Notification";
import Header from "./components/Header/Header";
import Overview from "./components/Overview/Overview";

export default function App() {
  const {
    data: session,
    isPending,
    error: authClientError,
  } = authClient.useSession();

  const signInFailed = window.location.search.includes("error");

  async function loginGoogle() {
    await authClient.signIn.social({ provider: "google", callbackURL: "/" });
  }
  async function loginDiscord() {
    await authClient.signIn.social({ provider: "discord", callbackURL: "/" });
  }

  async function logout() {
    await authClient.signOut();
  }

  if (isPending) {
    return (
      <main className="mx-auto max-w-page p-21">
        <Header />
        <p>Lädt …</p>
      </main>
    );
  }
  if (authClientError) {
    return (
      <main className="mx-auto max-w-page p-21">
        <Header />
        <p>Verbindung fehlgeschlagen.</p>
      </main>
    );
  }
  if (!session) {
    return (
      <main className="mx-auto max-w-[1040px] p-21">
        <Header />
        {signInFailed && (
          <Notification
            message="Anmeldung fehlgeschlagen. Bitte versuche es erneut."
            type="error"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_bottom_left,rgb(156_143_255/0.22),transparent_65%)]"
        />
        <div className="mx-auto grid min-h-[60vh] w-full max-w-[980px] content-center items-stretch gap-55 py-55 md:grid-cols-[5fr_4fr]">
          <div className="flex flex-col justify-center gap-21">
            <p className="text-xs uppercase tracking-widest text-text-subtle">
              Dein Tagebuch
            </p>
            <h2 className="font-serif text-[clamp(42px,8vw,68px)] font-normal leading-none">
              Ein Ort, der{" "}
              <em className="text-accent">dir gehört</em>.
            </h2>
            <p>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
              eiusmod tempor incididunt ut labore et dolore magna aliqua.
            </p>
            <ul className="m-0 flex list-disc flex-col gap-8 pl-21 text-text-muted marker:text-accent">
              <li>Stimmungen festhalten</li>
              <li>Termine und Medizinisches im Blick behalten</li>
              <li>Behördengänge und rechtliche Schritte notieren</li>
              <li>Meilensteine deines Weges sammeln</li>
            </ul>
            <p className="text-sm text-text-subtle">
              Duis aute irure dolor in reprehenderit in voluptate velit esse
              cillum dolore eu fugiat nulla pariatur.
            </p>
          </div>
          <div className="flex flex-col justify-center gap-21 rounded-md border border-border bg-surface px-55 py-89">
            <h2 className="text-xl">Anmelden</h2>
            <p className="text-sm text-text-muted">
              Melde dich mit einem bestehenden Konto an. Du brauchst kein
              neues Passwort.
            </p>
            <button
              onClick={loginGoogle}
              className="flex min-h-55 w-full items-center justify-center gap-13 text-sm"
            >
              <FaGoogle aria-hidden="true" size={21} />
              Mit Google anmelden
            </button>
            <button
              onClick={loginDiscord}
              className="flex min-h-55 w-full items-center justify-center gap-13 text-sm"
            >
              <FaDiscord aria-hidden="true" size={21} />
              Mit Discord anmelden
            </button>
            <p className="text-xs text-text-subtle">
              Nur du siehst deine Einträge.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-page p-21">
      <Header userName={session.user.name} onLogout={logout} />
      <div id="notifications" />
      <Overview />
    </main>
  );
}
