"use client";

import {
  type KeyboardEvent,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { searchTutorSubjectsAction } from "@/lib/search/tutor-search-actions";
import type { SubjectOption } from "@/lib/member/subject-shared";
import { cn } from "@/lib/utils";

type SubjectAutocompleteFieldProps = {
  id?: string;
  label: string;
  placeholder?: string;
  value: SubjectOption | null;
  disabled?: boolean;
  errorMessage?: string | null;
  onChange: (value: SubjectOption | null) => void;
};

export function SubjectAutocompleteField({
  id,
  label,
  placeholder = "Start typing a subject",
  value,
  disabled = false,
  errorMessage,
  onChange
}: SubjectAutocompleteFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listboxId = `${inputId}-listbox`;
  const blurTimeoutRef = useRef<number | null>(null);

  const [inputValue, setInputValue] = useState(value?.subject ?? "");
  const [suggestions, setSuggestions] = useState<SubjectOption[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const deferredInputValue = useDeferredValue(inputValue);

  useEffect(() => {
    setInputValue(value?.subject ?? "");
  }, [value]);

  useEffect(() => {
    if (value && deferredInputValue.trim() === value.subject) {
      return;
    }

    const query = deferredInputValue.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      setActiveSuggestionIndex(-1);
      setIsLoading(false);
      return;
    }

    const timerId = window.setTimeout(() => {
      setIsLoading(true);
      void (async () => {
        try {
          const results = await searchTutorSubjectsAction(query);
          setSuggestions(results);
          setIsOpen(true);
          setActiveSuggestionIndex(results.length > 0 ? 0 : -1);
        } finally {
          setIsLoading(false);
        }
      })();
    }, 200);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [deferredInputValue, value]);

  useEffect(
    () => () => {
      if (blurTimeoutRef.current !== null) {
        window.clearTimeout(blurTimeoutRef.current);
      }
    },
    []
  );

  const showSuggestionList = isOpen && suggestions.length > 0;

  const helperText = useMemo(() => {
    if (errorMessage) {
      return errorMessage;
    }

    if (isLoading) {
      return "Searching subjects...";
    }

    if (isOpen && inputValue.trim().length >= 2 && suggestions.length === 0) {
      return "No subjects found.";
    }

    return null;
  }, [errorMessage, inputValue, isLoading, isOpen, suggestions.length]);

  function selectSubject(subject: SubjectOption) {
    onChange(subject);
    setInputValue(subject.subject);
    setSuggestions([]);
    setIsOpen(false);
    setActiveSuggestionIndex(-1);
  }

  function clearSelection(nextValue: string) {
    if (value && nextValue.trim() !== value.subject) {
      onChange(null);
    }

    setInputValue(nextValue);
    setIsOpen(nextValue.trim().length >= 2);
  }

  function onBlur() {
    if (blurTimeoutRef.current !== null) {
      window.clearTimeout(blurTimeoutRef.current);
    }

    blurTimeoutRef.current = window.setTimeout(() => {
      setIsOpen(false);
      setActiveSuggestionIndex(-1);
    }, 120);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestionList) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((current) => (current + 1 >= suggestions.length ? 0 : current + 1));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex((current) => (current - 1 < 0 ? suggestions.length - 1 : current - 1));
      return;
    }

    if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      event.preventDefault();
      const subject = suggestions[activeSuggestionIndex];
      if (subject) {
        selectSubject(subject);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
      setActiveSuggestionIndex(-1);
    }
  }

  return (
    <div className="relative space-y-2">
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        value={inputValue}
        onChange={(event) => clearSelection(event.target.value)}
        onFocus={() => {
          if (suggestions.length > 0) {
            setIsOpen(true);
          }
        }}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        role="combobox"
        aria-expanded={showSuggestionList}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          activeSuggestionIndex >= 0 ? `${listboxId}-option-${activeSuggestionIndex}` : undefined
        }
        autoComplete="off"
        disabled={disabled}
      />

      {showSuggestionList ? (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-md border bg-white p-1 shadow-lg"
        >
          {suggestions.map((subject, index) => {
            const isActive = index === activeSuggestionIndex;

            return (
              <li
                id={`${listboxId}-option-${index}`}
                key={subject.subjectId}
                role="option"
                aria-selected={isActive}
                className={cn(
                  "cursor-pointer rounded px-2 py-1.5 text-sm",
                  isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                )}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectSubject(subject);
                }}
              >
                {subject.subject}
              </li>
            );
          })}
        </ul>
      ) : null}

      {helperText ? (
        <p className={cn("text-xs", errorMessage ? "text-error" : "text-muted-foreground")}>
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
