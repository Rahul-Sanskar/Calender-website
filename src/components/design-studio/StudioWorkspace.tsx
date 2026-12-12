import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  CopyPlus,
  Download,
  Eye,
  FileImage,
  FileText,
  Grid,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Undo2,
  Wrench,
} from 'lucide-react';
import { FabricStudioCanvas, type FabricStudioHandle } from './FabricStudioCanvas';
import { StudioLeftPanel, type LeftToolTab } from './StudioLeftPanel';
import { StudioRightPanel } from './StudioRightPanel';
import { StudioPreviewModal } from './StudioPreviewModal';
import { downloadStudioPdf, downloadStudioPng } from './studioExporter';
import {
  listStudioDocuments,
  saveStudioDocument,
  STUDIO_STARTER_TEMPLATES,
} from './studioStorage';
import { ECOSYSTEM_TEMPLATES } from '../../lib/templates/templateRegistry';
import { HANDOFF_PHOTO_STORAGE_KEY } from '../templates/TemplatesCatalog';
import { triggerFileDownload } from '../../lib/export/icsExporter';
import {
  getLogicalCanvasSize,
  type DecorLayer,
  type DecorVariantId,
  type ImportantDateItem,
  type PhotoLayer,
  type StudioDocument,
  type StudioLayer,
  type TextLayer,
} from './studioTypes';

const MAX_HISTORY = 45;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function cloneDoc(doc: StudioDocument): StudioDocument {
  return JSON.parse(JSON.stringify(doc)) as StudioDocument;
}

