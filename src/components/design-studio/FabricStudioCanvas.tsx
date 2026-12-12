import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import {
  Canvas,
  FabricImage,
  Textbox,
  type FabricObject,
} from 'fabric';
import {
  renderCalendarBlockToDataUrl,
  renderDecorLayerToDataUrl,
  renderPhotoLayerToDataUrl,
  renderStudioBackgroundDataUrl,
} from './calendarBlockRenderer';
import {
  getLogicalCanvasSize,
  type StudioDocument,
  type StudioLayer,
} from './studioTypes';

export interface FabricStudioHandle {
  exportHighResPng: (multiplier?: number) => string | null;
}

interface FabricStudioCanvasProps {
  doc: StudioDocument;
  selectedId: string | null;
  zoom: number;
  showMargins: boolean;
  onSelect: (id: string | null) => void;
  onUpdateCalendarBounds: (patch: { x: number; y: number; width: number; height: number }) => void;
  onUpdateLayerFromCanvas: (id: string, patch: Partial<StudioLayer>) => void;
}

type TaggedFabricObject = FabricObject & { studioId?: string };

const CONTROL_STYLE = {
  borderColor: '#C83E2B',
  cornerColor: '#FFFFFF',
  cornerStrokeColor: '#C83E2B',
  cornerSize: 10,
  cornerStyle: 'circle' as const,
  transparentCorners: false,
  borderScaleFactor: 1.5,
  padding: 4,
};

