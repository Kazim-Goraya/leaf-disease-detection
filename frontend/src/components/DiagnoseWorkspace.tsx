"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { HistoryTable } from "@/components/HistoryTable";
import { ResultPanel } from "@/components/ResultPanel";
import { TreatmentCard } from "@/components/TreatmentCard";
import { UploadPanel } from "@/components/UploadPanel";
import { api, ApiError, type Match, type Prediction } from "@/lib/api";
import { useAssistant } from "@/lib/assistant";
import { LOW_CONFIDENCE } from "@/lib/metrics";

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png"];

type Status = "loading" | "ready" | "notfound" | "error";

export function DiagnoseWorkspace() {
  const { id } = useParams<{ id: string }>();
  const [status, setStatus] = useState<Status>("loading");
  const [predictions, setPredictions] = useState<Prediction[]>([]);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [matches, setMatches] = useState<Match[] | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true; // ignore a response that arrives after the conversation changed
    api
      .predictions(id)
      .then((preds) => {
        if (!current) return;
        setPredictions(preds);
        setStatus("ready");
      })
      .catch((e) => {
        if (current) setStatus(e instanceof ApiError && e.status === 404 ? "notfound" : "error");
      });
    return () => {
      current = false;
    };
  }, [id, attempt]);

  // The plant assistant answers with this check's latest result as context
  const { attach } = useAssistant();
  useEffect(() => {
    if (status !== "ready") return;
    attach(id);
    return () => attach(null);
  }, [id, status, attach]);

  // Release the preview image when it is replaced or the page closes
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const select = (next: File) => {
    if (!TYPES.includes(next.type)) {
      setUploadError("Choose a JPG or PNG image.");
      return;
    }
    if (next.size > MAX_BYTES) {
      setUploadError("This photo is over 10 MB. Choose a smaller one.");
      return;
    }
    setUploadError(null);
    setMatches(null);
    setFile(next);
    setPreviewUrl(URL.createObjectURL(next));
  };

  const diagnose = async () => {
    if (!file) return;
    setChecking(true);
    setUploadError(null);
    try {
      const { top3 } = await api.predict(id, file);
      setMatches(top3);
      setPredictions(await api.predictions(id).catch(() => predictions));
    } catch (e) {
      const code = e instanceof ApiError ? e.status : 0;
      setUploadError(
        code === 415
          ? "Choose a JPG or PNG image."
          : code === 413
            ? "This photo is over 10 MB. Choose a smaller one."
            : "The photo couldn't be checked. Try again.",
      );
    } finally {
      setChecking(false);
    }
  };

  if (status === "notfound" || status === "error") {
    return (
      <div className="container-page py-16 md:py-24">
        <div className="panel measure p-6 md:p-8" role="alert">
          <h1 className="section-title">
            {status === "notfound" ? "This conversation wasn't found." : "The page couldn't load."}
          </h1>
          <p className="mt-4 text-stone">
            {status === "notfound"
              ? "The link may be wrong, or the conversation was removed."
              : "The server didn't respond. Check that it is running, then try again."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/diagnose" className="btn-primary">Start a new check</Link>
            {status === "error" && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setStatus("loading");
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const loading = status === "loading";

  return (
    <WorkspaceLayout
      upload={
        <UploadPanel
          file={file}
          previewUrl={previewUrl}
          error={uploadError}
          checking={checking}
          onSelect={select}
          onDiagnose={diagnose}
        />
      }
      result={<ResultPanel matches={matches} threshold={LOW_CONFIDENCE} />}
      treatment={<TreatmentCard matches={matches} threshold={LOW_CONFIDENCE} disabled={loading} />}
      history={<HistoryTable predictions={loading ? null : predictions} />}
    />
  );
}

type Slots = { upload: React.ReactNode; result: React.ReactNode; treatment: React.ReactNode; history: React.ReactNode };

/** Desktop: upload (5/12) beside the result with treatment under it (7/12), history below. Mobile: upload, result, treatment, history. */
function WorkspaceLayout({ upload, result, treatment, history }: Slots) {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">{upload}</div>
        <div className="lg:col-span-7 lg:col-start-6 lg:row-start-1">{result}</div>
        <div className="lg:col-span-7 lg:col-start-6 lg:row-start-2">{treatment}</div>
      </div>
      <div className="mt-6 lg:mt-8">{history}</div>
    </div>
  );
}

const noop = () => {};

/** Shown before the conversation id is known: the real layout, so nothing jumps when it loads. */
export function WorkspaceLoading() {
  return (
    <WorkspaceLayout
      upload={<UploadPanel file={null} previewUrl={null} error={null} checking={false} onSelect={noop} onDiagnose={noop} />}
      result={<ResultPanel matches={null} threshold={LOW_CONFIDENCE} />}
      treatment={<TreatmentCard matches={null} threshold={LOW_CONFIDENCE} disabled />}
      history={<HistoryTable predictions={null} />}
    />
  );
}
