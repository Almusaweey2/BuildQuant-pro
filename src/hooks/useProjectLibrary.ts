import { useCallback, useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { AppState, SavedProjectEntry } from '../types/estimation';
import {
  createProjectFromTemplate,
  uid,
  type ProjectTemplatePreset,
} from '../utils/defaults';
import { mergeWithDefaults, stripSheetImagesForLocalStorage } from './usePersistentState';
import {
  deleteSheetImages,
  loadSheetImagesBulk,
  saveSheetImagesBulk,
} from '../utils/sheetImageStore';

const LIBRARY_STORAGE_KEY = 'buildquant_pro_library_v1';

interface StoredLibrary {
  activeProjectId: string;
  projects: SavedProjectEntry[];
}

function makeEntryFromState(
  state: AppState,
  grandTotalSnapshot: number,
  id?: string
): SavedProjectEntry {
  return {
    id: id || uid('proj'),
    name: state.setup.projectName?.trim() || 'Untitled Project',
    location: state.setup.projectLocation?.trim() || '',
    clientName: state.setup.clientName?.trim() || '',
    updatedAt: new Date().toISOString(),
    grandTotalSnapshot,
    currencySymbol: state.setup.currencySymbol || '₦',
    state,
  };
}

function loadInitialLibrary(initialState: AppState, initialTotal: number): StoredLibrary {
  try {
    const raw = localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredLibrary>;
      if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
        const normalizedProjects = parsed.projects.map((p) => ({
          ...p,
          id: p.id || uid('proj'),
          name: p.name || p.state?.setup?.projectName || 'Untitled Project',
          location: p.location ?? p.state?.setup?.projectLocation ?? '',
          clientName: p.clientName ?? p.state?.setup?.clientName ?? '',
          updatedAt: p.updatedAt || new Date().toISOString(),
          grandTotalSnapshot: Number(p.grandTotalSnapshot) || 0,
          currencySymbol: p.currencySymbol || p.state?.setup?.currencySymbol || '₦',
          state: mergeWithDefaults(p.state || {}),
        }));
        const activeId =
          parsed.activeProjectId &&
          normalizedProjects.some((p) => p.id === parsed.activeProjectId)
            ? parsed.activeProjectId
            : normalizedProjects[0].id;
        return { activeProjectId: activeId, projects: normalizedProjects };
      }
    }
  } catch {
    // Fall back to seeding library with current active project
  }

  const seed = makeEntryFromState(initialState, initialTotal, 'proj-active-default');
  return {
    activeProjectId: seed.id,
    projects: [seed],
  };
}

function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'buildquant-project'
  );
}

