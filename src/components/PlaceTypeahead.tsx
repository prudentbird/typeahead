"use client";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { searchPlaces, type Place } from "@/lib/places";
import { useEffect, useRef, useState, useId } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { AlertCircle, MapPin, Search, SearchX, X } from "lucide-react";

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

type Status = "idle" | "loading" | "success" | "empty" | "error";

function HighlightedName({ name, query }: { name: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{name}</>;

  const index = name.toLowerCase().indexOf(trimmed.toLowerCase());
  if (index === -1) return <>{name}</>;

  return (
    <>
      {name.slice(0, index)}
      <span className="font-semibold">{name.slice(index, index + trimmed.length)}</span>
      {name.slice(index + trimmed.length)}
    </>
  );
}

export function PlaceTypeahead() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selected, setSelected] = useState<Place | null>(null);

  const debouncedQuery = useDebouncedValue(query, DEBOUNCE_MS);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) return;

    abortRef.current?.abort();

    const currentRequestId = ++requestIdRef.current;
    const controller = new AbortController();
    abortRef.current = controller;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus("loading");

    searchPlaces(trimmed, controller.signal)
      .then((data) => {
        if (currentRequestId !== requestIdRef.current) return;
        setResults(data);
        setStatus(data.length === 0 ? "empty" : "success");
        setActiveIndex(data.length > 0 ? 0 : -1);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (currentRequestId !== requestIdRef.current) return;
        setResults([]);
        setStatus("error");
        setActiveIndex(-1);
      });

    return () => controller.abort();
  }, [debouncedQuery]);

  function handleSelect(place: Place) {
    setSelected(place);
    setQuery(place.name);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleClear() {
    abortRef.current?.abort();
    requestIdRef.current++;
    setQuery("");
    setSelected(null);
    setResults([]);
    setStatus("idle");
    setActiveIndex(-1);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen || results.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % results.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + results.length) % results.length);
        break;
      case "Enter":
        e.preventDefault();
        if (activeIndex >= 0) handleSelect(results[activeIndex]);
        break;
      case "Escape":
        setIsOpen(false);
        break;
    }
  }

  const showResults = isOpen && query.trim().length >= MIN_QUERY_LENGTH;

  return (
    <div className="w-full max-w-sm">
      <label htmlFor="place-search" className="mb-1.5 block text-sm font-medium text-foreground">
        Search for a city or location
      </label>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          id="place-search"
          role="combobox"
          aria-expanded={showResults}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
          }
          aria-autocomplete="list"
          autoComplete="off"
          className={`h-10 pr-8 pl-8 ${status === "error" ? "animate-shake" : ""}`}
          placeholder="e.g. Lagos"
          value={query}
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            setIsOpen(true);
            setSelected(null);

            if (value.trim().length < MIN_QUERY_LENGTH) {
              abortRef.current?.abort();
              requestIdRef.current++;
              setStatus("idle");
              setResults([]);
              setActiveIndex(-1);
            } else {
              setStatus("loading");
            }
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
        />
        {query.length > 0 && (
          <button
            type="button"
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground"
            // onMouseDown (not onClick) so this fires before the native blur the mousedown triggers.
            onMouseDown={handleClear}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showResults && (
        <ul
          id={listboxId}
          role="listbox"
          className="animate-in fade-in-0 slide-in-from-top-1 mt-2 w-full rounded-lg border border-border bg-popover text-popover-foreground shadow-sm duration-150"
        >
          {status === "loading" && (
            <>
              <li className="sr-only" aria-live="polite">
                Loading results…
              </li>
              {Array.from({ length: 3 }).map((_, i) => (
                <li key={i} className="flex items-center gap-2 px-3 py-2.5" aria-hidden="true">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="ml-auto h-3 w-16" />
                </li>
              ))}
            </>
          )}

          {status === "error" && (
            <li
              className="flex items-center gap-2 px-3 py-2.5 text-sm text-destructive"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              Something went wrong. Please try again.
            </li>
          )}

          {status === "empty" && (
            <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-destructive">
              <SearchX className="h-4 w-4 shrink-0" />
              No places found for &ldquo;{query}&rdquo;.
            </li>
          )}

          {status === "success" &&
            results.map((place, index) => (
              <li
                key={place.id}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className={`flex cursor-pointer items-center gap-2 px-3 py-2.5 text-sm ${
                  index === activeIndex ? "bg-accent text-accent-foreground" : ""
                }`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={() => handleSelect(place)}
              >
                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>
                  <HighlightedName name={place.name} query={query} />
                </span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {[place.admin1, place.country].filter(Boolean).join(", ")}
                </span>
              </li>
            ))}
        </ul>
      )}

      {selected && (
        <p className="mt-2 text-sm text-muted-foreground">
          Selected: <strong className="text-foreground">{selected.name}</strong>
          {selected.admin1 ? `, ${selected.admin1}` : ""}, {selected.country} (
          {selected.latitude.toFixed(2)}, {selected.longitude.toFixed(2)})
        </p>
      )}
    </div>
  );
}