const StudioWorkspace: React.FC = () => {
  const [doc, setDoc] = useState<StudioDocument>(() =>
    STUDIO_STARTER_TEMPLATES[0].create('studio-primary')
  );
  const [past, setPast] = useState<StudioDocument[]>([]);
  const [future, setFuture] = useState<StudioDocument[]>([]);
  const [savedProjects, setSavedProjects] = useState<StudioDocument[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>('calendar');
  const [leftTab, setLeftTab] = useState<LeftToolTab>('templates');
  const [mobilePanel, setMobilePanel] = useState<'canvas' | 'tools' | 'properties'>('canvas');
  const [zoom, setZoom] = useState<number>(0.64);
  const [showMargins, setShowMargins] = useState<boolean>(true);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState<boolean>(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [autosaveStatus, setAutosaveStatus] = useState<string>('Saved locally');

  const canvasRef = useRef<FabricStudioHandle | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Load URL ?template=<id> handoff (with optional local photo) OR latest IndexedDB project on mount
  useEffect(() => {
    let mounted = true;
    const params = new URLSearchParams(window.location.search);
    const tplId = params.get('template');
    const yearParam = Number(params.get('year')) || 2027;
    const applyPhoto = params.get('applyPhoto') === '1';

    listStudioDocuments().then((docs) => {
      if (!mounted) return;
      setSavedProjects(docs);

      if (tplId) {
        const matched = ECOSYSTEM_TEMPLATES.find((t) => t.id === tplId);
        if (matched) {
          let handoffPhoto: string | null = null;
          if (applyPhoto && matched.photoCompatible) {
            try {
              handoffPhoto = window.sessionStorage.getItem(HANDOFF_PHOTO_STORAGE_KEY);
            } catch {
              handoffPhoto = null;
            }
          }
          const created = matched.createDocument({
            id: `studio-${matched.id}-${Date.now()}`,
            year: yearParam >= 1900 && yearParam <= 2100 ? yearParam : 2027,
            userPhotoSrc: handoffPhoto,
          });
          setDoc(created);
          setSelectedId('calendar');
          notify(
            handoffPhoto
              ? `Loaded "${matched.name}" with your photograph`
              : `Loaded "${matched.name}" in Design Studio`
          );
          return;
        }
      }

      if (docs.length > 0) {
        setDoc(docs[0]);
      }
    });
    return () => {
      mounted = false;
    };
  }, [notify]);

  // Debounced autosave to IndexedDB
  useEffect(() => {
    setAutosaveStatus('Saving...');
    const t = setTimeout(() => {
      saveStudioDocument(doc).then(async () => {
        setAutosaveStatus('Saved locally');
        const docs = await listStudioDocuments();
        setSavedProjects(docs);
      });
    }, 550);
    return () => clearTimeout(t);
  }, [doc]);

  // Auto-fit zoom cleanly to center viewport
  const fitZoomToViewport = useCallback(
    (paperSize = doc.page.paperSize, orientation = doc.page.orientation) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const logical = getLogicalCanvasSize(paperSize, orientation);
      const availW = Math.max(260, vp.clientWidth - 64);
      const availH = Math.max(300, vp.clientHeight - 72);
      const fit = Math.min(availW / logical.width, availH / logical.height, 1.0);
      setZoom(Math.max(0.28, Math.round(fit * 100) / 100));
    },
    [doc.page.paperSize, doc.page.orientation]
  );

  useEffect(() => {
    fitZoomToViewport();
    const handleResize = () => fitZoomToViewport();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [fitZoomToViewport]);

  // Re-fit canvas cleanly whenever mobile/tablet user switches back to the canvas panel
  useEffect(() => {
    if (mobilePanel === 'canvas') {
      const id = window.requestAnimationFrame(() => fitZoomToViewport());
      return () => window.cancelAnimationFrame(id);
    }
  }, [mobilePanel, fitZoomToViewport]);

  // History-aware document mutation
  const commitDoc = useCallback((updater: (prev: StudioDocument) => StudioDocument) => {
    setDoc((prev) => {
      const next = updater(prev);
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneDoc(prev)]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setDoc((current) => {
        setFuture((f) => [cloneDoc(current), ...f.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      return prevPast.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setDoc((current) => {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneDoc(current)]);
        return next;
      });
      return prevFuture.slice(1);
    });
  }, []);

  const handleDeleteLayer = useCallback(
    (id: string) => {
      commitDoc((prev) => ({
        ...prev,
        layers: prev.layers.filter((l) => l.id !== id),
      }));
      setSelectedId((curr) => (curr === id ? null : curr));
    },
    [commitDoc]
  );

  // Keyboard shortcuts: Undo, Redo, Delete selected layer, Arrow-key nudge, Escape close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (downloadMenuOpen) setDownloadMenuOpen(false);
        if (previewDataUrl) setPreviewDataUrl(null);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && selectedId !== 'calendar') {
        // Avoid deleting if user is typing inline inside a Fabric Textbox
        if (document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        handleDeleteLayer(selectedId);
      } else if (
        selectedId &&
        (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        if (document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (selectedId === 'calendar') {
          commitDoc((prev) => ({
            ...prev,
            calendar: { ...prev.calendar, x: prev.calendar.x + dx, y: prev.calendar.y + dy },
          }));
        } else {
          commitDoc((prev) => ({
            ...prev,
            layers: prev.layers.map((l) =>
              l.id === selectedId ? { ...l, x: l.x + dx, y: l.y + dy } : l
            ),
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDeleteLayer, commitDoc, selectedId, downloadMenuOpen, previewDataUrl]);

  // Actions
  const handleDuplicateDesign = async () => {
    const copy: StudioDocument = {
      ...cloneDoc(doc),
      id: `studio-${Date.now()}`,
      name: `${doc.name} (Copy)`,
      updatedAt: Date.now(),
    };
    await saveStudioDocument(copy);
    setDoc(copy);
    setPast([]);
    setFuture([]);
    const docs = await listStudioDocuments();
    setSavedProjects(docs);
    notify('Duplicated design into a new local project');
  };

  const handleResetDesign = () => {
    commitDoc((prev) => {
      const fresh = STUDIO_STARTER_TEMPLATES[0].create(prev.id);
      return { ...fresh, uploadedImages: prev.uploadedImages };
    });
    setSelectedId('calendar');
    notify('Canvas reset to starter layout');
  };

  const handleApplyStarterTemplate = (templateId: string) => {
    const ecoTpl = ECOSYSTEM_TEMPLATES.find((t) => t.id === templateId);
    if (ecoTpl) {
      commitDoc((prev) => {
        const fresh = ecoTpl.createDocument({
          id: prev.id,
          year: prev.calendar.year,
          userPhotoSrc: prev.uploadedImages[0]?.src ?? null,
        });
        return { ...fresh, uploadedImages: prev.uploadedImages };
      });
      setSelectedId('calendar');
      notify(`Loaded "${ecoTpl.name}" template`);
      return;
    }

    const tpl = STUDIO_STARTER_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    commitDoc((prev) => {
      const fresh = tpl.create(prev.id);
      return { ...fresh, uploadedImages: prev.uploadedImages };
    });
    setSelectedId('calendar');
    notify(`Loaded "${tpl.name}" template`);
  };

  const handleExportTemplateJson = () => {
    const json = JSON.stringify(doc, null, 2);
    const safe = doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'calendar-template';
    triggerFileDownload(
      new Blob([json], { type: 'application/json' }),
      `${safe}.daypress.json`
    );
    notify('Saved reusable studio template (.json)');
  };

  const handleImportTemplateJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioDocument;
      if (!parsed.page || !parsed.calendar || !Array.isArray(parsed.layers)) {
        notify('Invalid template JSON structure');
        return;
      }
      commitDoc((prev) => ({
        ...parsed,
        id: prev.id,
        updatedAt: Date.now(),
      }));
      setSelectedId('calendar');
      notify(`Imported template "${parsed.name}"`);
    } catch {
      notify('Could not parse uploaded template file');
    }
  };

  const handleUploadPhotos = async (files: FileList) => {
    const imageFiles = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, 12);
    if (imageFiles.length === 0) {
      notify('Please choose valid PNG, JPEG, or WebP image files');
      return;
    }

    try {
      const loaded = await Promise.all(
        imageFiles.map(async (f) => ({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: f.name.replace(/\.[^.]+$/, ''),
          src: await readFileAsDataUrl(f),
        }))
      );

      const logical = getLogicalCanvasSize(doc.page.paperSize, doc.page.orientation);
      const baseTs = Date.now();
      const newLayers: PhotoLayer[] = loaded.map((item, idx) => ({
        id: `photo-${baseTs}-${idx}`,
        type: 'photo',
        name: item.name,
        src: item.src,
        x: Math.round(doc.page.marginPx + 24 + idx * 24),
        y: Math.round(doc.page.marginPx + 24 + idx * 24),
        width: Math.min(360, Math.round(logical.width * 0.44)),
        height: Math.min(280, Math.round(logical.height * 0.3)),
        angle: 0,
        opacity: 1,
        cropZoom: 1,
        cropX: 50,
        cropY: 50,
        shape: 'rounded',
        cornerRadius: 8,
        borderWidth: 6,
        borderColor: '#FFFFFF',
        filter: 'natural',
      }));

      commitDoc((prev) => ({
        ...prev,
        uploadedImages: [...loaded, ...prev.uploadedImages].slice(0, 24),
        layers: [...prev.layers, ...newLayers],
      }));

      if (newLayers.length > 0) {
        setSelectedId(newLayers[newLayers.length - 1].id);
        notify(`Added ${newLayers.length} photo${newLayers.length > 1 ? 's' : ''} privately in browser`);
      }
    } catch {
      notify('Could not read one or more selected images');
    }
  };

  const handleAddPhotoToCanvas = (src: string, name: string) => {
    const logical = getLogicalCanvasSize(doc.page.paperSize, doc.page.orientation);
    const id = `photo-${Date.now()}`;
    const newLayer: PhotoLayer = {
      id,
      type: 'photo',
      name,
      src,
      x: Math.round(logical.width * 0.16),
      y: Math.round(logical.height * 0.1),
      width: Math.min(420, Math.round(logical.width * 0.52)),
      height: Math.min(310, Math.round(logical.height * 0.34)),
      angle: 0,
      opacity: 1,
      cropZoom: 1,
      cropX: 50,
      cropY: 50,
      shape: 'rounded',
      cornerRadius: 8,
      borderWidth: 6,
      borderColor: '#FFFFFF',
      filter: 'natural',
    };
    commitDoc((prev) => ({ ...prev, layers: [...prev.layers, newLayer] }));
    setSelectedId(id);
  };

  const handleReplacePhoto = async (id: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      notify('Please choose a valid image file');
      return;
    }
    try {
      const src = await readFileAsDataUrl(file);
      commitDoc((prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === id && l.type === 'photo'
            ? { ...l, src, cropZoom: 1, cropX: 50, cropY: 50 }
            : l
        ),
      }));
      notify('Replaced photograph');
    } catch {
      notify('Could not read selected image');
    }
  };

  const handleUploadBackgroundImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      notify('Please choose a valid image file');
      return;
    }
    try {
      const src = await readFileAsDataUrl(file);
      commitDoc((prev) => ({
        ...prev,
        page: { ...prev.page, backgroundImage: src, backgroundOpacity: 1 },
      }));
      notify('Applied custom background image');
    } catch {
      notify('Could not read background image');
    }
  };

  const handleAddTextPreset = (kind: 'heading' | 'subheading' | 'caption' | 'mono') => {
    const logical = getLogicalCanvasSize(doc.page.paperSize, doc.page.orientation);
    const id = `text-${Date.now()}`;
    const presets: Record<typeof kind, Omit<TextLayer, 'id' | 'type'>> = {
      heading: {
        name: 'Editorial Heading',
        text: 'Seasons of 2027',
        x: Math.round(logical.width * 0.14),
        y: 68,
        width: Math.round(logical.width * 0.72),
        fontFamily: '"Instrument Serif", Georgia, serif',
        fontSize: 48,
        fontWeight: '400',
        fontStyle: 'normal',
        fill: '#141413',
        textAlign: 'center',
        letterSpacing: 0,
        lineHeight: 1.1,
        angle: 0,
        opacity: 1,
      },
      subheading: {
        name: 'Subheading',
        text: 'Family & Studio Schedule',
        x: Math.round(logical.width * 0.18),
        y: 132,
        width: Math.round(logical.width * 0.64),
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: 22,
        fontWeight: '600',
        fontStyle: 'normal',
        fill: '#292524',
        textAlign: 'center',
        letterSpacing: 0,
        lineHeight: 1.25,
        angle: 0,
        opacity: 1,
      },
      caption: {
        name: 'Photo Caption',
        text: '“Captured in morning light — edit by double-clicking”',
        x: Math.round(logical.width * 0.14),
        y: Math.round(logical.height * 0.46),
        width: Math.round(logical.width * 0.72),
        fontFamily: '"Instrument Serif", Georgia, serif',
        fontSize: 22,
        fontWeight: '400',
        fontStyle: 'italic',
        fill: '#57534E',
        textAlign: 'center',
        letterSpacing: 0,
        lineHeight: 1.25,
        angle: 0,
        opacity: 1,
      },
      mono: {
        name: 'Archival Tag',
        text: 'EDITION NO. 01 · PRINT STUDIO',
        x: Math.round(logical.width * 0.2),
        y: 44,
        width: Math.round(logical.width * 0.6),
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 12,
        fontWeight: '600',
        fontStyle: 'normal',
        fill: '#C83E2B',
        textAlign: 'center',
        letterSpacing: 140,
        lineHeight: 1.2,
        angle: 0,
        opacity: 1,
      },
    };
    commitDoc((prev) => ({
      ...prev,
      layers: [...prev.layers, { id, type: 'text', ...presets[kind] }],
    }));
    setSelectedId(id);
  };

  const handleAddDecor = (variant: DecorVariantId, label: string) => {
    const logical = getLogicalCanvasSize(doc.page.paperSize, doc.page.orientation);
    const id = `decor-${Date.now()}`;
    const sizeMap: Record<DecorVariantId, { w: number; h: number }> = {
      line: { w: 260, h: 20 },
      'rect-frame': { w: 320, h: 240 },
      'arch-outline': { w: 240, h: 320 },
      'circle-badge': { w: 96, h: 96 },
      'botanical-leaf': { w: 120, h: 170 },
      sunburst: { w: 110, h: 110 },
      'tape-strip': { w: 116, h: 32 },
      'corner-brackets': { w: 420, h: 320 },
    };
    const sz = sizeMap[variant];
    const layer: DecorLayer = {
      id,
      type: 'decor',
      name: label,
      variant,
      x: Math.round((logical.width - sz.w) / 2),
      y: Math.round(logical.height * 0.22),
      width: sz.w,
      height: sz.h,
      fill: variant === 'tape-strip' ? '#D9C8AE' : doc.calendar.accentColor,
      stroke: variant === 'tape-strip' ? '#9E8B70' : doc.calendar.accentColor,
      strokeWidth: 2,
      angle: variant === 'tape-strip' ? -4 : 0,
      opacity: 0.9,
    };
    commitDoc((prev) => ({ ...prev, layers: [...prev.layers, layer] }));
    setSelectedId(id);
  };

  const handleDuplicateLayer = (id: string) => {
    const found = doc.layers.find((l) => l.id === id);
    if (!found) return;
    const copy: StudioLayer = {
      ...cloneDoc({ ...doc, layers: [found] }).layers[0],
      id: `${found.type}-${Date.now()}`,
      name: `${found.name} Copy`,
      x: found.x + 24,
      y: found.y + 24,
    };
    commitDoc((prev) => ({ ...prev, layers: [...prev.layers, copy] }));
    setSelectedId(copy.id);
  };

  const handleMoveLayer = (id: string, direction: 'up' | 'down') => {
    commitDoc((prev) => {
      const idx = prev.layers.findIndex((l) => l.id === id);
      if (idx === -1) return prev;
      const target = direction === 'up' ? idx + 1 : idx - 1;
      if (target < 0 || target >= prev.layers.length) return prev;
      const next = [...prev.layers];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, layers: next };
    });
  };

  const handleFitCalendarToMargins = () => {
    const logical = getLogicalCanvasSize(doc.page.paperSize, doc.page.orientation);
    const m = doc.page.marginPx;
    commitDoc((prev) => ({
      ...prev,
      calendar: {
        ...prev.calendar,
        x: m,
        y: m,
        width: logical.width - m * 2,
        height: logical.height - m * 2,
      },
    }));
  };

  const handleOpenPreview = () => {
    const dataUrl = canvasRef.current?.exportHighResPng(3.125);
    if (!dataUrl) {
      notify('Canvas is still preparing — try again in a second');
      return;
    }
    setPreviewDataUrl(dataUrl);
  };

  const handleDirectDownloadPdf = async () => {
    setDownloadMenuOpen(false);
    try {
      const dataUrl = canvasRef.current?.exportHighResPng(3.125) ?? previewDataUrl;
      if (!dataUrl) {
        notify('Canvas is still preparing — try again in a second');
        return;
      }
      await downloadStudioPdf(dataUrl, doc.page.paperSize, doc.page.orientation, doc.name);
      notify(`Downloaded ${doc.page.paperSize.toUpperCase()} 300-DPI print-ready PDF`);
    } catch {
      notify('PDF export failed — please retry');
    }
  };

  const handleDirectDownloadPng = async () => {
    setDownloadMenuOpen(false);
    try {
      const dataUrl = canvasRef.current?.exportHighResPng(3.125) ?? previewDataUrl;
      if (!dataUrl) {
        notify('Canvas is still preparing — try again in a second');
        return;
      }
      await downloadStudioPng(dataUrl, doc.name);
      notify('Downloaded 300-DPI high-resolution PNG');
    } catch {
      notify('PNG export failed — please retry');
    }
  };

  const handlePageUpdate = (patch: Partial<StudioDocument['page']>) => {
    commitDoc((prev) => {
      const prevSize = getLogicalCanvasSize(prev.page.paperSize, prev.page.orientation);
      const nextPage = { ...prev.page, ...patch };
      const nextSize = getLogicalCanvasSize(nextPage.paperSize, nextPage.orientation);
      const m = nextPage.marginPx;
      const sx = nextSize.width / Math.max(1, prevSize.width);
      const sy = nextSize.height / Math.max(1, prevSize.height);
      const dimensionsChanged = prevSize.width !== nextSize.width || prevSize.height !== nextSize.height;

      // Keep calendar cleanly inside page bounds when switching paper/orientation
      const calW = Math.min(prev.calendar.width, nextSize.width - m * 2);
      const calH = Math.min(prev.calendar.height, nextSize.height - m * 2);
      const calX = Math.min(
        Math.max(m, dimensionsChanged ? Math.round(prev.calendar.x * sx) : prev.calendar.x),
        Math.max(m, nextSize.width - calW - m)
      );
      const calY = Math.min(
        Math.max(m, dimensionsChanged ? Math.round(prev.calendar.y * sy) : prev.calendar.y),
        Math.max(m, nextSize.height - calH - m)
      );

      // Keep photos, text, and decorative layers within canvas bounds across orientation/paper switches
      const nextLayers = dimensionsChanged
        ? prev.layers.map((layer) => {
            const maxW = Math.max(80, nextSize.width - m * 2);
            const nextW = Math.min(layer.width, maxW);
            const nextX = Math.min(
              Math.max(m, Math.round(layer.x * sx)),
              Math.max(m, nextSize.width - nextW - m)
            );
            if (layer.type === 'text') {
              const nextY = Math.min(
                Math.max(m, Math.round(layer.y * sy)),
                Math.max(m, nextSize.height - m - 48)
              );
              return { ...layer, x: nextX, y: nextY, width: Math.round(nextW) };
            }
            const maxH = Math.max(60, nextSize.height - m * 2);
            const nextH = Math.min(layer.height, maxH);
            const nextY = Math.min(
              Math.max(m, Math.round(layer.y * sy)),
              Math.max(m, nextSize.height - nextH - m)
            );
            return {
              ...layer,
              x: nextX,
              y: nextY,
              width: Math.round(nextW),
              height: Math.round(nextH),
            };
          })
        : prev.layers;

      return {
        ...prev,
        page: nextPage,
        calendar: {
          ...prev.calendar,
          x: Math.round(calX),
          y: Math.round(calY),
          width: Math.round(calW),
          height: Math.round(calH),
        },
        layers: nextLayers,
      };
    });
  };

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex flex-col bg-[#111110] text-[#FAF8F4] select-none">
      {/* TOP TOOLBAR */}
      <header className="h-14 shrink-0 bg-[#141413] border-b border-[#262420] px-3 sm:px-4 flex items-center justify-between gap-2 z-40">
        {/* Left: Home + Editable Document Name */}
        <div className="flex items-center gap-2.5 min-w-0">
          <a
            href="/"
            title="Back to Daypress Home"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/5 text-[#A6A095] hover:text-[#FAF8F4] transition-colors shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="font-serif text-xl text-[#FAF8F4] hidden sm:inline">Daypress</span>
          </a>

          <span className="text-[#34322E] hidden sm:inline">/</span>

          <input
            type="text"
            aria-label="Document name"
            value={doc.name}
            onChange={(e) => setDoc((prev) => ({ ...prev, name: e.target.value }))}
            className="bg-transparent hover:bg-[#1E1D1B] focus:bg-[#1E1D1B] border border-transparent focus:border-[#C83E2B] rounded-lg px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-medium text-[#FAF8F4] focus:outline-none w-28 sm:w-56 truncate"
          />

          <span className="hidden xl:inline-flex items-center gap-1 font-mono text-[10px] text-[#8C867C]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#5D9A7C]" />
            {autosaveStatus}
          </span>
        </div>

        {/* Center: Undo, Redo, Duplicate, Reset, Zoom, Margins */}
        <div className="hidden md:flex items-center gap-1">
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-2 rounded-lg hover:bg-white/10 text-[#FAF8F4] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="p-2 rounded-lg hover:bg-white/10 text-[#FAF8F4] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-[#2A2825] mx-1.5" />

          <button
            type="button"
            onClick={handleDuplicateDesign}
            title="Duplicate design"
            aria-label="Duplicate design"
            className="px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-[#C7C1B6] hover:text-[#FAF8F4] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CopyPlus className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Duplicate</span>
          </button>
          <button
            type="button"
            onClick={handleResetDesign}
            title="Reset canvas"
            aria-label="Reset canvas"
            className="px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-[#C7C1B6] hover:text-[#FAF8F4] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Reset</span>
          </button>

          <div className="w-px h-5 bg-[#2A2825] mx-1.5" />

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.25, Math.round((z - 0.1) * 100) / 100))}
            aria-label="Zoom out"
            className="p-1.5 rounded-lg hover:bg-white/10 text-[#C7C1B6] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fitZoomToViewport()}
            title="Fit canvas to screen"
            className="px-2 py-1 rounded-md hover:bg-white/10 font-mono text-[11px] text-[#FAF8F4] tabular-nums cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 100) / 100))}
            aria-label="Zoom in"
            className="p-1.5 rounded-lg hover:bg-white/10 text-[#C7C1B6] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowMargins((m) => !m)}
            title="Toggle print-safe margins guide"
            aria-label="Toggle print-safe margins guide"
            aria-pressed={showMargins}
            className={`ml-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer border ${
              showMargins
                ? 'bg-[#252320] border-[#4A463F] text-[#FAF8F4]'
                : 'border-transparent text-[#8C867C] hover:text-[#FAF8F4]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Margins</span>
          </button>
        </div>

        {/* Right: Preview + Download Dropdown */}
        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            aria-label="Undo"
            className="md:hidden p-2 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleOpenPreview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#383530] hover:border-[#FAF8F4] bg-[#1E1D1B] text-xs font-semibold text-[#FAF8F4] transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#D9775F]" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setDownloadMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={downloadMenuOpen}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-xs font-semibold text-[#FAF8F4] transition-colors cursor-pointer shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            {downloadMenuOpen && (
              <div
                role="menu"
                onMouseLeave={() => setDownloadMenuOpen(false)}
                className="absolute right-0 mt-2 w-56 rounded-xl bg-[#1A1917] border border-[#2F2D29] shadow-2xl p-1.5 z-50 space-y-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDirectDownloadPdf}
                  className="w-full px-3 py-2.5 rounded-lg hover:bg-[#282623] text-left flex items-center gap-2.5 text-xs cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#C83E2B]" />
                  <div>
                    <div className="font-semibold text-[#FAF8F4]">Print-Ready PDF</div>
                    <div className="text-[10px] text-[#8C867C]">
                      Exact {doc.page.paperSize.toUpperCase()} {doc.page.orientation}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleDirectDownloadPng}
                  className="w-full px-3 py-2.5 rounded-lg hover:bg-[#282623] text-left flex items-center gap-2.5 text-xs cursor-pointer"
                >
                  <FileImage className="w-4 h-4 text-[#D9775F]" />
                  <div>
                    <div className="font-semibold text-[#FAF8F4]">High-Res PNG</div>
                    <div className="text-[10px] text-[#8C867C]">Crisp 300-DPI raster image</div>
                  </div>
                </button>
                <div className="border-t border-[#2A2825] my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    handleExportTemplateJson();
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-[#282623] text-left text-[11px] text-[#A6A095] hover:text-[#FAF8F4] cursor-pointer"
                >
                  Save Studio Template (.json)
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MAIN 3-PANE GRAPHIC DESIGN STUDIO BODY */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* LEFT SIDEBAR (Desktop persistent / Mobile toggleable) */}
        <aside
          className={`${
            mobilePanel === 'tools'
              ? 'fixed inset-x-0 top-14 bottom-14 z-30 block'
              : 'hidden'
          } lg:static lg:block lg:w-[340px] shrink-0 h-full`}
        >
          <StudioLeftPanel
            activeTab={leftTab}
            onTabChange={setLeftTab}
            doc={doc}
            savedProjects={savedProjects}
            onApplyStarterTemplate={handleApplyStarterTemplate}
            onLoadProject={(proj) => {
              setDoc(proj);
              setPast([]);
              setFuture([]);
              setSelectedId('calendar');
              notify(`Opened "${proj.name}"`);
            }}
            onImportTemplateJson={handleImportTemplateJson}
            onExportTemplateJson={handleExportTemplateJson}
            onUpdateCalendar={(patch) =>
              commitDoc((prev) => ({ ...prev, calendar: { ...prev.calendar, ...patch } }))
            }
            onUpdatePage={handlePageUpdate}
            onUploadPhotos={handleUploadPhotos}
            onAddPhotoToCanvas={handleAddPhotoToCanvas}
            onUploadBackgroundImage={handleUploadBackgroundImage}
            onAddTextPreset={handleAddTextPreset}
            onAddDecor={handleAddDecor}
            onAddImportantDate={(item) => {
              commitDoc((prev) => ({
                ...prev,
                importantDates: [
                  ...prev.importantDates,
                  { ...item, id: `imp-${Date.now()}` },
                ],
              }));
              notify(`Marked "${item.label}" on calendar`);
            }}
            onDeleteImportantDate={(id) =>
              commitDoc((prev) => ({
                ...prev,
                importantDates: prev.importantDates.filter((d) => d.id !== id),
              }))
            }
          />
        </aside>

        {/* CENTER INTERACTIVE FABRIC.JS WORKSPACE */}
        <main
          ref={viewportRef}
          className="flex-1 min-w-0 h-full darkroom-surface overflow-auto relative flex flex-col items-center justify-center p-6 sm:p-10"
        >
          {/* Floating Spec Badge */}
          <div className="absolute top-3 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9E988D] bg-[#141413]/80 px-2.5 py-1 rounded-full border border-[#262420]">
              {doc.page.paperSize.toUpperCase()} · {doc.page.orientation} · Drag, resize, or double-click text
            </span>
            {toast && (
              <span className="bg-[#141413] border border-[#C83E2B]/60 text-[#FAF8F4] text-xs px-3.5 py-1.5 rounded-full shadow-lg inline-flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#C83E2B]" />
                {toast}
              </span>
            )}
          </div>

          <FabricStudioCanvas
            ref={canvasRef}
            doc={doc}
            selectedId={selectedId}
            zoom={zoom}
            showMargins={showMargins}
            onSelect={setSelectedId}
            onUpdateCalendarBounds={(patch) =>
              commitDoc((prev) => ({ ...prev, calendar: { ...prev.calendar, ...patch } }))
            }
            onUpdateLayerFromCanvas={(id, patch) =>
              commitDoc((prev) => ({
                ...prev,
                layers: prev.layers.map((l) =>
                  l.id === id ? ({ ...l, ...patch } as StudioLayer) : l
                ),
              }))
            }
          />
        </main>

        {/* RIGHT INSPECTOR SIDEBAR (Desktop persistent / Mobile toggleable) */}
        <aside
          className={`${
            mobilePanel === 'properties'
              ? 'fixed inset-x-0 top-14 bottom-14 z-30 block'
              : 'hidden'
          } lg:static lg:block lg:w-[296px] shrink-0 h-full`}
        >
          <StudioRightPanel
            doc={doc}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onUpdatePage={handlePageUpdate}
            onUpdateCalendar={(patch) =>
              commitDoc((prev) => ({ ...prev, calendar: { ...prev.calendar, ...patch } }))
            }
            onFitCalendarToMargins={handleFitCalendarToMargins}
            onUpdateLayer={(id, patch) =>
              commitDoc((prev) => ({
                ...prev,
                layers: prev.layers.map((l) =>
                  l.id === id ? ({ ...l, ...patch } as StudioLayer) : l
                ),
              }))
            }
            onReplacePhoto={handleReplacePhoto}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onMoveLayer={handleMoveLayer}
          />
        </aside>
      </div>

      {/* SIMPLIFIED MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Mobile studio panels"
        className="lg:hidden h-14 shrink-0 bg-[#141413] border-t border-[#262420] grid grid-cols-3 z-40"
      >
        <button
          type="button"
          onClick={() => setMobilePanel('canvas')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            mobilePanel === 'canvas' ? 'text-[#C83E2B]' : 'text-[#A6A095]'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Canvas</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel(mobilePanel === 'tools' ? 'canvas' : 'tools')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            mobilePanel === 'tools' ? 'text-[#C83E2B]' : 'text-[#A6A095]'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Add & Tools</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel(mobilePanel === 'properties' ? 'canvas' : 'properties')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            mobilePanel === 'properties' ? 'text-[#C83E2B]' : 'text-[#A6A095]'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Properties</span>
        </button>
      </nav>

      {/* PRINT PROOF PREVIEW MODAL */}
      {previewDataUrl && (
        <StudioPreviewModal
          doc={doc}
          previewDataUrl={previewDataUrl}
          onClose={() => setPreviewDataUrl(null)}
          onDownloadPdf={handleDirectDownloadPdf}
          onDownloadPng={handleDirectDownloadPng}
        />
      )}
    </div>
  );
};

export default StudioWorkspace;