export function useProjectLibrary(
  state: AppState,
  grandTotal: number,
  setState: Dispatch<SetStateAction<AppState>>
) {
  const [library, setLibrary] = useState<StoredLibrary>(() =>
    loadInitialLibrary(state, grandTotal)
  );

  // Sync current active project changes into the library
  useEffect(() => {
    setLibrary((prev) => {
      const idx = prev.projects.findIndex((p) => p.id === prev.activeProjectId);
      const updatedEntry: SavedProjectEntry = {
        id: prev.activeProjectId,
        name: state.setup.projectName?.trim() || 'Untitled Project',
        location: state.setup.projectLocation?.trim() || '',
        clientName: state.setup.clientName?.trim() || '',
        updatedAt: new Date().toISOString(),
        grandTotalSnapshot: grandTotal,
        currencySymbol: state.setup.currencySymbol || '₦',
        state,
      };
      if (idx === -1) {
        return {
          activeProjectId: updatedEntry.id,
          projects: [updatedEntry, ...prev.projects],
        };
      }
      const nextProjects = [...prev.projects];
      nextProjects[idx] = updatedEntry;
      return {
        ...prev,
        projects: nextProjects,
      };
    });
  }, [state, grandTotal]);

  // Persist lightweight library metadata to localStorage (full-res sheet images stay in IndexedDB)
  useEffect(() => {
    try {
      const thumbLibrary: StoredLibrary = {
        ...library,
        projects: library.projects.map((p) => ({
          ...p,
          state: stripSheetImagesForLocalStorage(p.state, false),
        })),
      };
      localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(thumbLibrary));
    } catch {
      try {
        const slimLibrary: StoredLibrary = {
          ...library,
          projects: library.projects.map((p) => ({
            ...p,
            state: stripSheetImagesForLocalStorage(p.state, true),
          })),
        };
        localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(slimLibrary));
      } catch {
        // Ignore storage quota errors gracefully
      }
    }
  }, [library]);

  const cloneStateWithIsolatedSheetIds = useCallback((sourceState: AppState): AppState => {
    const cloned = mergeWithDefaults(
      JSON.parse(JSON.stringify(sourceState)) as Partial<AppState>
    );
    const idPairs: Array<{ oldId: string; newId: string }> = [];
    const immediateMedia: Array<{ id: string; imageDataUrl: string; thumbnailDataUrl?: string }> = [];

    cloned.planReader = {
      ...cloned.planReader,
      sheets: cloned.planReader.sheets.map((s) => {
        const newId = uid('ds');
        idPairs.push({ oldId: s.id, newId });
        if (s.imageDataUrl) {
          immediateMedia.push({
            id: newId,
            imageDataUrl: s.imageDataUrl,
            thumbnailDataUrl: s.thumbnailDataUrl,
          });
        }
        return { ...s, id: newId };
      }),
    };

    if (immediateMedia.length > 0) {
      void saveSheetImagesBulk(immediateMedia);
    }

    const missingOldIds = idPairs
      .filter((pair) => !immediateMedia.some((m) => m.id === pair.newId))
      .map((pair) => pair.oldId);

    if (missingOldIds.length > 0) {
      void loadSheetImagesBulk(missingOldIds).then((loadedMap) => {
        const copyEntries: Array<{ id: string; imageDataUrl: string; thumbnailDataUrl?: string }> = [];
        for (const pair of idPairs) {
          const media = loadedMap.get(pair.oldId);
          if (media?.imageDataUrl) {
            copyEntries.push({
              id: pair.newId,
              imageDataUrl: media.imageDataUrl,
              thumbnailDataUrl: media.thumbnailDataUrl,
            });
          }
        }
        if (copyEntries.length > 0) {
          void saveSheetImagesBulk(copyEntries);
        }
      });
    }

    return cloned;
  }, []);

  const switchProject = useCallback(
    (projectId: string) => {
      const target = library.projects.find((p) => p.id === projectId);
      if (!target) return;
      const hydrated = mergeWithDefaults(target.state);
      setLibrary((prev) => ({ ...prev, activeProjectId: target.id }));
      setState(hydrated);
    },
    [library.projects, setState]
  );

  const saveCurrentAsNew = useCallback(
    (customName?: string) => {
      const nextName =
        customName?.trim() ||
        `${state.setup.projectName?.trim() || 'Project'} (${library.projects.length + 1})`;
      const clonedState = cloneStateWithIsolatedSheetIds(state);
      clonedState.setup.projectName = nextName;
      const newEntry = makeEntryFromState(clonedState, grandTotal);
      setLibrary((prev) => ({
        activeProjectId: newEntry.id,
        projects: [newEntry, ...prev.projects],
      }));
      setState(clonedState);
    },
    [state, grandTotal, library.projects.length, cloneStateWithIsolatedSheetIds, setState]
  );

  const duplicateProject = useCallback(
    (projectId: string) => {
      const source = library.projects.find((p) => p.id === projectId);
      if (!source) return;
      const clonedState = cloneStateWithIsolatedSheetIds(source.state);
      clonedState.setup.projectName = `${source.name} (Template Copy)`;
      const copyEntry = makeEntryFromState(clonedState, source.grandTotalSnapshot);
      setLibrary((prev) => ({
        activeProjectId: copyEntry.id,
        projects: [copyEntry, ...prev.projects],
      }));
      setState(clonedState);
    },
    [library.projects, cloneStateWithIsolatedSheetIds, setState]
  );

  const createFromPreset = useCallback(
    (preset: ProjectTemplatePreset) => {
      const nextState = createProjectFromTemplate(preset, state.priceBook, state.standards);
      const newEntry = makeEntryFromState(nextState, 0);
      setLibrary((prev) => ({
        activeProjectId: newEntry.id,
        projects: [newEntry, ...prev.projects],
      }));
      setState(nextState);
    },
    [state.priceBook, state.standards, setState]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setLibrary((prev) => {
        const target = prev.projects.find((p) => p.id === projectId);
        const remaining = prev.projects.filter((p) => p.id !== projectId);
        if (target) {
          const retainedSheetIds = new Set(
            remaining.flatMap((p) => (p.state.planReader?.sheets || []).map((s) => s.id))
          );
          const orphanIds = (target.state.planReader?.sheets || [])
            .map((s) => s.id)
            .filter((id) => !retainedSheetIds.has(id));
          if (orphanIds.length > 0) {
            void deleteSheetImages(orphanIds);
          }
        }
        if (remaining.length === 0) {
          const freshState = createProjectFromTemplate('blank', state.priceBook, state.standards);
          const freshEntry = makeEntryFromState(freshState, 0);
          setState(freshState);
          return { activeProjectId: freshEntry.id, projects: [freshEntry] };
        }
        if (prev.activeProjectId === projectId) {
          const nextActive = remaining[0];
          setState(mergeWithDefaults(nextActive.state));
          return { activeProjectId: nextActive.id, projects: remaining };
        }
        return { ...prev, projects: remaining };
      });
    },
    [state.priceBook, state.standards, setState]
  );

  const exportSingleJson = useCallback(
    (projectId?: string) => {
      const target =
        library.projects.find((p) => p.id === (projectId || library.activeProjectId)) ||
        makeEntryFromState(state, grandTotal, library.activeProjectId);
      const payload = {
        type: 'buildquant_project',
        version: 1,
        exportedAt: new Date().toISOString(),
        project: target,
      };
      downloadJsonFile(`${slugify(target.name)}.buildquant.json`, payload);
    },
    [library.projects, library.activeProjectId, state, grandTotal]
  );

  const exportLibraryJson = useCallback(() => {
    const payload = {
      type: 'buildquant_library',
      version: 1,
      exportedAt: new Date().toISOString(),
      activeProjectId: library.activeProjectId,
      projects: library.projects,
    };
    downloadJsonFile(
      `buildquant-pro-backup-${new Date().toISOString().slice(0, 10)}.json`,
      payload
    );
  }, [library]);

  const importBackupJson = useCallback(
    (rawText: string): { ok: boolean; message: string; importedCount: number } => {
      try {
        const parsed = JSON.parse(rawText) as Record<string, unknown>;

        // Case 1: Full library backup
        if (
          parsed &&
          parsed.type === 'buildquant_library' &&
          Array.isArray(parsed.projects) &&
          parsed.projects.length > 0
        ) {
          const importedEntries: SavedProjectEntry[] = (
            parsed.projects as Partial<SavedProjectEntry>[]
          ).map((rawP) => {
            const hydrated = mergeWithDefaults((rawP.state || {}) as Partial<AppState>);
            return makeEntryFromState(
              hydrated,
              Number(rawP.grandTotalSnapshot) || 0,
              uid('proj')
            );
          });
          setLibrary((prev) => ({
            activeProjectId: importedEntries[0].id,
            projects: [...importedEntries, ...prev.projects],
          }));
          setState(importedEntries[0].state);
          return {
            ok: true,
            message: `Imported ${importedEntries.length} project(s) from library backup.`,
            importedCount: importedEntries.length,
          };
        }

        // Case 2: Single exported project wrapper
        if (parsed && parsed.type === 'buildquant_project' && parsed.project) {
          const rawP = parsed.project as Partial<SavedProjectEntry>;
          const hydrated = mergeWithDefaults((rawP.state || {}) as Partial<AppState>);
          const entry = makeEntryFromState(
            hydrated,
            Number(rawP.grandTotalSnapshot) || 0,
            uid('proj')
          );
          setLibrary((prev) => ({
            activeProjectId: entry.id,
            projects: [entry, ...prev.projects],
          }));
          setState(entry.state);
          return {
            ok: true,
            message: `Imported "${entry.name}" and set it active.`,
            importedCount: 1,
          };
        }

        // Case 3: Direct AppState JSON
        if (parsed && (parsed.setup || parsed.foundation || parsed.priceBook)) {
          const hydrated = mergeWithDefaults(parsed as Partial<AppState>);
          const entry = makeEntryFromState(hydrated, 0, uid('proj'));
          setLibrary((prev) => ({
            activeProjectId: entry.id,
            projects: [entry, ...prev.projects],
          }));
          setState(entry.state);
          return {
            ok: true,
            message: `Imported "${entry.name}" and set it active.`,
            importedCount: 1,
          };
        }

        return {
          ok: false,
          message: 'Unrecognized JSON structure. Select a BuildQuant Pro project or backup file.',
          importedCount: 0,
        };
      } catch {
        return {
          ok: false,
          message: 'Invalid JSON file. Could not parse backup.',
          importedCount: 0,
        };
      }
    },
    [setState]
  );

  return {
    projects: library.projects,
    activeProjectId: library.activeProjectId,
    switchProject,
    saveCurrentAsNew,
    duplicateProject,
    createFromPreset,
    deleteProject,
    exportSingleJson,
    exportLibraryJson,
    importBackupJson,
  };
}
