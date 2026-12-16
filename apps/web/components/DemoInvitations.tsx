"use client";
import { useEffect, useState } from "react";
import * as api from "../lib/client";
import { when } from "../lib/team";
import { Kicker } from "./UI";
import css from "./Executive.module.css";

type Invite = {
  id: string;
  label: string;
  expires: string;
  actor: string;
  status: string;
};
const endpoint = "team/demo/invitations";
export function DemoInvitations() {
  const [rows, setRows] = useState<Invite[]>([]);
  const [issued, setIssued] = useState<Invite & { code: string }>();
  const [busy, working] = useState(false);
  const [error, setError] = useState("");
  const sameOrigin = api.server === location.origin;
  async function refresh() {
    setError("");
    try {
      setRows(await api.request(endpoint));
    } catch (e) {
      setError(String(e));
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function change(label: string, id?: string) {
    working(true);
    setError("");
    try {
      if (id) {
        await api.post(endpoint + "/" + id + "/revoke", {});
        if (id === issued?.id) setIssued(undefined);
      } else {
        setIssued(await api.post(endpoint, { label }));
      }
      await refresh();
      return true;
    } catch (e) {
      setError(String(e));
      return false;
    } finally {
      working(false);
    }
  }
  return (
    <section className={css.surface} aria-label="Demo invitations">
      <Kicker>Administrator · guest access</Kicker>
      <h2>24-hour demonstrations</h2>
      <p>
        Each invitation starts a separate fictional workspace. Access ends 24
        hours after issue. Model calls, external delivery and connections are
        disabled.
      </p>
      {sameOrigin ? (
        <form
          className={css.form}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            if (await change(String(new FormData(f).get("label")))) f.reset();
          }}
        >
          <label>
            Invitation label
            <input
              name="label"
              required
              maxLength={80}
              type="text"
              placeholder="Design workshop"
            />
          </label>
          <button className="btn primary" disabled={busy || !!issued}>
            Create invitation
          </button>
        </form>
      ) : (
        <p>Open the workspace on its API origin to create invitations.</p>
      )}
      {issued && (
        <div className={css.guide}>
          <h3>
            {issued.label} · expires {when(issued.expires)}
          </h3>
          <p>
            Share the entry address and single-use code privately. The code
            appears only here. Guests also need access to the hosting
            environment.
          </p>
          <div className={css.form}>
            <label>
              Demo entry address
              <input
                readOnly
                onFocus={(e) => e.target.select()}
                value={location.origin + "/?demo=1"}
              />
            </label>
            <label>
              One-time invitation code
              <input
                readOnly
                autoComplete="off"
                onFocus={(e) => e.target.select()}
                value={issued.code}
              />
            </label>
          </div>
          <button className="btn" onClick={() => setIssued(undefined)}>
            Hide code
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <button className={css.inline} disabled={busy} onClick={refresh}>
        Refresh invitations
      </button>
      {rows.map((i) => (
        <div key={i.id} className={css.receipt}>
          <strong>
            {i.label} · {i.status}
          </strong>
          <p>
            {i.actor} · expires {when(i.expires)}
          </p>
          {["invited", "active"].includes(i.status) && (
            <button
              className="btn"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Revoke this invitation and end guest access immediately?",
                  )
                )
                  void change(i.label, i.id);
              }}
            >
              Revoke {i.label}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
