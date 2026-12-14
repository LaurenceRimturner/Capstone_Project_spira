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
      <main className="mx-auto max-w-page p-21">
        <Header />
        {signInFailed && (
          <Notification
            message="Anmeldung fehlgeschlagen. Bitte versuche es erneut."
            type="error"
          />
        )}
        <button onClick={loginGoogle} className="flex items-center gap-8">
          <FaGoogle aria-hidden="true" />
          Mit Google anmelden
        </button>
        <button onClick={loginDiscord} className="flex items-center gap-8">
          <FaDiscord aria-hidden="true" />
          Mit Discord anmelden
        </button>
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
