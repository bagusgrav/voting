"use client";

import { useState } from "react";
import { apiFetch, getApiUrl } from "@/utils/api";

type VoteRecord = {
  id: number;
  nullifier: string;
  ballot_payload: string;
  signature: string;
};

function isVoteRecord(value: unknown): value is VoteRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "number" &&
    typeof record.nullifier === "string" &&
    typeof record.ballot_payload === "string" &&
    typeof record.signature === "string"
  );
}

export default function AuditPage() {
  const [votes, setVotes] = useState<VoteRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnchoring, setIsAnchoring] = useState(false);
  const [anchorTx, setAnchorTx] = useState<string | null>(null);

  async function fetchResults() {
    setError(null);
    setIsLoading(true);
    try {
      const results: unknown = await apiFetch(`${getApiUrl()}/results`);
      if (!Array.isArray(results) || !results.every(isVoteRecord)) {
        throw new Error("Format hasil audit dari server tidak valid.");
      }
      setVotes(results);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Tidak dapat mengambil hasil audit.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function anchorVotes() {
    setError(null);
    setAnchorTx(null);
    setIsAnchoring(true);
    try {
      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/api/anchor`, { method: "POST" });
      if (!response.ok) {
        throw new Error(`Anchoring failed (HTTP ${response.status})`);
      }
      const data: unknown = await response.json();
      if (typeof data === "object" && data !== null && "tx_signature" in data) {
        setAnchorTx((data as { tx_signature: string }).tx_signature);
      } else {
        throw new Error("Invalid response from anchor endpoint");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Anchoring error");
    } finally {
      setIsAnchoring(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-14 sm:px-10">
      {/* Banner Demo Edukasi */}
      <div
        role="alert"
        className="mb-8 flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-center text-xs font-semibold text-amber-900 shadow-xs sm:text-sm"
      >
        <span>
          ⚠️ DEMO EDUKASI: Jangan masukkan data nyata. Ballot saat ini dikirim
          sebagai plaintext dan belum terenkripsi.
        </span>
        <span className="text-[11px] font-normal text-amber-800 sm:text-xs">
          Catatan: Respon mungkin sedikit lambat saat pertama kali diakses karena
          menggunakan hosting gratis (Free Tier). Versi produksi akan jauh lebih
          cepat.
        </span>
      </div>

      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600">
          02 / Audit Independen
        </p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Periksa bulletin board
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
          Ambil catatan suara dari backend dan periksa total serta nullifier
          yang tercatat.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={fetchResults}
            disabled={isLoading}
            className="rounded-xl bg-orange-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 focus:outline-none focus:ring-4 focus:ring-orange-500/20 disabled:cursor-wait disabled:opacity-60"
          >
            {isLoading ? "Memproses..." : "Jalankan Audit (Fetch Results)"}
          </button>

          <button
            type="button"
            onClick={anchorVotes}
            disabled={isAnchoring}
            className="rounded-xl bg-green-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-500/20 disabled:cursor-wait disabled:opacity-60"
          >
            {isAnchoring ? "Anchoring..." : "Anchor to Solana Devnet"}
          </button>
        </div>

        {anchorTx && (
          <p className="mt-4 text-sm text-slate-600">
            Transaction:{" "}
            <a
              href={`https://explorer.solana.com/tx/${anchorTx}?cluster=devnet`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline"
            >
              {anchorTx}
            </a>
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </p>
        )}

        {votes !== null && (
          <section className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
            <div className="flex flex-col gap-2 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
              <div>
                <p className="text-sm font-semibold text-orange-600">
                  Hasil terbaru
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  {votes.length} suara masuk
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {votes.length === 1 ? "1 catatan" : `${votes.length} catatan`}
              </span>
            </div>

            <div className="px-6 py-5 sm:px-8">
              <h3 className="text-sm font-semibold text-slate-700">Nullifier</h3>
              {votes.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  Belum ada suara yang tercatat.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {votes.map((vote) => (
                    <li
                      key={vote.id}
                      className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <code className="break-all rounded-md border border-slate-200/80 bg-slate-50 px-2.5 py-1 font-mono text-sm text-slate-800">
                        {vote.nullifier}
                      </code>
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        Catatan #{vote.id}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
