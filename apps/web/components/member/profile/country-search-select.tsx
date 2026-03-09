"use client";

import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export type CountryOption = {
  countryId: number;
  ctryCode: string;
  country: string;
};

type CountrySearchSelectProps = {
  id?: string;
  countries: readonly CountryOption[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
};

const COUNTRY_LIST_HEIGHT_CLASS = "max-h-[calc(9*2.25rem+0.5rem)]";

export function CountrySearchSelect({
  id,
  countries,
  value,
  onValueChange,
  placeholder = "Not Selected"
}: CountrySearchSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const selectedCountry = useMemo(
    () => countries.find((country) => String(country.countryId) === value) ?? null,
    [countries, value]
  );

  const searchableCountries = useMemo(
    () =>
      countries.map((country) => ({
        ...country,
        searchValue: `${country.country} ${country.ctryCode}`.toLowerCase()
      })),
    [countries]
  );

  const filteredCountries = useMemo(() => {
    const normalizedQuery = deferredSearchQuery.trim().toLowerCase();
    if (normalizedQuery.length === 0) {
      return searchableCountries;
    }

    return searchableCountries.filter((country) => country.searchValue.includes(normalizedQuery));
  }, [deferredSearchQuery, searchableCountries]);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      return;
    }

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isOpen]);

  useEffect(() => {
    function handleMouseDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function selectCountry(nextValue: string) {
    onValueChange(nextValue);
    setIsOpen(false);
    setSearchQuery("");
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <span className={cn("truncate", !selectedCountry && "text-muted-foreground")}>
          {selectedCountry?.country ?? placeholder}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 opacity-50 transition-transform", isOpen && "rotate-180")}
        />
      </button>

      {isOpen ? (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-input bg-popover text-popover-foreground shadow-md">
          <div className="border-b border-border p-2">
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search countries"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div role="listbox" className={cn("overflow-y-auto p-1", COUNTRY_LIST_HEIGHT_CLASS)}>
            <button
              type="button"
              onClick={() => selectCountry("0")}
              className="relative flex h-9 w-full items-center rounded-sm px-2 pr-8 text-left text-sm outline-none hover:bg-muted focus:bg-accent focus:text-accent-foreground"
            >
              <span className="truncate">{placeholder}</span>
              {value === "0" ? (
                <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                  <Check className="h-4 w-4" />
                </span>
              ) : null}
            </button>

            {filteredCountries.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">No countries found.</p>
            ) : (
              filteredCountries.map((country) => {
                const countryValue = String(country.countryId);

                return (
                  <button
                    key={country.countryId}
                    type="button"
                    onClick={() => selectCountry(countryValue)}
                    className="relative flex h-9 w-full items-center rounded-sm px-2 pr-8 text-left text-sm outline-none hover:bg-muted focus:bg-accent focus:text-accent-foreground"
                  >
                    <span className="truncate">{country.country}</span>
                    <span className="ml-auto mr-6 pl-2 text-xs text-muted-foreground">
                      {country.ctryCode}
                    </span>
                    {value === countryValue ? (
                      <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                        <Check className="h-4 w-4" />
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
