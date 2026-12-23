import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronLeft, ChevronRight, ChevronsUpDown, Search } from "lucide-react";
import { count, label as humanize } from "../format";
import { isGroup, type FacetMenu, type MenuGroup, type MenuLeaf } from "./facetMenu";
import { aimingAt, type Point } from "./menuAim";

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Every typed word must appear in the label or slug; labels starting with the query come first. */
export function matchOptions<T extends { value: string; label: string }>(options: readonly T[], query: string): T[] {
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

type Row = { key: string; all: string } | { key: string; leaf: MenuLeaf } | { key: string; group: MenuGroup };

/** How long the pointer may rest on a sibling row, on its way to the submenu, before that row takes over. */
const AIM_MS = 300;
const canDrillOnly = () =>
  typeof window !== "undefined" && Boolean(window.matchMedia?.("(hover: none), (max-width: 760px)").matches);

/**
 * A filter menu (Radix popover). Browsing shows groups with flyout submenus, or drills into them where there is no
 * hover or no room. Typing replaces all of it with one flat list of every match.
 */
export function Combobox({
  ariaLabel,
  value,
  menu,
  onChange,
  allLabel,
  searchable = true,
  className = "",
}: {
  ariaLabel: string;
  value: string;
  menu: FacetMenu;
  onChange: (value: string) => void;
  /** Text of the "no filter" row; omit when a value is always set. */
  allLabel?: string;
  searchable?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [level, setLevel] = useState<"root" | "sub">("root");
  const [subActive, setSubActive] = useState(0);
  const [drill, setDrill] = useState(false);
  const id = useId();
  const content = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const sub = useRef<HTMLDivElement>(null);
  const trail = useRef<Point[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const byKeys = useRef(false);

  const selected = menu.options.find(o => o.value === value);
  const text = (o: MenuLeaf) => (o.count == null ? o.label : `${o.label} (${count(o.count)})`);
  const shown = selected ? text(selected) : value ? humanize(value) : (allLabel ?? "");

  const searching = Boolean(query.trim());
  const grouped = menu.entries.some(isGroup);
  const browse: Row[] = [];
  if (allLabel) browse.push({ key: "all", all: allLabel });
  // With nothing typed, keep the current choice in reach however far down, or deep inside a group, it sits.
  const listed = grouped && menu.entries.some(e => !isGroup(e) && e.value === value);
  if (selected && !listed) browse.push({ key: "current", leaf: { ...selected, depth: 0 } });
  for (const entry of menu.entries) {
    if (isGroup(entry)) browse.push({ key: "group:" + entry.id, group: entry });
    else if (grouped || entry !== selected) browse.push({ key: entry.value, leaf: entry });
  }
  const rows: Row[] = searching ? matchOptions(menu.options, query).map(leaf => ({ key: leaf.value, leaf })) : browse;
  const openRow = searching ? undefined : rows.find(r => "group" in r && r.group.id === openId);
  const openGroup = openRow && "group" in openRow ? openRow.group : undefined;
  const drilled = drill && Boolean(openGroup);
  const inSub = Boolean(openGroup) && (drilled || level === "sub");
  const current = Math.min(active, rows.length - 1);
  const rootId = (i: number) => `${id}r${i}`;
  const subId = (i: number) => `${id}s${i}`;
  const activeId = inSub ? subId(subActive) : rows.length ? rootId(current) : undefined;

  const stopWaiting = () => clearTimeout(timer.current);
  useEffect(() => stopWaiting, []);

  const home = () => {
    stopWaiting();
    setOpenId(null);
    setLevel("root");
    // The current choice if there is one, else the first row.
    setActive(Math.max(0, browse.findIndex(r => "leaf" in r && r.leaf.value === value)));
  };
  const openChange = (next: boolean) => {
    stopWaiting();
    setOpen(next);
    if (!next) return;
    setQuery("");
    setDrill(canDrillOnly());
    byKeys.current = true;
    home();
  };
  const choose = (next: string) => {
    openChange(false);
    if (next !== value) onChange(next);
  };

  const enter = (group: MenuGroup, index: number) => {
    stopWaiting();
    setActive(index);
    setOpenId(group.id);
    setSubActive(Math.max(0, group.items.findIndex(i => i.value === value)));
    setLevel("sub");
  };
  const back = () => {
    const at = rows.findIndex(r => "group" in r && r.group.id === openId);
    setOpenId(null);
    setLevel("root");
    setActive(Math.max(0, at));
  };
  const run = (row: Row, index: number) => {
    if ("group" in row) enter(row.group, index);
    else choose("all" in row ? "" : row.leaf.value);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    const size = inSub ? openGroup!.items.length : rows.length;
    const at = inSub ? subActive : current;
    let to: number | undefined;
    if (e.key === "ArrowDown") to = Math.min(size - 1, at + 1);
    else if (e.key === "ArrowUp") to = Math.max(0, at - 1);
    else if (e.key === "Home" && !searching) to = 0;
    else if (e.key === "End" && !searching) to = size - 1;
    if (to !== undefined) {
      e.preventDefault();
      stopWaiting();
      byKeys.current = true;
      if (inSub) {
        setSubActive(to);
        setLevel("sub");
      } else {
        setActive(to);
        setOpenId(null);
      }
      return;
    }
    const row = rows[current];
    if (e.key === "ArrowRight" && !searching && !inSub && row && "group" in row) {
      e.preventDefault();
      byKeys.current = true;
      enter(row.group, current);
    } else if (e.key === "ArrowLeft" && inSub) {
      e.preventDefault();
      byKeys.current = true;
      back();
    } else if (e.key === "Enter") {
      // The back button answers Enter itself.
      if ((e.target as HTMLElement).closest?.(".combo-back")) return;
      e.preventDefault();
      byKeys.current = true;
      if (inSub) {
        const leaf = openGroup!.items[subActive];
        if (leaf) choose(leaf.value);
      } else if (row) run(row, current);
    }
  };

  const hover = (row: Row, index: number) => {
    stopWaiting();
    setActive(index);
    setLevel("root");
    setOpenId("group" in row ? row.group.id : null);
    if ("group" in row) setSubActive(-1);
  };
  const onRowMove = (e: PointerEvent, row: Row, index: number) => {
    if (e.pointerType === "touch") return;
    byKeys.current = false;
    if (drill || searching) {
      setActive(index);
      return;
    }
    const panel = sub.current;
    const from = trail.current[0];
    if (panel && from && openGroup && !("group" in row && row.group.id === openGroup.id)) {
      const box = panel.getBoundingClientRect();
      const list = content.current!.getBoundingClientRect();
      const edge = { x: box.left >= list.left ? box.left : box.right, top: box.top, bottom: box.bottom };
      if (aimingAt(from, { x: e.clientX, y: e.clientY }, edge)) {
        stopWaiting();
        timer.current = setTimeout(() => hover(row, index), AIM_MS);
        return;
      }
    }
    hover(row, index);
  };

  /** Puts the flyout beside its row, inside the window; with room on neither side, drill in instead. */
  const place = () => {
    const panel = sub.current;
    const box = content.current;
    const row = box?.querySelector<HTMLElement>('[aria-expanded="true"][data-group]');
    if (!panel || !box || !row) return;
    const around = box.getBoundingClientRect();
    const width = panel.offsetWidth;
    const right = around.right + width + 4 <= window.innerWidth - 8;
    if (!right && around.left - width - 4 < 8) {
      setDrill(true);
      setLevel("sub");
      return;
    }
    panel.style.left = right ? "calc(100% + 4px)" : "auto";
    panel.style.right = right ? "auto" : "calc(100% + 4px)";
    const lowest = window.innerHeight - 8 - panel.offsetHeight - around.top;
    const top = Math.min(row.getBoundingClientRect().top - around.top - 5, lowest);
    panel.style.top = `${Math.max(top, 8 - around.top)}px`;
  };
  useEffect(() => {
    if (!open || !byKeys.current || !activeId) return;
    document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeId]);
  useLayoutEffect(() => {
    if (open && openGroup && !drill) place();
  });

  const item = (leaf: MenuLeaf, key: string, domId: string, highlighted: boolean, move: (e: PointerEvent) => void) => (
    <div
      key={key}
      id={domId}
      role="option"
      aria-selected={highlighted}
      data-selected={highlighted}
      data-value={leaf.value}
      className="combo-item"
      style={leaf.depth ? { paddingLeft: 8 + leaf.depth * 14 } : undefined}
      onPointerMove={move}
      onMouseDown={e => e.preventDefault()}
      onClick={() => choose(leaf.value)}
    >
      <Check size={14} className={"combo-check" + (leaf.value === value ? " is-on" : "")} aria-hidden="true" />
      <span className="combo-text">
        {leaf.label}
        {(searching ? leaf.context : leaf.hint) && (
          <small className="combo-context">{searching ? leaf.context : leaf.hint}</small>
        )}
      </span>
      {leaf.count != null && <span className="combo-count">{count(leaf.count)}</span>}
    </div>
  );

  const rootRow = (row: Row, i: number) => {
    const highlighted = !inSub && i === current;
    const move = (e: PointerEvent) => onRowMove(e, row, i);
    if ("leaf" in row) return item(row.leaf, row.key, rootId(i), highlighted, move);
    if ("all" in row)
      return (
        <div
          key={row.key}
          id={rootId(i)}
          role="option"
          aria-selected={highlighted}
          data-selected={highlighted}
          className="combo-item"
          onPointerMove={move}
          onMouseDown={e => e.preventDefault()}
          onClick={() => choose("")}
        >
          <Check size={14} className={"combo-check" + (!value ? " is-on" : "")} aria-hidden="true" />
          <span className="combo-text">{row.all}</span>
          {menu.noun && (
            <span className="combo-count">
              {count(menu.options.length)} {menu.noun}
            </span>
          )}
        </div>
      );
    const expanded = row.group.id === openGroup?.id;
    const holds = row.group.items.some(x => x.value === value);
    return (
      <div
        key={row.key}
        id={rootId(i)}
        role="option"
        aria-selected={highlighted}
        aria-haspopup="listbox"
        aria-expanded={expanded}
        data-selected={highlighted || (expanded && !drill)}
        data-group={row.group.id}
        className="combo-item"
        onPointerMove={move}
        onMouseDown={e => e.preventDefault()}
        onClick={() => {
          byKeys.current = false;
          enter(row.group, i);
        }}
      >
        <span className={"combo-dot" + (holds ? " is-on" : "")} aria-hidden="true" />
        <span className="combo-text">{row.group.label}</span>
        <span className="combo-count">
          {count(row.group.items.length)} {row.group.items.length === 1 ? row.group.noun.replace(/s$/, "") : row.group.noun}
        </span>
        <ChevronRight size={14} className="combo-chevron" aria-hidden="true" />
      </div>
    );
  };

  const subRows = openGroup?.items.map((leaf, i) =>
    item(leaf, leaf.value, subId(i), inSub && i === subActive, e => {
      if (e.pointerType === "touch") return;
      stopWaiting();
      byKeys.current = false;
      setSubActive(i);
      setLevel("sub");
    }),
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
          ref={content}
          className="combo-content"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          aria-label={ariaLabel}
          onKeyDown={onKeyDown}
          onPointerMoveCapture={e => {
            trail.current = [...trail.current.slice(-3), { x: e.clientX, y: e.clientY }];
          }}
          onEscapeKeyDown={e => {
            // Escape leaves the submenu first, then the menu.
            if (!inSub) return;
            e.preventDefault();
            back();
          }}
          onOpenAutoFocus={e => {
            // Without a search field the list itself takes focus, so arrow keys work.
            if (searchable) return;
            e.preventDefault();
            list.current?.focus();
          }}
        >
          {searchable && (
            <div className="combo-search">
              <Search size={14} aria-hidden="true" />
              <input
                type="text"
                role="combobox"
                aria-label={ariaLabel}
                aria-expanded="true"
                aria-controls={id}
                aria-activedescendant={activeId}
                aria-autocomplete="list"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Type to filter…"
                value={query}
                onChange={e => {
                  stopWaiting();
                  byKeys.current = true;
                  setQuery(e.target.value);
                  if (e.target.value.trim()) {
                    setOpenId(null);
                    setLevel("root");
                    setActive(0);
                  } else home();
                  if (list.current) list.current.scrollTop = 0;
                }}
              />
            </div>
          )}
          {drilled && (
            <button type="button" className="combo-back" onMouseDown={e => e.preventDefault()} onClick={back}>
              <ChevronLeft size={14} aria-hidden="true" />
              {openGroup!.label}
            </button>
          )}
          <div
            ref={list}
            id={id}
            role="listbox"
            aria-label={drilled ? openGroup!.label : ariaLabel}
            aria-activedescendant={searchable ? undefined : activeId}
            tabIndex={-1}
            className="combo-list"
            key={drilled ? openGroup!.id : "root"}
            onScroll={() => {
              if (openGroup && !drill) place();
            }}
          >
            {drilled ? subRows : rows.map(rootRow)}
            {searching && !rows.length && <div className="combo-note">No matches</div>}
          </div>
          {openGroup && !drill && (
            <div
              ref={sub}
              role="listbox"
              aria-label={openGroup.label}
              className="combo-sub"
              key={openGroup.id}
              onPointerEnter={() => {
                stopWaiting();
                setActive(rows.indexOf(openRow!));
              }}
            >
              {subRows}
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
