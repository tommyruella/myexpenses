"use client";
import React, { useState, useEffect, useMemo } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "../home/homepage.css";
import "./expensespage.css";

interface Spesa {
  id: number;
  descrizione: string;
  importo: number;
  data_spesa: string;
  categoria: string;
  tipo: "USCITA" | "ENTRATA";
}

// Nuova interfaccia filtri faccettati (supporto multi-selezione + IN/OUT)
interface ExpensesFilters {
  query?: string;
  tipo?: ("USCITA" | "ENTRATA" | "IN" | "OUT") | Array<"USCITA" | "ENTRATA" | "IN" | "OUT">;
  categoria?: string | string[];
  minImporto?: number;
  maxImporto?: number;
  from?: string; // data in formato parsabile da Date (es. YYYY-MM-DD)
  to?: string;   // data in formato parsabile da Date
}

// Normalizza IN/OUT -> ENTRATA/USCITA
const normalizeTipo = (v: string | null | undefined): "USCITA" | "ENTRATA" | null => {
  const t = String(v ?? "").trim().toLowerCase();
  if (t === "uscita" || t === "out") return "USCITA";
  if (t === "entrata" || t === "in") return "ENTRATA";
  return null;
};

interface ExpensesListProps {
  spese: Spesa[];
  onExpenseClick?: (spesa: Spesa) => void;
  pageSize?: number;
  searchQuery?: string; // nuova prop per la ricerca
  filters?: ExpensesFilters; // aggiornata
}

