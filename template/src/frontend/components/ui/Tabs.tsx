"use client";

import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from "react";

export function Tabs({
  label,
  tabs,
  defaultTab,
  tab,
  onChange,
  action,
}: {
  label: string;
  tabs: { id: string; label: string; panel: ReactNode }[];
  defaultTab?: string;
  tab?: string;
  onChange?: (id: string) => void;
  action?: ReactNode;
}) {
  const baseId = useId();
  const [active, setActive] = useState(tab ?? defaultTab ?? tabs[0]?.id ?? "");

  useEffect(() => {
    if (tab && tabs.some((item) => item.id === tab)) setActive(tab);
  }, [tab, tabs]);

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((item) => item.id === active)) {
      setActive(tabs[0].id);
    }
  }, [active, tabs]);

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((item) => item.id === active);
    if (index < 0) return;
    const rtl = document.documentElement.dir === "rtl";
    const nextKey = rtl ? "ArrowLeft" : "ArrowRight";
    const prevKey = rtl ? "ArrowRight" : "ArrowLeft";
    let next = index;
    if (event.key === nextKey) next = (index + 1) % tabs.length;
    else if (event.key === prevKey) next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const id = tabs[next]?.id;
    if (!id) return;
    setActive(id);
    onChange?.(id);
    document.getElementById(baseId + "-" + id)?.focus();
  };

  return (
    <div className="tabs">
      <div className="tab-row">
        <div
          className="tab-list"
          role="tablist"
          aria-label={label}
          onKeyDown={move}
        >
          {tabs.map((item) => {
            const selected = item.id === active;
            return (
              <button
                key={item.id}
                id={baseId + "-" + item.id}
                type="button"
                role="tab"
                className={selected ? "tab is-active" : "tab"}
                aria-selected={selected}
                aria-controls={baseId + "-" + item.id + "-panel"}
                tabIndex={selected ? 0 : -1}
                data-testid={"tab-" + item.id}
                onClick={() => {
                  setActive(item.id);
                  onChange?.(item.id);
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {action}
      </div>
      {tabs.map((item) => (
        <div
          key={item.id}
          id={baseId + "-" + item.id + "-panel"}
          role="tabpanel"
          aria-labelledby={baseId + "-" + item.id}
          hidden={item.id !== active}
        >
          {item.panel}
        </div>
      ))}
    </div>
  );
}
