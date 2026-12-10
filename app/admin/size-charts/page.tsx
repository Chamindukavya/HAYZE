"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import type { SizeChart } from "@/types";
import { optimizeCloudinaryUrl } from "@/lib/utils";

export default function AdminSizeCharts() {
  const [charts, setCharts] = useState<SizeChart[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Upload form
  const [title, setTitle] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  // Inline edit / delete
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const previews = useMemo(
    () => files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [files],
  );

  useEffect(() => {
    return () => previews.forEach((p) => URL.revokeObjectURL(p.url));
  }, [previews]);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const response = await fetch("/api/size-charts", { cache: "no-store" });
        if (!response.ok) throw new Error();
        setCharts((await response.json()) as SizeChart[]);
      } catch {
        setErrorMessage("Unable to load size charts right now.");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFiles(event.target.files ? Array.from(event.target.files) : []);
  };

  const uploadFile = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("/api/upload", { method: "POST", body: formData });
    if (!response.ok) throw new Error("Image upload failed");
    const data = (await response.json()) as { secure_url?: string; url?: string };
    const url = data.secure_url || data.url;
    if (!url) throw new Error("Cloudinary did not return an image URL");
    return url;
  };

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (files.length === 0) {
      setErrorMessage("Please choose at least one image.");
      return;
    }

    try {
      setIsUploading(true);
      setErrorMessage("");
      const created: SizeChart[] = [];

      for (let i = 0; i < files.length; i++) {
        const imageUrl = await uploadFile(files[i]);
        // With multiple files, number the titles so they stay distinguishable
        const chartTitle =
          title.trim() && files.length > 1 ? `${title.trim()} ${i + 1}` : title.trim();

        const response = await fetch("/api/size-charts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: chartTitle, imageUrl }),
        });
        if (!response.ok) throw new Error("Failed to save size chart");
        created.push((await response.json()) as SizeChart);
      }

      setCharts((prev) => [...prev, ...created]);
      setTitle("");
      setFiles([]);
      setFileInputKey((k) => k + 1);
    } catch {
      setErrorMessage("Could not upload size chart. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const updateChart = async (id: string, body: Partial<Pick<SizeChart, "title" | "order">>) => {
    const response = await fetch(`/api/size-charts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error("Failed to update size chart");
    return (await response.json()) as SizeChart;
  };

  const saveTitle = async (id: string) => {
    try {
      setBusyId(id);
      const updated = await updateChart(id, { title: editingTitle });
      setCharts((prev) => prev.map((c) => (c._id === id ? updated : c)));
      setEditingId(null);
    } catch {
      setErrorMessage("Could not rename size chart.");
    } finally {
      setBusyId(null);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= charts.length) return;

    const reordered = [...charts];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const withOrder = reordered.map((c, i) => ({ ...c, order: i }));
    const previous = charts;
    setCharts(withOrder);

    try {
      // Persist only the charts whose position actually changed
      await Promise.all(
        withOrder
          .filter((c) => previous.find((p) => p._id === c._id)?.order !== c.order)
          .map((c) => updateChart(c._id, { order: c.order })),
      );
    } catch {
      setCharts(previous);
      setErrorMessage("Could not reorder size charts.");
    }
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    try {
      setBusyId(deletingId);
      const response = await fetch(`/api/size-charts/${deletingId}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setCharts((prev) => prev.filter((c) => c._id !== deletingId));
      setDeletingId(null);
    } catch {
      setErrorMessage("Could not delete size chart.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tighter">SIZE CHARTS</h1>
        <p className="text-zinc-500 text-sm">
          Upload the size charts customers see in the &ldquo;Size Guide&rdquo; popup. They are shown top to bottom in this order.
        </p>
      </div>

      {/* Upload form */}
      <form
        onSubmit={handleUpload}
        className="bg-zinc-900 border border-white/5 rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
              Title (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Oversized T-Shirts"
              className="w-full bg-zinc-950 border border-white/5 px-4 py-3 text-sm focus:outline-none focus:border-white/20 rounded-lg"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
              Chart image(s)
            </label>
            <label className="flex items-center gap-3 w-full bg-zinc-950 border border-dashed border-white/10 hover:border-white/20 px-4 py-3 text-sm text-zinc-400 rounded-lg cursor-pointer transition-colors">
              <Upload size={16} />
              {files.length > 0 ? `${files.length} file(s) selected` : "Choose images..."}
              <input
                key={fileInputKey}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {previews.length > 0 && (
          <div className="flex gap-3 flex-wrap">
            {previews.map((p) => (
              <div key={p.url} className="relative w-24 h-24 border border-white/10 rounded-lg overflow-hidden bg-zinc-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.name} className="w-full h-full object-contain" />
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-red-400">{errorMessage}</p>
          <button
            type="submit"
            disabled={isUploading}
            className="bg-white text-black px-6 py-3 text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-zinc-200 transition-colors disabled:opacity-50 shrink-0"
          >
            <Plus size={16} />
            {isUploading ? "Uploading..." : "Upload Chart"}
          </button>
        </div>
      </form>

      {/* List */}
      {isLoading ? (
        <p className="text-sm text-zinc-500 animate-pulse">Loading size charts...</p>
      ) : charts.length === 0 ? (
        <p className="text-sm text-zinc-500">No size charts yet. Upload one above.</p>
      ) : (
        <div className="space-y-4">
          {charts.map((chart, index) => (
            <div
              key={chart._id}
              className="bg-zinc-900 border border-white/5 rounded-xl p-4 flex gap-6 items-center"
            >
              <div className="relative w-40 h-28 shrink-0 bg-zinc-950 rounded-lg overflow-hidden border border-white/5">
                <Image
                  src={optimizeCloudinaryUrl(chart.imageUrl)}
                  alt={chart.title || "Size chart"}
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">#{index + 1}</p>
                {editingId === chart._id ? (
                  <div className="flex items-center gap-2">
                    <input
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveTitle(chart._id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="flex-1 bg-zinc-950 border border-white/10 px-3 py-2 text-sm focus:outline-none focus:border-white/30 rounded-lg"
                    />
                    <button
                      onClick={() => saveTitle(chart._id)}
                      disabled={busyId === chart._id}
                      className="p-2 text-green-400 hover:bg-white/5 rounded-lg"
                      title="Save"
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-2 text-zinc-400 hover:bg-white/5 rounded-lg"
                      title="Cancel"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <p className="font-bold truncate">{chart.title || <span className="text-zinc-500 font-normal italic">Untitled</span>}</p>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent"
                  title="Move up"
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  onClick={() => move(index, 1)}
                  disabled={index === charts.length - 1}
                  className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent"
                  title="Move down"
                >
                  <ArrowDown size={16} />
                </button>
                <button
                  onClick={() => {
                    setEditingId(chart._id);
                    setEditingTitle(chart.title);
                  }}
                  className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg"
                  title="Rename"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => setDeletingId(chart._id)}
                  className="p-2 text-red-400 hover:text-red-300 hover:bg-white/5 rounded-lg"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      {deletingId && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-white/10 w-full max-w-sm rounded-xl p-6 text-center shadow-2xl">
            <Trash2 size={48} className="mx-auto mb-6 text-red-500/80" />
            <h3 className="text-xl font-display font-bold mb-2">Delete Size Chart?</h3>
            <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
              It will no longer appear in the Size Guide. This cannot be undone.
            </p>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => setDeletingId(null)}
                className="px-6 py-3 text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-white transition-colors border border-white/10 hover:bg-white/5 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={busyId === deletingId}
                className="px-6 py-3 text-xs font-bold uppercase tracking-widest border border-red-500/50 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {busyId === deletingId ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
