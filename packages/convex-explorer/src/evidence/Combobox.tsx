import { useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Command } from "cmdk";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import type { FacetOption } from "../api";
import { count, label as humanize } from "../format";

type Option = Pick<FacetOption, "value" | "label"> & { count?: number };

/** Rows drawn at once: the drug and target facets run to thousands. */
export const COMBOBOX_LIMIT = 100;
const ALL = "__all";

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Every typed word must appear in the label or slug; labels starting with the query come first. */
export function matchOptions<T extends Option>(options: readonly T[], query: string): T[] {
  const q = fold(query.trim());
  if (!q) return [...options];
  const words = q.split(/\s+/);
  const hits = options.filter(o => {
    const text = fold(`${o.label} ${o.value}`);
    return words.every(w => text.includes(w));
  });
  const starts = (o: T) => fold(o.label).startsWith(q);
  return [...hits.filter(starts), ...hits.filter(o => !starts(o))];
}

/** shadcn-style combobox (Radix popover + cmdk), styled with the reader's own tokens. */
export function Combobox({
  ariaLabel,
  value,
  options,
  onChange,
  allLabel,
  searchable = true,
  className = "",
}: {
  ariaLabel: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  /** Text of the "no filter" row; omit when a value is always set. */
  allLabel?: string;
  searchable?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("");
  const root = useRef<HTMLDivElement>(null);

  const selected = options.find(o => o.value === value);
  const text = (o: Option) => (o.count == null ? o.label : `${o.label} (${count(o.count)})`);
  const shown = selected ? text(selected) : value ? humanize(value) : (allLabel ?? "");

  let matches = matchOptions(options, query);
  // With nothing typed, keep the current choice in reach however far down the list it sits.
  if (!query.trim() && selected) matches = [selected, ...matches.filter(o => o !== selected)];
  const rows = matches.slice(0, COMBOBOX_LIMIT);
  const hidden = matches.length - rows.length;

  const openChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setQuery("");
      setActive(value || ALL);
    }
  };
  const choose = (next: string) => {
    openChange(false);
    if (next !== value) onChange(next);
  };
  const row = (key: string, chosen: boolean, next: string, content: string) => (
    <Command.Item key={key} value={key} className="combo-item" onSelect={() => choose(next)}>
      <Check size={14} className={"combo-check" + (chosen ? " is-on" : "")} aria-hidden="true" />
      <span>{content}</span>
    </Command.Item>
  );

  return (
    <Popover.Root open={open} onOpenChange={openChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          role="combobox"
          aria-label={ariaLabel}
          className={"combo-trigger " + className}
          title={shown}
        >
          <span>{shown}</span>
          <ChevronsUpDown size={14} aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="combo-content"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={e => {
            // Without a search field the list itself takes focus, so arrow keys work.
            if (searchable) return;
            e.preventDefault();
            root.current?.focus();
          }}
        >
          <Command ref={root} tabIndex={-1} label={ariaLabel} shouldFilter={false} value={active} onValueChange={setActive}>
            {searchable && (
              <div className="combo-search">
                <Search size={14} aria-hidden="true" />
                <Command.Input
                  placeholder="Type to filter…"
                  value={query}
                  onValueChange={next => {
                    setQuery(next);
                    setActive(next.trim() ? (matchOptions(options, next)[0]?.value ?? "") : value || ALL);
                  }}
                />
              </div>
            )}
            <Command.List className="combo-list">
              {allLabel && !query.trim() && row(ALL, !value, "", allLabel)}
              {rows.map(o => row(o.value, o.value === value, o.value, text(o)))}
              {query.trim() && !rows.length && <div className="combo-note">No matches</div>}
              {hidden > 0 && <div className="combo-note">{count(hidden)} more. Keep typing to narrow.</div>}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