export const FabricStudioCanvas = forwardRef<FabricStudioHandle, FabricStudioCanvasProps>(
  (
    {
      doc,
      selectedId,
      zoom,
      showMargins,
      onSelect,
      onUpdateCalendarBounds,
      onUpdateLayerFromCanvas,
    },
    ref
  ) => {
    const htmlCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const fabricRef = useRef<Canvas | null>(null);
    const objectCacheRef = useRef<Map<string, { obj: TaggedFabricObject; key: string }>>(new Map());
    const bgKeyRef = useRef<string>('');
    const syncingRef = useRef<boolean>(false);

    // Keep latest callbacks in refs so Fabric listeners never read stale closures
    const callbacksRef = useRef({
      onSelect,
      onUpdateCalendarBounds,
      onUpdateLayerFromCanvas,
    });
    callbacksRef.current = {
      onSelect,
      onUpdateCalendarBounds,
      onUpdateLayerFromCanvas,
    };

    const logicalSize = getLogicalCanvasSize(doc.page.paperSize, doc.page.orientation);

    useImperativeHandle(ref, () => ({
      exportHighResPng: (multiplier = 2.5) => {
        const canvas = fabricRef.current;
        if (!canvas) return null;
        const prevActive = canvas.getActiveObject();
        canvas.discardActiveObject();
        canvas.renderAll();
        const url = canvas.toDataURL({
          format: 'png',
          multiplier,
          quality: 1,
        });
        if (prevActive) {
          canvas.setActiveObject(prevActive);
          canvas.renderAll();
        }
        return url;
      },
    }));

    // Mount Fabric.js canvas once
    useEffect(() => {
      const el = htmlCanvasRef.current;
      if (!el) return;

      const canvas = new Canvas(el, {
        width: logicalSize.width,
        height: logicalSize.height,
        preserveObjectStacking: true,
        selection: true,
        backgroundColor: '#FAF8F4',
      });

      fabricRef.current = canvas;

      const handleSelection = () => {
        if (syncingRef.current) return;
        const active = canvas.getActiveObject() as TaggedFabricObject | undefined;
        callbacksRef.current.onSelect(active?.studioId ?? null);
      };

      const handleModified = (e: { target?: FabricObject }) => {
        if (syncingRef.current) return;
        const target = e.target as TaggedFabricObject | undefined;
        if (!target?.studioId) return;

        const id = target.studioId;
        const newX = Math.round(target.left ?? 0);
        const newY = Math.round(target.top ?? 0);
        const newAngle = Math.round(target.angle ?? 0);

        if (id === 'calendar') {
          const newW = Math.max(200, Math.round(target.getScaledWidth()));
          const newH = Math.max(160, Math.round(target.getScaledHeight()));
          callbacksRef.current.onUpdateCalendarBounds({
            x: newX,
            y: newY,
            width: newW,
            height: newH,
          });
          return;
        }

        if (target instanceof Textbox) {
          const newW = Math.max(80, Math.round(target.width * (target.scaleX ?? 1)));
          const newFontSize = Math.max(
            10,
            Math.round((target.fontSize ?? 24) * (target.scaleY ?? 1))
          );
          target.set({ scaleX: 1, scaleY: 1, width: newW, fontSize: newFontSize });
          callbacksRef.current.onUpdateLayerFromCanvas(id, {
            x: newX,
            y: newY,
            width: newW,
            fontSize: newFontSize,
            angle: newAngle,
            text: target.text ?? '',
          });
        } else {
          const newW = Math.max(36, Math.round(target.getScaledWidth()));
          const newH = Math.max(16, Math.round(target.getScaledHeight()));
          callbacksRef.current.onUpdateLayerFromCanvas(id, {
            x: newX,
            y: newY,
            width: newW,
            height: newH,
            angle: newAngle,
          });
        }
      };

      const handleTextChanged = (e: { target?: FabricObject }) => {
        if (syncingRef.current) return;
        const target = e.target as TaggedFabricObject | undefined;
        const id = target?.studioId;
        if (!id || !(target instanceof Textbox)) return;
        callbacksRef.current.onUpdateLayerFromCanvas(id, {
          text: target.text ?? '',
        });
      };

      canvas.on('selection:created', handleSelection);
      canvas.on('selection:updated', handleSelection);
      canvas.on('selection:cleared', () => {
        if (!syncingRef.current) callbacksRef.current.onSelect(null);
      });
      canvas.on('object:modified', handleModified);
      canvas.on('text:changed', handleTextChanged);

      return () => {
        canvas.dispose();
        fabricRef.current = null;
        objectCacheRef.current.clear();
        bgKeyRef.current = '';
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Synchronize StudioDocument -> Fabric.js canvas cleanly without flicker
    useEffect(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;

      let cancelled = false;

      const sync = async () => {
        syncingRef.current = true;
        try {
          // 1. Sync page dimensions
          if (canvas.width !== logicalSize.width || canvas.height !== logicalSize.height) {
            canvas.setDimensions({ width: logicalSize.width, height: logicalSize.height });
          }

          // 2. Sync page background color, procedural texture, or uploaded background image
          const nextBgKey = JSON.stringify({
            w: logicalSize.width,
            h: logicalSize.height,
            bg: doc.page.backgroundColor,
            tex: doc.page.texture,
            img: doc.page.backgroundImage?.slice(0, 80) ?? null,
            op: doc.page.backgroundOpacity,
          });

          if (bgKeyRef.current !== nextBgKey) {
            canvas.backgroundColor = doc.page.backgroundColor;
            if (doc.page.backgroundImage) {
              const bgImg = await FabricImage.fromURL(doc.page.backgroundImage, {
                crossOrigin: 'anonymous',
              });
              if (cancelled) return;
              const scale = Math.max(
                logicalSize.width / Math.max(1, bgImg.width ?? 1),
                logicalSize.height / Math.max(1, bgImg.height ?? 1)
              );
              bgImg.set({
                originX: 'center',
                originY: 'center',
                left: logicalSize.width / 2,
                top: logicalSize.height / 2,
                scaleX: scale,
                scaleY: scale,
                opacity: doc.page.backgroundOpacity,
                selectable: false,
                evented: false,
              });
              canvas.backgroundImage = bgImg;
            } else if (doc.page.texture !== 'none') {
              const texUrl = renderStudioBackgroundDataUrl(
                logicalSize.width,
                logicalSize.height,
                doc.page.backgroundColor,
                doc.page.texture
              );
              const bgTex = await FabricImage.fromURL(texUrl);
              if (cancelled) return;
              bgTex.set({
                left: 0,
                top: 0,
                selectable: false,
                evented: false,
              });
              canvas.backgroundImage = bgTex;
            } else {
              canvas.backgroundImage = undefined;
            }
            bgKeyRef.current = nextBgKey;
          }

          // 3. Build desired object list in z-order: Calendar Grid + user layers
          const activeIds = new Set<string>();
          const orderedIds: string[] = [];

          if (doc.calendar.visible) {
            activeIds.add('calendar');
            orderedIds.push('calendar');

            const calRenderKey = JSON.stringify({
              cal: {
                ...doc.calendar,
                x: 0,
                y: 0,
              },
              dates: doc.importantDates,
            });

            const cached = objectCacheRef.current.get('calendar');
            if (!cached || cached.key !== calRenderKey) {
              const dataUrl = renderCalendarBlockToDataUrl(doc.calendar, doc.importantDates, 2);
              const img = (await FabricImage.fromURL(dataUrl)) as TaggedFabricObject;
              if (cancelled) return;
              img.studioId = 'calendar';
              img.set({
                ...CONTROL_STYLE,
                left: doc.calendar.x,
                top: doc.calendar.y,
                scaleX: doc.calendar.width / Math.max(1, img.width ?? doc.calendar.width),
                scaleY: doc.calendar.height / Math.max(1, img.height ?? doc.calendar.height),
                lockRotation: true,
              });
              if (cached) canvas.remove(cached.obj);
              canvas.add(img);
              objectCacheRef.current.set('calendar', { obj: img, key: calRenderKey });
            } else {
              cached.obj.set({
                left: doc.calendar.x,
                top: doc.calendar.y,
                scaleX: doc.calendar.width / Math.max(1, cached.obj.width ?? doc.calendar.width),
                scaleY: doc.calendar.height / Math.max(1, cached.obj.height ?? doc.calendar.height),
              });
              cached.obj.setCoords();
            }
          }

          for (const layer of doc.layers) {
            activeIds.add(layer.id);
            orderedIds.push(layer.id);
            const cached = objectCacheRef.current.get(layer.id);

            if (layer.type === 'photo') {
              const renderKey = JSON.stringify({
                src: layer.src.slice(0, 96),
                len: layer.src.length,
                w: layer.width,
                h: layer.height,
                z: layer.cropZoom,
                cx: layer.cropX,
                cy: layer.cropY,
                sh: layer.shape,
                cr: layer.cornerRadius,
                bw: layer.borderWidth,
                bc: layer.borderColor,
                fl: layer.filter,
              });

              if (!cached || cached.key !== renderKey) {
                const croppedUrl = await renderPhotoLayerToDataUrl(layer, 2);
                const img = (await FabricImage.fromURL(croppedUrl)) as TaggedFabricObject;
                if (cancelled) return;
                img.studioId = layer.id;
                img.set({
                  ...CONTROL_STYLE,
                  left: layer.x,
                  top: layer.y,
                  angle: layer.angle,
                  opacity: layer.opacity,
                  scaleX: layer.width / Math.max(1, img.width ?? layer.width),
                  scaleY: layer.height / Math.max(1, img.height ?? layer.height),
                });
                if (cached) canvas.remove(cached.obj);
                canvas.add(img);
                objectCacheRef.current.set(layer.id, { obj: img, key: renderKey });
              } else {
                cached.obj.set({
                  left: layer.x,
                  top: layer.y,
                  angle: layer.angle,
                  opacity: layer.opacity,
                  scaleX: layer.width / Math.max(1, cached.obj.width ?? layer.width),
                  scaleY: layer.height / Math.max(1, cached.obj.height ?? layer.height),
                });
                cached.obj.setCoords();
              }
            } else if (layer.type === 'text') {
              const tb = cached?.obj as (Textbox & { studioId?: string }) | undefined;
              if (!tb) {
                const nextTb = new Textbox(layer.text, {
                  ...CONTROL_STYLE,
                  left: layer.x,
                  top: layer.y,
                  width: layer.width,
                  fontFamily: layer.fontFamily,
                  fontSize: layer.fontSize,
                  fontWeight: layer.fontWeight,
                  fontStyle: layer.fontStyle,
                  fill: layer.fill,
                  textAlign: layer.textAlign,
                  charSpacing: layer.letterSpacing,
                  lineHeight: layer.lineHeight,
                  angle: layer.angle,
                  opacity: layer.opacity,
                }) as Textbox & { studioId?: string };
                nextTb.studioId = layer.id;
                canvas.add(nextTb);
                objectCacheRef.current.set(layer.id, { obj: nextTb, key: 'text' });
              } else {
                // Don't overwrite text if currently typing inline inside Fabric Textbox
                const patch: Record<string, unknown> = {
                  left: layer.x,
                  top: layer.y,
                  width: layer.width,
                  fontFamily: layer.fontFamily,
                  fontSize: layer.fontSize,
                  fontWeight: layer.fontWeight,
                  fontStyle: layer.fontStyle,
                  fill: layer.fill,
                  textAlign: layer.textAlign,
                  charSpacing: layer.letterSpacing,
                  lineHeight: layer.lineHeight,
                  angle: layer.angle,
                  opacity: layer.opacity,
                };
                if (!tb.isEditing && tb.text !== layer.text) {
                  patch.text = layer.text;
                }
                tb.set(patch);
                tb.setCoords();
              }
            } else if (layer.type === 'decor') {
              const renderKey = JSON.stringify({
                v: layer.variant,
                w: layer.width,
                h: layer.height,
                f: layer.fill,
                s: layer.stroke,
                sw: layer.strokeWidth,
              });
              if (!cached || cached.key !== renderKey) {
                const url = renderDecorLayerToDataUrl(
                  layer.variant,
                  layer.width,
                  layer.height,
                  layer.fill,
                  layer.stroke,
                  layer.strokeWidth
                );
                const img = (await FabricImage.fromURL(url)) as TaggedFabricObject;
                if (cancelled) return;
                img.studioId = layer.id;
                img.set({
                  ...CONTROL_STYLE,
                  left: layer.x,
                  top: layer.y,
                  angle: layer.angle,
                  opacity: layer.opacity,
                  scaleX: layer.width / Math.max(1, img.width ?? layer.width),
                  scaleY: layer.height / Math.max(1, img.height ?? layer.height),
                });
                if (cached) canvas.remove(cached.obj);
                canvas.add(img);
                objectCacheRef.current.set(layer.id, { obj: img, key: renderKey });
              } else {
                cached.obj.set({
                  left: layer.x,
                  top: layer.y,
                  angle: layer.angle,
                  opacity: layer.opacity,
                  scaleX: layer.width / Math.max(1, cached.obj.width ?? layer.width),
                  scaleY: layer.height / Math.max(1, cached.obj.height ?? layer.height),
                });
                cached.obj.setCoords();
              }
            }
          }

          // 4. Remove stale objects
          for (const [id, entry] of objectCacheRef.current.entries()) {
            if (!activeIds.has(id)) {
              canvas.remove(entry.obj);
              objectCacheRef.current.delete(id);
            }
          }

          // 5. Enforce z-index stacking order
          orderedIds.forEach((id, idx) => {
            const entry = objectCacheRef.current.get(id);
            if (entry) canvas.moveObjectTo(entry.obj, idx);
          });

          // 6. Sync active selection cleanly
          if (selectedId) {
            const targetEntry = objectCacheRef.current.get(selectedId);
            if (targetEntry && canvas.getActiveObject() !== targetEntry.obj) {
              canvas.setActiveObject(targetEntry.obj);
            }
          } else if (canvas.getActiveObject()) {
            canvas.discardActiveObject();
          }

          canvas.requestRenderAll();
        } finally {
          syncingRef.current = false;
        }
      };

      sync();
      return () => {
        cancelled = true;
      };
    }, [doc, logicalSize.width, logicalSize.height, selectedId]);

    const scaledW = Math.round(logicalSize.width * zoom);
    const scaledH = Math.round(logicalSize.height * zoom);
    const scaledMargin = Math.round(doc.page.marginPx * zoom);

    return (
      <div
        className="relative studio-sheet-shadow bg-white transition-all duration-150 shrink-0"
        style={{
          width: `${scaledW}px`,
          height: `${scaledH}px`,
        }}
      >
        <div
          style={{
            width: `${logicalSize.width}px`,
            height: `${logicalSize.height}px`,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
        >
          <canvas ref={htmlCanvasRef} />
        </div>

        {/* Non-printing Print-Safe Margin Guide Overlay */}
        {showMargins && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute border border-dashed border-[#C83E2B]/55"
            style={{
              top: `${scaledMargin}px`,
              right: `${scaledMargin}px`,
              bottom: `${scaledMargin}px`,
              left: `${scaledMargin}px`,
            }}
          >
            <span className="absolute -top-4 left-1 font-mono text-[9px] uppercase tracking-wider text-[#C83E2B]/80">
              Print-Safe Margin
            </span>
          </div>
        )}
      </div>
    );
  }
);

FabricStudioCanvas.displayName = 'FabricStudioCanvas';
