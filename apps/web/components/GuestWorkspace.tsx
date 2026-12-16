"use client";
import { useEffect, useState } from "react";
import * as api from "../lib/client";
import { when } from "../lib/team";
import { TeamWorkspace } from "./TeamWorkspace";
import HandoffBackdrop from "./HandoffBackdrop";
import { DeliveryStack } from "./DeliveryStack";
import rec from "./Records.module.css";
import { Kicker } from "./UI";
import css from "./Executive.module.css";
import skin from "./Overview.module.css";

// Guest sessions never mount the operator bootstrap or request Northstar data.
export function GuestWorkspace() {
  const [expires, show] = useState("");
  const [busy, working] = useState(api.guestSession);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const ended = () => {
      show("");
      working(false);
      setError("Demo access ended. Request a fresh invitation to continue.");
    };
    const verify = async () => {
      if (!api.guestSession()) return;
      try {
        const result = await api.request("team/demo/session", {
          signal: AbortSignal.timeout(8000),
        });
        if (live && api.guestSession()) {
          show(result.expires);
          setError("");
        }
      } catch {
        if (live && api.guestSession()) {
          show("");
          setError("Connection unavailable. Checking access again shortly.");
        }
      } finally {
        if (live) working(false);
      }
    };
    window.addEventListener("monolith-guest-ended", ended);
    window.addEventListener("focus", verify);
    window.addEventListener("pageshow", verify);
    void verify();
    const timer = setInterval(verify, 12000);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("focus", verify);
      window.removeEventListener("pageshow", verify);
      window.removeEventListener("monolith-guest-ended", ended);
    };
  }, []);
  useEffect(() => {
    if (!expires) return;
    const timer = setTimeout(
      api.endGuestSession,
      Math.max(0, Date.parse(expires) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [expires]);
  return (
    <div
      className={"shell " + skin.fieldTheme}
      data-workspace="Agency operations"
    >
      <main className={css.guest}>
        <div className={css.page}>
          <div className={css.bar}>
            <Kicker>MONOLITH · Agency operations</Kicker>
            {expires && (
              <button
                className="btn"
                disabled={busy}
                onClick={async () => {
                  if (
                    !window.confirm(
                      "Leave this demo? A new invitation will be required.",
                    )
                  )
                    return;
                  working(true);
                  try {
                    await api.post("team/demo/leave", {});
                    api.endGuestSession();
                  } catch {
                    if (api.guestSession())
                      setError(
                        "Could not end the session. Check the connection and try again.",
                      );
                  } finally {
                    working(false);
                  }
                }}
              >
                Leave demonstration
              </button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          {expires ? (
            <>
              <p className={css.notice}>
                Private demonstration · ends {when(expires)} · fictional
                material only. Model calls and external actions are disabled.
              </p>
              <TeamWorkspace />
            </>
          ) : busy ? (
            <p role="status">Verifying invitation…</p>
          ) : (
            !api.guestSession() && (
              <section className={rec.entry}>
                <div className={rec.intro}>
                  <HandoffBackdrop warm={false} />
                  <span className={css.eyebrow}>Private demonstration</span>
                  <h1>Inside the agency</h1>
                  <p>
                    Follow a fictional website launch from the first brief to a
                    human release decision.
                  </p>
                  <DeliveryStack
                    states={Array.from({ length: 12 }, () => "pending")}
                  />
                  <small>12 stages · A separate workspace for each guest</small>
                </div>
                <div className={rec.redeem}>
                  <Kicker>Invitation required</Kicker>
                  <h2>Agency demonstration</h2>
                  <p>
                    Use the code from your host. Keep this tab open to retain
                    access.
                  </p>
                  <form
                    className={css.form + " " + css.entryForm}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const code = String(
                        new FormData(e.currentTarget).get("code"),
                      ).trim();
                      working(true);
                      setError("");
                      try {
                        const result = await api.request("team/demo/redeem", {
                          method: "POST",
                          headers: { Authorization: "Invite " + code },
                        });
                        api.setAccessToken(result.token);
                        show(result.expires);
                      } catch (e) {
                        setError(String(e));
                      } finally {
                        working(false);
                      }
                    }}
                  >
                    <label>
                      Invitation code
                      <input
                        type="password"
                        autoComplete="off"
                        name="code"
                        required
                        maxLength={100}
                      />
                    </label>
                    <button className="btn primary">Enter demonstration</button>
                  </form>
                  <ul className={css.entryFacts}>
                    <li>Single use · expires 24 hours after issue</li>
                    <li>Fictional projects</li>
                    <li>No model calls or external actions</li>
                  </ul>
                </div>
              </section>
            )
          )}
        </div>
      </main>
    </div>
  );
}
