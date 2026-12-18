import type { ReactNode } from "react";

/** The Claims page's line icons: 24px grid, 1.75 stroke, drawn at 12 or 14px. */
function Icon({ small, className, children, round = true }: {
  small?: boolean;
  className?: string;
  children: ReactNode;
  round?: boolean;
}) {
  return (
    <svg
      className={"icon" + (small ? " icon-sm" : "") + (className ? " " + className : "")}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap={round ? "round" : undefined}
      strokeLinejoin={round ? "round" : undefined}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const SearchIcon = () => (
  <Icon>
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </Icon>
);
export const FiltersIcon = () => (
  <Icon>
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="7" y1="12" x2="17" y2="12" />
    <line x1="10" y1="18" x2="14" y2="18" />
  </Icon>
);
export const CloseIcon = ({ small }: { small?: boolean }) => (
  <Icon small={small}>
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
  </Icon>
);
export const ChevronDownIcon = ({ className }: { className?: string }) => (
  <Icon small className={className}>
    <polyline points="6 9 12 15 18 9" />
  </Icon>
);
export const ChevronRightIcon = ({ className }: { className?: string }) => (
  <Icon small className={className}>
    <polyline points="9 6 15 12 9 18" />
  </Icon>
);
export const ArticleIcon = () => (
  <Icon small>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <line x1="8" y1="8" x2="16" y2="8" />
    <line x1="8" y1="12" x2="13" y2="12" />
  </Icon>
);

export const PresetGridIcon = () => (
  <Icon small round={false}>
    <rect x="4" y="4" width="6" height="6" rx="1" />
    <rect x="14" y="4" width="6" height="6" rx="1" />
    <rect x="4" y="14" width="6" height="6" rx="1" />
    <rect x="14" y="14" width="6" height="6" rx="1" />
  </Icon>
);
export const PresetCircleIcon = () => (
  <Icon small round={false}>
    <circle cx="12" cy="12" r="7" />
  </Icon>
);
export const PresetCrossIcon = () => (
  <Icon small round={false}>
    <circle cx="12" cy="12" r="7" />
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </Icon>
);
export const PresetPairIcon = () => (
  <Icon small round={false}>
    <circle cx="9.5" cy="12" r="6" />
    <circle cx="14.5" cy="12" r="6" />
  </Icon>
);

export const TransferIcon = () => (
  <Icon>
    <circle cx="5" cy="12" r="2.5" />
    <circle cx="19" cy="12" r="2.5" />
    <path d="M7.5 12c2.5-4 6.5-4 9 0" />
    <path d="M14.5 9.2l2 2.8-3.2.6" />
  </Icon>
);
export const QuickViewIcon = () => (
  <Icon>
    <path d="M7 4h10v16l-5-3.5L7 20z" />
  </Icon>
);
export const SparkleIcon = () => (
  <Icon>
    <path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8L11 3z" />
    <path d="M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15z" />
  </Icon>
);

export const FACET_ICONS: Record<string, () => ReactNode> = {
  cancer: () => (
    <Icon small>
      <polygon points="12 4 21 20 3 20 12 4" />
    </Icon>
  ),
  subtype: () => (
    <Icon small>
      <circle cx="12" cy="12" r="8" />
    </Icon>
  ),
  setting: () => (
    <Icon small>
      <circle cx="12" cy="12" r="8" />
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="4" y1="12" x2="20" y2="12" />
    </Icon>
  ),
  stage: () => (
    <Icon small>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" opacity="0.25" />
    </Icon>
  ),
  rcb: () => (
    <Icon small>
      <circle cx="12" cy="12" r="8" strokeDasharray="3 3" />
    </Icon>
  ),
  drug: () => (
    <Icon small>
      <circle cx="7" cy="12" r="3" />
      <circle cx="17" cy="7" r="3" />
      <circle cx="17" cy="17" r="3" />
      <line x1="9.7" y1="10.7" x2="14.3" y2="8.3" />
      <line x1="9.7" y1="13.3" x2="14.3" y2="15.7" />
    </Icon>
  ),
  target: () => (
    <Icon small>
      <circle cx="12" cy="12" r="8" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </Icon>
  ),
  payload: () => (
    <Icon small>
      <path d="M12 3L6 13a6 6 0 1 0 12 0L12 3Z" />
    </Icon>
  ),
  endpoint: () => (
    <Icon small>
      <circle cx="12" cy="12" r="9" />
      <polyline points="7 12 10 12 11.5 9 13.5 15 15 12 17 12" />
    </Icon>
  ),
  claimKind: () => (
    <Icon small>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <line x1="9" y1="8" x2="15" y2="8" />
      <line x1="9" y1="12" x2="15" y2="12" />
    </Icon>
  ),
};
