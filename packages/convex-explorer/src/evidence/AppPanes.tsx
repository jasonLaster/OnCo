import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

/**
 * Three-pane application layout shared by the claims, entities and decisions pages:
 * a filter sidebar, a simple list, and the selected record's detail. The sidebar and list
 * widths are resizable and shared across pages, so every directory keeps the same shape.
 */

export type PaneWidths = { sidebar: number; list: number };

export const PANE_DEFAULTS: PaneWidths = { sidebar: 232, list: 380 };
export const PANE_LIMITS = {
  sidebar: { min: 180, max: 360 },
  list: { min: 260, max: 640 },
} as const;
const STORAGE_KEY = "onco.panes.v1";
const KEY_STEP = 16;

export function clampPane(pane: keyof PaneWidths, value: number): number {
  const { min, max } = PANE_LIMITS[pane];
  return Math.round(Math.min(max, Math.max(min, value)));
}

export function readStoredWidths(raw: string | null): PaneWidths {
  if (!raw) return PANE_DEFAULTS;
  try {
    const parsed = JSON.parse(raw) as Partial<PaneWidths>;
    return {
      sidebar: typeof parsed.sidebar === "number" ? clampPane("sidebar", parsed.sidebar) : PANE_DEFAULTS.sidebar,
      list: typeof parsed.list === "number" ? clampPane("list", parsed.list) : PANE_DEFAULTS.list,
    };
  } catch {
    return PANE_DEFAULTS;
  }
}

function usePaneWidths(): [PaneWidths, (pane: keyof PaneWidths, value: number) => void] {
  const [widths, setWidths] = useState<PaneWidths>(PANE_DEFAULTS);

  // Read after mount so the server-rendered markup and the first client render agree.
  useEffect(() => {
    try {
      setWidths(readStoredWidths(localStorage.getItem(STORAGE_KEY)));
    } catch {
      /* Storage unavailable. */
    }
  }, []);

  const setPane = useCallback((pane: keyof PaneWidths, value: number) => {
    setWidths(prev => {
      const next = { ...prev, [pane]: clampPane(pane, value) };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* Storage unavailable. */
      }
      return next;
    });
  }, []);

  return [widths, setPane];
}

function PaneHandle({
  pane,
  label,
  value,
  onResize,
}: {
  pane: keyof PaneWidths;
  label: string;
  value: number;
  onResize: (pane: keyof PaneWidths, value: number) => void;
}) {
  const drag = useRef<{ startX: number; startValue: number } | null>(null);
  const [active, setActive] = useState(false);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startValue: value };
    setActive(true);
    document.documentElement.classList.add("is-resizing-panes");
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    onResize(pane, drag.current.startValue + e.clientX - drag.current.startX);
  };
  const endDrag = () => {
    drag.current = null;
    setActive(false);
    document.documentElement.classList.remove("is-resizing-panes");
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") onResize(pane, value - KEY_STEP);
    else if (e.key === "ArrowRight") onResize(pane, value + KEY_STEP);
    else if (e.key === "Home") onResize(pane, PANE_LIMITS[pane].min);
    else if (e.key === "End") onResize(pane, PANE_LIMITS[pane].max);
    else return;
    e.preventDefault();
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={PANE_LIMITS[pane].min}
      aria-valuemax={PANE_LIMITS[pane].max}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      className={"pane-handle" + (active ? " is-active" : "")}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onDoubleClick={() => onResize(pane, PANE_DEFAULTS[pane])}
      onKeyDown={onKeyDown}
    />
  );
}

export function AppPanes({
  sidebar,
  sidebarLabel,
  list,
  listLabel,
  detail,
  detailLabel,
  detailKey,
  hasDetail,
  mobileNav,
}: {
  sidebar: ReactNode;
  sidebarLabel: string;
  list: ReactNode;
  listLabel: string;
  /** Omit for a page with no detail: the list then takes the remaining width. */
  detail?: ReactNode;
  detailLabel: string;
  /** Changes when another record opens: the detail pane scrolls back to its top. */
  detailKey?: string;
  /** A record is open: on narrow screens the detail replaces the list. */
  hasDetail: boolean;
  /** Shown above the list when the sidebar is hidden on narrow screens. */
  mobileNav?: ReactNode;
}) {
  const [widths, setPane] = usePaneWidths();
  const listRef = useRef<HTMLElement | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    detailRef.current?.scrollTo?.({ top: 0 });
    // Bring a deep-linked or keyboard-selected row into view without moving the page.
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !row) return;
    const listBox = list.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();
    if (rowBox.top < listBox.top || rowBox.bottom > listBox.bottom) {
      list.scrollTo?.({
        top: list.scrollTop + rowBox.top - listBox.top - listBox.height / 3,
      });
    }
  }, [detailKey]);
  const withDetail = detail !== undefined;
  const style = {
    "--pane-sidebar": `${widths.sidebar}px`,
    "--pane-list": `${widths.list}px`,
  } as CSSProperties;

  return (
    <div className={"app-panes" + (hasDetail ? " has-detail" : "") + (withDetail ? "" : " no-detail")} style={style}>
      <aside className="app-pane app-pane-sidebar" aria-label={sidebarLabel}>
        {sidebar}
      </aside>
      <PaneHandle pane="sidebar" label="Resize filters" value={widths.sidebar} onResize={setPane} />
      <section className="app-pane app-pane-list" aria-label={listLabel} ref={listRef}>
        {mobileNav && <div className="app-pane-mobile-nav">{mobileNav}</div>}
        {list}
      </section>
      {withDetail && (
        <>
          <PaneHandle pane="list" label="Resize list" value={widths.list} onResize={setPane} />
          <section className="app-pane app-pane-detail" aria-label={detailLabel} ref={detailRef}>
            {detail}
          </section>
        </>
      )}
    </div>
  );
}

/** Placeholder for the detail pane when nothing is selected. */
export function PaneEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="pane-empty" role="status">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}
