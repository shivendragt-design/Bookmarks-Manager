import { Select } from "@base-ui/react/select";
import { Tooltip } from "@base-ui/react/tooltip";
import {
  Check,
  ArrowDownWideNarrow,
  ChevronDown,
  Search,
  LayoutGrid,
  List,
} from "lucide-react";
import {
  createContext,
  useContext,
  useId,
  useRef,
  useLayoutEffect,
  type ComponentProps,
  type ReactNode,
} from "react";
export const ToolContainer = createContext<
  React.RefObject<HTMLElement | null> | undefined
>(undefined);

export function Tool({
  label,
  hint,
  children,
  className = "",
  ...props
}: ComponentProps<"button"> & { label: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <button
            type="button"
            className={"icon " + className}
            aria-label={label}
            aria-describedby={hint ? id : undefined}
            {...props}
          />
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal container={useContext(ToolContainer)}>
        <Tooltip.Positioner
          sideOffset={6}
          positionMethod="fixed"
          className="tooltip-anchor"
        >
          <Tooltip.Popup role="tooltip" id={id} className="hint">
            {hint ?? label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function Picker({
  label,
  options,
  value,
  change,
  name,
  variant,
  returnTo,
}: {
  label: string;
  options: { value: string; label: string; short?: string; section?: string }[];
  value: string;
  change: (value: string) => void;
  name?: string;
  variant: "sort" | "scope" | "collection" | "facet";
  returnTo?: React.RefObject<HTMLInputElement | null>;
}) {
  const container = useContext(ToolContainer);
  const current = options.find((item) => item.value === value);
  return (
    <Select.Root
      name={name}
      value={value}
      items={options}
      onValueChange={(next) => {
        if (next !== null) change(next);
      }}
    >
      <Select.Trigger
        aria-label={label}
        className={
          variant === "collection"
            ? "f-field collection-picker"
            : variant === "scope"
              ? "search-scope"
              : variant === "facet"
                ? "f-chip search-facet"
                : "f-chip sort"
        }
      >
        {variant === "facet" && current?.short ? (
          <>
            <span className="facet-long">{current.label}</span>
            <span className="facet-short">{current.short}</span>
          </>
        ) : (
          <span>{current?.short ?? current?.label}</span>
        )}
        <ChevronDown className="chevron" />
        {variant === "sort" && <ArrowDownWideNarrow className="sort-icon" />}
      </Select.Trigger>
      <Select.Portal container={container}>
        <Select.Positioner
          className="picker-anchor"
          positionMethod="fixed"
          alignItemWithTrigger={false}
          align={variant === "sort" ? "end" : "start"}
          sideOffset={6}
          collisionPadding={8}
        >
          <Select.Popup
            className="folio-popup picker-popup"
            finalFocus={returnTo}
          >
            <Select.List className="picker-list">
              {options.map((option) => (
                <div key={option.value}>
                  {option.section && (
                    <div className="picker-section f-meta" aria-hidden="true">
                      {option.section}
                    </div>
                  )}
                  <Select.Item value={option.value} className="picker-item">
                    <Select.ItemText>{option.label}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Check />
                    </Select.ItemIndicator>
                  </Select.Item>
                </div>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

type FiltersProps = {
  find: () => void;
  options: string[];
  filter: string;
  setFilter: (value: string) => void;
  sort: string;
  setSort: (value: string) => void;
  list: boolean;
  setList: (value: boolean) => void;
};
export function Filters({
  find,
  options,
  filter,
  setFilter,
  sort,
  setSort,
  list,
  setList,
}: FiltersProps) {
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current!;
    // A one-pixel negative sticky inset gives the observer a precise threshold.
    const observer = new IntersectionObserver(
      ([entry]) => {
        const pinned = entry.boundingClientRect.top < 0 && entry.isIntersecting;
        el.toggleAttribute("data-pinned", pinned);
      },
      { threshold: [0, 1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const views = useRef<HTMLDivElement>(null);
  const transfer = useRef(false);
  useLayoutEffect(() => {
    if (transfer.current)
      views.current
        ?.querySelector<HTMLButtonElement>('[aria-pressed="false"]')
        ?.focus({ preventScroll: true });
    transfer.current = false;
  }, [list]);
  const formats = options.join("|");
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = row.current!;
    function edges() {
      el.toggleAttribute("data-left", el.scrollLeft > 1);
      el.toggleAttribute(
        "data-right",
        el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
      );
    }
    const observer = new ResizeObserver(edges);
    observer.observe(el);
    for (const button of el.children) observer.observe(button);
    el.addEventListener("scroll", edges);
    edges();
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", edges);
    };
  }, [formats]);
  return (
    <div className="f-bar" ref={bar}>
      <div ref={row} className="formats" role="group" aria-label="Format">
        {options.map((f) => (
          <button
            className="format-target"
            key={f}
            aria-pressed={filter === f}
            onClick={(e) => {
              setFilter(f);
              e.currentTarget.scrollIntoView({
                inline: "nearest",
                block: "nearest",
              });
            }}
          >
            <span>{f}</span>
          </button>
        ))}
      </div>
      <div className="sort-views">
        <Tool
          className="toolbar-search"
          label="Search bookmarks"
          onClick={find}
        >
          <Search />
        </Tool>
        <Picker
          label="Sort"
          variant="sort"
          options={["Recent", "Oldest", "A–Z"].map((value) => ({
            value,
            label: value,
          }))}
          value={sort}
          change={setSort}
        />
        <div ref={views} className="views" role="group" aria-label="View">
          {[LayoutGrid, List].map((Icon, i) => (
            <Tool
              key={i}
              label={i ? "List view" : "Grid view"}
              aria-pressed={list === !!i}
              onClick={(event) => {
                transfer.current =
                  event.detail === 0 && matchMedia("(max-width:490px)").matches;
                setList(!!i);
              }}
            >
              <Icon />
            </Tool>
          ))}
        </div>
      </div>
    </div>
  );
}
