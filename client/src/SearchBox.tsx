import { useRef } from "react";

export function SearchBox({
  value,
  onChange,
}: {
  value: string;
  onChange: (x: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <form
      className="seek"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        ref.current?.blur(); /* tutup keyboard HP supaya hasilnya kelihatan */
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="M15.5 15.5L21 21" />
      </svg>
      <input
        ref={ref}
        type="search"
        enterKeyHint="search"
        aria-label="Cari game"
        placeholder="Cari game"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={30}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label="Hapus pencarian"
          onClick={() => {
            onChange("");
            ref.current?.focus();
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </form>
  );
}
