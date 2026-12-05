"use client";

import { useState } from "react";
import { apiFetch, getApiUrl } from "@/utils/api";

type Feedback = {
  type: "success" | "warning" | "error";
  message: string;
};

export default function Home() {
  const [candidate, setCandidate] = useState("A");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function submitVote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setIsLoading(true);

    try {
      const result: { error?: string; status?: string } = await apiFetch(
        `${getApiUrl()}/submit_vote`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nullifier: `user_${Math.floor(Math.random() * 1_000_000_000)}`,
            ballot_payload: candidate,
            signature: "dummy_sig",
          }),
        },
      );

      if (result.status === "already_voted") {
        setFeedback({ type: "warning", message: "Anda sudah memilih!" });
        return;
      }

      setFeedback({ type: "success", message: "Suara berhasil dikirim." });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Tidak dapat menghubungi server voting.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const backendUrl = getApiUrl();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-10 sm:px-10">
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

      <div className="grid w-full gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <section>
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-orange-600">
            Eksperimen Pemungutan Suara
          </p>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Voting Auditability Tool v0.1
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            Sistem pemungutan suara eksperimental dengan auditabilitas
            independen berbasis standar ekosistem Thortech.
          </p>
          <div className="mt-10">
            <div className="group relative inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-100/70">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
              </span>
              <span>Terhubung ke Backend:</span>
              <span className="font-mono font-normal text-emerald-800">{backendUrl}</span>
              <div
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-72 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-center text-[11px] font-normal leading-relaxed text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100"
              >
                Hosting gratis (Free Tier) memiliki fitur auto-sleep, sehingga
                permintaan pertama mungkin mengalami jeda (cold start) sebelum
                backend aktif kembali.
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:shadow-md sm:p-9">
          <div className="mb-8">
            <p className="text-sm font-semibold text-orange-600">01 / Surat suara</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Pilih kandidat
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Simulasi ini mengirim satu suara ke bulletin board lokal.
            </p>
          </div>

          <form onSubmit={submitVote}>
            <label
              htmlFor="candidate"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Kandidat
            </label>
            <select
              id="candidate"
              value={candidate}
              onChange={(event) => setCandidate(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10"
            >
              <option value="A">Kandidat A</option>
              <option value="B">Kandidat B</option>
              <option value="C">Kandidat C</option>
            </select>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-5 w-full rounded-xl bg-orange-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 focus:outline-none focus:ring-4 focus:ring-orange-500/20 disabled:cursor-wait disabled:opacity-60"
            >
              {isLoading ? "Menghubungkan..." : "Kirim Suara (Submit Vote)"}
            </button>
          </form>

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className={`mt-5 rounded-xl border px-4 py-3 text-sm font-medium ${
                feedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : feedback.type === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              {feedback.message}
            </p>
          )}

          <p className="mt-6 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-400">
            Mode simulasi: tanda tangan dan surat suara bukan data kriptografis
            sungguhan.
          </p>
        </section>
      </div>
    </main>
  );
}
