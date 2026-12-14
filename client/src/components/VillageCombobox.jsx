import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import { getRegistrationInputClass } from '../utils/farmerRegistrationValidation.js';

export default function VillageCombobox({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  options = [],
  lgaLabel = '',
  placeholder = 'Search or select village / community',
  disabledPlaceholder = 'Select an LGA / Block first',
  isInvalid = false,
  errorId,
  required = false,
  marginClass = 'mt-1.5',
}) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);

  const normalizedQuery = String(value ?? '').trim().toLowerCase();

  const exactMatchSelected = useMemo(
    () =>
      Boolean(normalizedQuery) &&
      options.some((opt) => opt.toLowerCase() === normalizedQuery),
    [options, normalizedQuery],
  );

  const filteredOptions = useMemo(() => {
    if (!normalizedQuery || exactMatchSelected) {
      return options;
    }
    return options.filter((opt) => opt.toLowerCase().includes(normalizedQuery));
  }, [options, normalizedQuery, exactMatchSelected]);

  useEffect(() => {
    if (disabled) {
      setOpen(false);
    }
  }, [disabled]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [normalizedQuery, options]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const handleSelectOption = (option) => {
    onChange(option);
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (disabled) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(0);
      } else if (filteredOptions.length > 0) {
        setHighlightedIndex((idx) => (idx + 1) % filteredOptions.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(Math.max(0, filteredOptions.length - 1));
      } else if (filteredOptions.length > 0) {
        setHighlightedIndex((idx) => (idx - 1 + filteredOptions.length) % filteredOptions.length);
      }
    } else if (event.key === 'Enter' && open && filteredOptions.length > 0) {
      event.preventDefault();
      const chosen = filteredOptions[highlightedIndex] || filteredOptions[0];
      if (chosen) {
        handleSelectOption(chosen);
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const listboxId = `${id}-listbox`;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          required={required}
          disabled={disabled}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open && !disabled) {
              setOpen(true);
            }
          }}
          onFocus={() => {
            if (!disabled) {
              setOpen(true);
            }
          }}
          onClick={() => {
            if (!disabled) {
              setOpen(true);
            }
          }}
          onBlur={() => {
            setOpen(false);
            onBlur?.();
          }}
          onKeyDown={handleKeyDown}
          aria-expanded={open && !disabled}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? errorId : undefined}
          placeholder={disabled ? disabledPlaceholder : placeholder}
          className={`${getRegistrationInputClass(isInvalid, marginClass)} pr-10`}
        />

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Toggle communities list"
          onMouseDown={(e) => {
            e.preventDefault();
            if (!disabled) {
              setOpen((prev) => !prev);
            }
          }}
          className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 transition disabled:cursor-not-allowed disabled:opacity-40 ${
            isInvalid
              ? 'text-red-600 hover:bg-red-100'
              : 'text-slate-400 hover:bg-stone-100 hover:text-slate-700'
          }`}
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${open && !disabled ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={lgaLabel ? `Communities in ${lgaLabel}` : 'Available communities'}
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span className="inline-flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
              {lgaLabel ? `Communities in ${lgaLabel}` : 'Verified Communities'}
            </span>
            <span className="shrink-0 font-mono text-[11px] text-slate-400">
              {filteredOptions.length}
            </span>
          </div>

          {filteredOptions.length === 0 ? (
            <p className="px-3 py-2.5 text-xs font-medium text-red-600">
              No matching community found in {lgaLabel || 'this LGA'}. Clear or choose a valid
              community from the list.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {filteredOptions.map((option, idx) => {
                const isSelected =
                  Boolean(normalizedQuery) && option.toLowerCase() === normalizedQuery;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <li key={option} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectOption(option);
                      }}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                        isSelected
                          ? 'bg-emerald-800 font-semibold text-white'
                          : isHighlighted
                            ? 'bg-emerald-50 font-medium text-emerald-900'
                            : 'text-slate-800 hover:bg-emerald-50 hover:text-emerald-900'
                      }`}
                    >
                      <span className="truncate">{option}</span>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-white" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
