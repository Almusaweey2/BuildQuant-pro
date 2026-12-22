import React, { useRef, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Download,
  FolderKanban,
  MapPin,
  Plus,
  Search,
  Trash2,
  Upload,
  User,
  Warehouse,
  X,
} from 'lucide-react';
import type { SavedProjectEntry } from '../types/estimation';
import type { ProjectTemplatePreset } from '../utils/defaults';
import { formatCurrency } from '../utils/units';

interface ProjectManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: SavedProjectEntry[];
  activeProjectId: string;
  onSwitchProject: (id: string) => void;
  onSaveAsNew: (customName?: string) => void;
  onDuplicateProject: (id: string) => void;
  onCreateFromPreset: (preset: ProjectTemplatePreset) => void;
  onDeleteProject: (id: string) => void;
  onExportSingleJson: (id?: string) => void;
  onExportLibraryJson: () => void;
  onImportJson: (rawText: string) => { ok: boolean; message: string; importedCount: number };
}

export const ProjectManagerModal: React.FC<ProjectManagerModalProps> = ({
  isOpen,
  onClose,
  projects,
  activeProjectId,
  onSwitchProject,
  onSaveAsNew,
  onDuplicateProject,
  onCreateFromPreset,
  onDeleteProject,
  onExportSingleJson,
  onExportLibraryJson,
  onImportJson,
}) => {
  const [newName, setNewName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const filtered = projects.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.clientName.toLowerCase().includes(q)
    );
  });

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAsNew(newName.trim() || undefined);
    setNewName('');
    setStatusMessage({ ok: true, text: 'Saved as a new project copy in your offline library.' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportJson(content);
      setStatusMessage({ ok: result.ok, text: result.message });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-manager-title"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center">
              <FolderKanban className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 id="project-manager-title" className="font-display text-base sm:text-lg font-bold">
                Offline Project Library &amp; Backups
              </h2>
              <p className="text-xs text-slate-400">
                {projects.length} saved project{projects.length === 1 ? '' : 's'} stored locally on this device
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Project Library"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50 dark:bg-slate-950">
          {statusMessage && (
            <div
              className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
                statusMessage.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
              }`}
            >
              <span>{statusMessage.text}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Save Current As New + Quick Templates */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={handleSaveSnapshot}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
            >
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Save Current Estimate as New Project
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., 4-Bedroom Duplex - Bauchi"
                  className="flex-1 min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-600"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Save As New
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Your active project auto-saves continuously. Use &ldquo;Save As New&rdquo; to fork a version or start a fresh client bid.
              </p>
            </form>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Start From Engineering Template
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onCreateFromPreset('duplex_4bed');
                    onClose();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/60 dark:hover:bg-amber-950/40 text-left transition-colors cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">4-Bed Duplex</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">2-Story RC Frame</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCreateFromPreset('warehouse_hall');
                    onClose();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/60 dark:hover:bg-amber-950/40 text-left transition-colors cursor-pointer"
                >
                  <Warehouse className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">Warehouse Hall</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">15×30m Steel Truss</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCreateFromPreset('bungalow_3bed');
                    onClose();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/60 dark:hover:bg-amber-950/40 text-left transition-colors cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">3-Bed Bungalow</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Standard Residential</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCreateFromPreset('blank');
                    onClose();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/60 dark:hover:bg-amber-950/40 text-left transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">New Custom</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Keep Current Rates</div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Saved Projects List */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/60 dark:bg-slate-800/60">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Saved Projects ({filtered.length})
              </div>
              {projects.length > 2 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter projects..."
                    className="w-full sm:w-56 pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-600"
                  />
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((proj) => {
                const isActive = proj.id === activeProjectId;
                const isConfirmingDelete = confirmDeleteId === proj.id;
                return (
                  <div
                    key={proj.id}
                    className={`p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      isActive
                        ? 'bg-amber-50/50 dark:bg-amber-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {proj.name}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-700/60">
                            <Check className="w-3 h-3" /> Active
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          {formatCurrency(proj.grandTotalSnapshot, proj.currencySymbol)}
                        </span>
                        {proj.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                            {proj.location}
                          </span>
                        )}
                        {proj.clientName && (
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                            {proj.clientName}
                          </span>
                        )}
                        <span>Updated {formatDate(proj.updatedAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchProject(proj.id);
                            onClose();
                          }}
                          className="min-h-[36px] px-3 rounded-lg bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          Open
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onDuplicateProject(proj.id);
                          setStatusMessage({
                            ok: true,
                            text: `Duplicated "${proj.name}" as a new editable project.`,
                          });
                        }}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                        title="Duplicate as Template"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">Duplicate</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportSingleJson(proj.id)}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                        title="Export Project JSON"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">JSON</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg px-2 py-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProject(proj.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:underline cursor-pointer px-1"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer px-1"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(proj.id)}
                          className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:border-rose-200 dark:hover:border-rose-800 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          title="Delete Project"
                          aria-label={`Delete ${proj.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filtered.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No saved projects match &ldquo;{searchQuery}&rdquo;.
                </div>
              )}
            </div>
          </div>

          {/* JSON Backup & Restore */}
          <div className="bg-slate-900 dark:bg-slate-900 text-white rounded-xl p-4 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-amber-400">
                Device-to-Device Backup &amp; Restore
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Export all projects &amp; your market Price Book to a `.json` file, or restore a saved backup anytime offline.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                onClick={onExportLibraryJson}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                Export All Backup (.json)
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-xs font-semibold text-white cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Import JSON Backup
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
