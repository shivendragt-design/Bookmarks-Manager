import { Tooltip } from "@base-ui/react/tooltip";
import {
  ArrowDownWideNarrow,
  ChevronDown,
  LayoutGrid,
  List,
} from "lucide-react";
import {
  createContext,
  useContext,
  useId,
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

type FiltersProps = {
  options: string[];
  filter: string;
  setFilter: (value: string) => void;
  sort: string;
  setSort: (value: string) => void;
  list: boolean;
  setList: (value: boolean) => void;
};
export function Filters({
  options,
  filter,
  setFilter,
  sort,
  setSort,
  list,
  setList,
}: FiltersProps) {
  return (
    <div className="f-bar">
      <div className="formats" role="group" aria-label="Format">
        {options.map((f) => (
          <button
            className="f-chip"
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
            {f}
          </button>
        ))}
      </div>
      <div className="sort-views">
        <label className="sort-wrap">
          <select
            className="f-chip sort"
            aria-label="Sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            {["Recent", "Oldest", "A–Z"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <ChevronDown className="chevron" />
          <ArrowDownWideNarrow className="sort-icon" />
        </label>
        <div className="views" role="group" aria-label="View">
          {[LayoutGrid, List].map((Icon, i) => (
            <Tool
              key={i}
              label={i ? "List view" : "Grid view"}
              aria-pressed={list === !!i}
              onClick={() => setList(!!i)}
            >
              <Icon />
            </Tool>
          ))}
        </div>
      </div>
    </div>
  );
}