export default function ExpensesList({
  spese,
  onExpenseClick,
  pageSize = 7,
  searchQuery = "",
  filters,
}: ExpensesListProps) {
  const [page, setPage] = useState(0);

  // Ordina una sola volta quando cambia l'input spese
  const sorted = useMemo(
    () => [...spese].sort((a, b) => b.data_spesa.localeCompare(a.data_spesa)),
    [spese]
  );

  // Query testuale: se ci sono facet attivi (filters), ignora la searchQuery esterna
  const q = (((filters ? filters.query : searchQuery) || "").trim().toLowerCase());

  // Applica tutti i filtri PRIMA della paginazione
  const filtered = useMemo(() => {
    const fromDate = filters?.from ? new Date(filters.from) : null;
    const toDate = filters?.to ? new Date(filters.to) : null;

    // Normalizza tipo/categoria ad ogni render (array vuoti = nessun filtro)
    const rawTipo = filters?.tipo;
    const tipoArr = (Array.isArray(rawTipo) ? rawTipo : rawTipo ? [rawTipo] : [])
      .map(normalizeTipo)
      .filter(Boolean) as Array<"USCITA" | "ENTRATA">;

    const rawCat = filters?.categoria;
    const catArr = (Array.isArray(rawCat) ? rawCat : rawCat ? [rawCat] : [])
      .map((c) => String(c).toLowerCase().trim())
      .filter(Boolean);

    return sorted.filter((s) => {
      // filtro testuale (descrizione/categoria/data/tipo)
      if (q) {
        const haystack = [s.descrizione, s.categoria, s.data_spesa, s.tipo]
          .filter(Boolean)
          .map((v) => String(v).toLowerCase());
        if (!haystack.some((v) => v.includes(q))) return false;
      }

      // filtro tipo (ignora se array vuoto) - usa tipo normalizzato dell'elemento
      const sTipo = normalizeTipo(s.tipo);
      if (tipoArr.length && (!sTipo || !tipoArr.includes(sTipo))) return false;

      // filtro categoria (case-insensitive, ignora se array vuoto)
      if (catArr.length) {
        const sc = String(s.categoria).toLowerCase().trim();
        if (!catArr.includes(sc)) return false;
      }

      // filtri importo
      if (filters?.minImporto != null && s.importo < filters.minImporto) return false;
      if (filters?.maxImporto != null && s.importo > filters.maxImporto) return false;

      // filtri data (inclusivi)
      if (fromDate && new Date(s.data_spesa) < fromDate) return false;
      if (toDate && new Date(s.data_spesa) > toDate) return false;

      return true;
    });
  }, [
    sorted,
    q,
    // Dipendenze stringificate per reagire a mutazioni in-place
    JSON.stringify(filters?.tipo),
    JSON.stringify(filters?.categoria),
    filters?.minImporto,
    filters?.maxImporto,
    filters?.from,
    filters?.to,
  ]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const start = page * pageSize;
  const visible = filtered.slice(start, start + pageSize);

  function prevPage() {
    setPage((p) => Math.max(0, p - 1));
  }
  function nextPage() {
    setPage((p) => Math.min(totalPages - 1, p + 1));
  }

  // Calcola il totale sulle spese FILTRATE
  const totalFiltered = useMemo(
    () => filtered.reduce((acc, s) => acc + (s.tipo === "USCITA" ? -s.importo : s.importo), 0),
    [filtered]
  );

  // Reset pagina quando cambiano i filtri o la query
  useEffect(() => {
    setPage(0);
  }, [
    q,
    // Dipendenze stringificate per mutazioni in-place
    JSON.stringify(filters?.tipo),
    JSON.stringify(filters?.categoria),
    filters?.minImporto,
    filters?.maxImporto,
    filters?.from,
    filters?.to,
  ]);

  // Clamp pagina se il numero di pagine diminuisce
  useEffect(() => {
    if (page > Math.max(0, totalPages - 1)) {
      setPage(Math.max(0, totalPages - 1));
    }
  }, [totalPages, page]);

  return (
    <div>
      <ul className="expenses-list-page">
        {filtered.length === 0 && <li>No expenses found.</li>}
        {visible.map((spesa) => (
          <li
            key={spesa.id}
            className="expense-item-page"
            onClick={() => onExpenseClick && onExpenseClick(spesa)}
            style={{
              minWidth: "unset",
              width: "100%",
              ...(onExpenseClick ? { cursor: "pointer" } : {}),
            }}
          >
            <span className="expense-desc">{spesa.descrizione}</span>
            <span className="expense-cat">{spesa.categoria}</span>
            <span className={spesa.tipo === "USCITA" ? "expense-amount out" : "expense-amount in"}>
              {spesa.tipo === "USCITA" ? "-" : "+"}€{spesa.importo.toFixed(2)}
            </span>
            <span className="expense-date">{spesa.data_spesa}</span>
          </li>
        ))}
      </ul>
      <div
        className="expenses-pagination-footer"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          marginTop: 20,
          width: "100%",
        }}
      >
        <span style={{ fontWeight: 600, fontSize: 16, color: "#222", minWidth: 120, textAlign: "left" }}>
          TOTAL:{" "}
          <span style={{ color: totalFiltered < 0 ? "#fecaca" : "#b1e3bfff" }}>
            {totalFiltered >= 0 ? "+" : ""}€{totalFiltered.toFixed(2)}
          </span>
        </span>
        {totalPages > 1 && (
          <div className="expenses-pagination-arrows">
            <button
              onClick={prevPage}
              disabled={page === 0}
              aria-label="Pagina precedente"
              className="expenses-pagination-arrow"
              style={{
                background: "#e0e0e0",
                color: "#181818",
                border: "none",
                borderRadius: "50%",
                width: 36,
                height: 36,
                fontSize: 22,
                fontWeight: 900,
                cursor: page === 0 ? "not-allowed" : "pointer",
                opacity: page === 0 ? 0.4 : 1,
                transition: "opacity 0.2s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
              }}
            >
              <FiChevronLeft size={18} />
            </button>
            <button
              onClick={nextPage}
              disabled={page === totalPages - 1}
              aria-label="Pagina successiva"
              className="expenses-pagination-arrow"
              style={{
                background: "#e0e0e0",
                color: "#181818",
                border: "none",
                borderRadius: "50%",
                width: 36,
                height: 36,
                fontSize: 22,
                fontWeight: 900,
                cursor: page === totalPages - 1 ? "not-allowed" : "pointer",
                opacity: page === totalPages - 1 ? 0.4 : 1,
                transition: "opacity 0.2s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
              }}
            >
              <FiChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
