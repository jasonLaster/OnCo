import { useState, type ReactNode } from "react";
import { History, Search } from "lucide-react";
import type { Fields, Identity, Json } from "./api";
import { label } from "./format";
import { setParams } from "./router";

export function Heading({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="heading">
      <h1>{children}</h1>
      {aside}
    </div>
  );
}
export function Skeleton() {
  return (
    <div className="skeleton" role="status" aria-label="Loading">
      <i />
      <i />
      <i />
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty panel" role="status">
      {children}
    </div>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (q: string) => void;
  placeholder: string;
}) {
  return (
    <label className="search">
      <Search size={18} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
      <kbd>/</kbd>
    </label>
  );
}
export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}
export function HistoryButton({
  row,
  className = "subtle",
  label: textLabel = "Revision History",
}: {
  row: Identity;
  className?: string;
  label?: string;
}) {
  return (
    <button className={className} onClick={() => setParams({ inspect: row.kind, key: row.key })}>
      <History size={15} />
      {textLabel}
    </button>
  );
}
export function Raw({ value }: { value: Json }) {
  const [open, toggle] = useState(false);
  return (
    <details className="raw" onToggle={e => toggle(e.currentTarget.open)}>
      <summary>Raw JSON</summary>
      {open && <pre>{JSON.stringify(value, null, 2)}</pre>}
    </details>
  );
}
function Value({ value }: { value: Json }) {
  if (Array.isArray(value))
    return (
      <ul>
        {value.map((v, i) => (
          <li key={i}>
            <Value value={v} />
          </li>
        ))}
      </ul>
    );
  if (value && typeof value === "object") return <FieldList fields={value} />;
  return <span className="prose">{String(value)}</span>;
}

function Field({ name, value, expanded }: { name: string; value: Json; expanded: boolean }) {
  const [open, toggle] = useState(expanded);
  const title = label(name);
  if (value === null || value === "" || (Array.isArray(value) && !value.length)) return null;
  if (typeof value !== "object")
    return (
      <div>
        <dt>{title}</dt>
        <dd>
          <Value value={value} />
        </dd>
      </div>
    );
  return (
    <div className="complex">
      <dt>
        <button aria-expanded={open} onClick={() => toggle(!open)}>
          {open ? "−" : "+"} {title} {Array.isArray(value) && " (" + value.length + ")"}
        </button>
      </dt>
      {open && (
        <dd>
          <Value value={value} />
        </dd>
      )}
    </div>
  );
}
export function FieldList({
  fields,
  priority = [],
  omit = [],
}: {
  fields: Fields;
  priority?: string[];
  omit?: string[];
}) {
  const keys = Object.keys(fields).filter(k => !omit.includes(k));
  return (
    <dl className="fields">
      {[...priority.filter(k => keys.includes(k)), ...keys.filter(k => !priority.includes(k))].map(k => (
        <Field key={k} name={k} value={fields[k]!} expanded={priority.includes(k)} />
      ))}
    </dl>
  );
}
