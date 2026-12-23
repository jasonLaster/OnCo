import { entitiesHref, trialsHref } from "./links";

/** Trials are one entity kind with two views: the trial records, and the audited protocol specs. */
export function TrialViewSwitch({ view }: { view: "records" | "specs" }) {
  const views = [
    { id: "records", text: "Trial records", href: entitiesHref("trial") },
    { id: "specs", text: "Protocol specs", href: trialsHref() },
  ];
  return (
    <nav className="ent-slice-strip trial-view-switch" aria-label="Trial views">
      <span className="ent-slice-label">{view === "specs" ? "Entities · Trials" : "Trials"}</span>
      {views.map(v => (
        <a
          key={v.id}
          href={v.href}
          className={"ent-slice-pill" + (v.id === view ? " is-active" : "")}
          aria-current={v.id === view ? "page" : undefined}
        >
          {v.text}
        </a>
      ))}
    </nav>
  );
}
