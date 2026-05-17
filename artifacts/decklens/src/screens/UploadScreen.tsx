import { useState, useRef } from "react";
import type { DragEvent, ChangeEvent } from "react";
import { Upload, FileText, X } from "lucide-react";

export default function UploadScreen() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type === "application/pdf") {
      setSelectedFile(file);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
    e.target.value = "";
  }

  return (
    <div className="flex flex-col h-full bg-slate-900 p-5">
      {/* Header */}
      <div className="pt-4 pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight">DeckLens</h1>
        <p className="text-sm text-slate-400 mt-1">
          Upload a pitch deck for on-device evaluation
        </p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex-1 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-200 min-h-[240px] ${
          isDragOver
            ? "border-indigo-400 bg-indigo-500/10 scale-[1.01]"
            : selectedFile
            ? "border-indigo-500/60 bg-indigo-500/5"
            : "border-slate-600 bg-slate-800/40 hover:border-slate-500"
        }`}
      >
        {selectedFile ? (
          <div className="flex flex-col items-center gap-2 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 flex items-center justify-center mb-1">
              <FileText size={28} className="text-indigo-400" />
            </div>
            <p className="text-white font-semibold text-sm leading-snug break-all">
              {selectedFile.name}
            </p>
            <p className="text-slate-400 text-xs">
              {(selectedFile.size / 1024).toFixed(0)} KB · PDF
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-700/60 flex items-center justify-center mb-1">
              <Upload size={28} className="text-slate-400" />
            </div>
            <p className="text-slate-300 font-semibold text-sm">
              Drop your pitch deck here
            </p>
            <p className="text-slate-500 text-xs">PDF files only</p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-5 space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          onClick={() => inputRef.current?.click()}
          className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-semibold text-sm transition-colors"
        >
          {selectedFile ? "Choose a different PDF" : "Choose PDF"}
        </button>

        {selectedFile && (
          <button
            onClick={() => setSelectedFile(null)}
            className="w-full py-3.5 rounded-2xl border border-slate-600 hover:border-slate-500 text-slate-300 hover:text-white text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <X size={15} />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
