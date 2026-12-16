import { useEffect, useRef } from "react";
import { useQuery } from "convex/react";
import { ArrowRight, X } from "lucide-react";
import { api, type Edition, type OverviewData } from "./api";
import { count } from "./format";
import { setParams } from "./router";
import { Empty, Heading, Raw, Skeleton, Tag } from "./ui";

export function EditionList({
  editions,
  published,
  compact = false,
}: {
  editions: Edition[];
  published: number | null;
  compact?: boolean;
}) {
  if (!editions.length) return <Empty>No immutable editions recorded.</Empty>;
  return (
    <ol className="editions">
      {editions.map(e => (
        <li key={e.seq}>
          <div className="line">
            <strong>Edition #{e.seq}</strong>
            {published === e.seq && <Tag>Published</Tag>}
          </div>
          <p className="meta">
            {count(e.rows)} rows · {count(e.bytes)} bytes{e.parentSeq !== null && " · Parent #" + e.parentSeq}
          </p>
          {compact ? (
            <code title={e.contentSha256}>SHA-256 {e.contentSha256.slice(0, 14)}…</code>
          ) : (
            <>
              <p>
                Manifest SHA-256 <code>{e.manifestSha256}</code>
              </p>
              <p>
                Content SHA-256 <code>{e.contentSha256}</code>
              </p>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

export function Editions({ data }: { data: OverviewData }) {
  return (
    <>
      <Heading
        aside={
          <span>
            Promotion #{data.tip.seq}
            {data.tip.inFlight && " · In flight " + data.tip.inFlight}
          </span>
        }
      >
        Editions & audit trail
      </Heading>
      <form
        className="panel pad inspector"
        onSubmit={e => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setParams({ inspect: String(form.get("kind")).trim(), key: String(form.get("key")).trim() });
        }}
      >
        <h2>Revision inspector</h2>
        <label>
          Kind
          <input name="kind" defaultValue="paper-result" required pattern=".*\S.*" />
        </label>
        <label>
          Key
          <input name="key" placeholder="Exact row key" required pattern=".*\S.*" />
        </label>
        <button className="primary">
          Inspect <ArrowRight size={16} />
        </button>
      </form>
      <div className="panel pad">
        <div className="spread">
          <h2>Immutable editions</h2>
          <span className="meta">Up to 50 latest editions</span>
        </div>
        <EditionList editions={data.editions} published={data.tip.published} />
      </div>
    </>
  );
}

export function RevisionDrawer({ kind, rowKey }: { kind: string; rowKey: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const data = useQuery(api.getRevisionHistory, { kind, key: rowKey });
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const close = () => setParams({ inspect: undefined, key: undefined });
  return (
    <dialog
      aria-labelledby="history-title"
      ref={dialog}
      onCancel={close}
      onClick={e => {
        if (e.target === e.currentTarget && e.clientX < e.currentTarget.getBoundingClientRect().left) close();
      }}
    >
      <div className="spread">
        <h2 id="history-title">Revision History</h2>
        <button aria-label="Close history" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <p>
        <Tag>{kind}</Tag> <code>{rowKey}</code>
      </p>
      {!data ? (
        <Skeleton />
      ) : (
        <>
          {data.head ? (
            <section className="panel pad">
              <strong>
                Head #{data.head.seq} · {data.head.status}
              </strong>
              <p className="meta">
                {data.head.group} {data.head.ordinal != null && "· Position " + data.head.ordinal}
              </p>
              <code>{data.head.rev}</code>
              {data.body && <Raw value={data.body} />}
            </section>
          ) : (
            <Empty>No head found for this kind and key.</Empty>
          )}
          <h3>Timeline · {data.revisions.length} most recent</h3>
          <ol className="editions">
            {data.revisions.map(r => (
              <li key={r.createdSeq}>
                <strong>
                  #{r.createdSeq} · {r.op}
                </strong>{" "}
                · {r.author}
                <p className="meta">
                  {count(r.bytes)} bytes{r.supersededSeq != null && " · Superseded at #" + r.supersededSeq}
                </p>
                <p>{r.changeset}</p>
                <code>{r.rev}</code>
              </li>
            ))}
          </ol>
        </>
      )}
    </dialog>
  );
}
