import React, { useMemo } from 'react';
import {
  buildMonthMatrix,
  buildWeekSlice,
  MONTH_NAMES,
} from '../../lib/calendar/dateEngine';
import { PHOTO_FILTERS } from '../../lib/calendar/templates';
import { getLogicalCanvasSize, type DecorLayer, type StudioDocument } from '../design-studio/studioTypes';
import type { EcosystemTemplate } from '../../lib/templates/templateRegistry';

interface TemplateLiveCardPreviewProps {
  template: EcosystemTemplate;
  userPhotoSrc?: string | null;
  year?: number;
  size?: 'card' | 'modal';
}

const DecorSvgMini: React.FC<{ layer: DecorLayer }> = ({ layer }) => {
  const { variant, fill, stroke, strokeWidth } = layer;
  if (variant === 'line') {
    return (
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="w-full h-full">
        <line x1="0" y1="5" x2="100" y2="5" stroke={stroke} strokeWidth={Math.max(1.5, strokeWidth)} />
      </svg>
    );
  }
  if (variant === 'circle-badge') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <circle cx="50" cy="50" r="46" fill={fill} />
      </svg>
    );
  }
  if (variant === 'tape-strip') {
    return (
      <div
        className="w-full h-full border"
        style={{ backgroundColor: `${fill}bb`, borderColor: `${stroke}55` }}
      />
    );
  }
  if (variant === 'corner-brackets') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
        <path
          d="M 2 14 L 2 2 L 14 2 M 86 2 L 98 2 L 98 14 M 2 86 L 2 98 L 14 98 M 86 98 L 98 98 L 98 86"
          fill="none"
          stroke={stroke}
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  if (variant === 'botanical-leaf') {
    return (
      <svg viewBox="0 0 100 160" className="w-full h-full">
        <path d="M50 148 Q48 80 52 14" stroke={stroke} strokeWidth="3.5" fill="none" />
        <ellipse cx="34" cy="96" rx="18" ry="8" transform="rotate(-28 34 96)" fill={fill} />
        <ellipse cx="66" cy="76" rx="18" ry="8" transform="rotate(26 66 76)" fill={fill} />
        <ellipse cx="36" cy="50" rx="15" ry="7" transform="rotate(-24 36 50)" fill={fill} />
        <ellipse cx="64" cy="36" rx="15" ry="7" transform="rotate(24 64 36)" fill={fill} />
      </svg>
    );
  }
  if (variant === 'sunburst') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={50 + Math.cos(a) * 24}
              y1={50 + Math.sin(a) * 24}
              x2={50 + Math.cos(a) * 44}
              y2={50 + Math.sin(a) * 44}
              stroke={stroke}
              strokeWidth="4"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="50" cy="50" r="16" fill={fill} />
      </svg>
    );
  }
  return (
    <div className="w-full h-full border" style={{ borderColor: stroke }} />
  );
};

const MiniCalendarGridVisual: React.FC<{ doc: StudioDocument; isLarge: boolean }> = ({
  doc,
  isLarge,
}) => {
  const { calendar } = doc;
  const matrix = useMemo(
    () => buildMonthMatrix(calendar.year, calendar.month, calendar.weekStartsOn, 'en'),
    [calendar.year, calendar.month, calendar.weekStartsOn]
  );

  const weekSlice = useMemo(
    () =>
      calendar.layout === 'weekly'
        ? buildWeekSlice(calendar.year, calendar.month, calendar.weekAnchorDay, calendar.weekStartsOn, 'en')
        : null,
    [calendar.layout, calendar.year, calendar.month, calendar.weekAnchorDay, calendar.weekStartsOn]
  );

  const isDark = calendar.textColor.toLowerCase().startsWith('#f');

  return (
    <div
      className="w-full h-full flex flex-col overflow-hidden"
      style={{
        padding: isLarge ? '10px' : '4px',
        backgroundColor:
          calendar.cardOpacity > 0.05
            ? calendar.cardBgColor
            : 'transparent',
        opacity: calendar.cardOpacity > 0.05 ? Math.max(0.82, calendar.cardOpacity) : 1,
        color: calendar.textColor,
      }}
    >
      {calendar.showHeader && (
        <div
          className="flex items-baseline justify-between pb-[2px] mb-[3px] border-b"
          style={{ borderColor: calendar.accentColor }}
        >
          <span
            className="leading-none truncate"
            style={{
              fontFamily: calendar.headerFontFamily,
              fontSize: isLarge ? '15px' : '8.5px',
            }}
          >
            {calendar.layout === 'yearly'
              ? `${calendar.year} Annual`
              : calendar.layout === 'weekly' && weekSlice
                ? weekSlice.rangeLabel
                : matrix.monthName}
          </span>
          <span
            className="font-mono tabular-nums leading-none"
            style={{
              color: calendar.accentColor,
              fontSize: isLarge ? '9px' : '5.5px',
            }}
          >
            {calendar.layout === 'weekly' && weekSlice ? `W${weekSlice.isoWeek}` : calendar.year}
          </span>
        </div>
      )}

      {/* YEARLY 12-MONTH MINIATURES */}
      {calendar.layout === 'yearly' && (
        <div
          className={`flex-1 min-h-0 grid gap-[3px] ${
            calendar.width > calendar.height ? 'grid-cols-4 grid-rows-3' : 'grid-cols-3 grid-rows-4'
          }`}
        >
          {MONTH_NAMES.en.map((mName) => (
            <div key={mName} className="flex flex-col min-h-0">
              <div
                className="truncate leading-none pb-[1px] mb-[1px] border-b"
                style={{
                  borderColor: calendar.accentColor,
                  fontSize: isLarge ? '7.5px' : '4.5px',
                  fontFamily: calendar.headerFontFamily,
                }}
              >
                {mName}
              </div>
              <div className="grid grid-cols-7 gap-[1px] flex-1">
                {Array.from({ length: 28 }).map((_, idx) => (
                  <span
                    key={idx}
                    className="rounded-[0.5px]"
                    style={{
                      backgroundColor:
                        idx === 13 ? calendar.accentColor : isDark ? 'rgba(245,242,236,0.22)' : 'rgba(20,20,19,0.16)',
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* WEEKLY 7-COLUMN PLANNER */}
      {calendar.layout === 'weekly' && weekSlice && (
        <div className="flex-1 min-h-0 grid grid-cols-7 gap-[2px]">
          {weekSlice.days.map((d, i) => (
            <div
              key={d.dateKey}
              className="flex flex-col p-[2px] border"
              style={{
                borderColor: calendar.gridColor,
                backgroundColor:
                  calendar.shadeWeekends && d.isWeekend
                    ? isDark
                      ? 'rgba(255,255,255,0.04)'
                      : 'rgba(20,20,19,0.035)'
                    : 'transparent',
              }}
            >
              <span
                className="font-mono uppercase leading-none opacity-65"
                style={{ fontSize: isLarge ? '6.5px' : '4px' }}
              >
                {weekSlice.weekdayLabels[i].slice(0, 3)}
              </span>
              <span
                className="font-semibold tabular-nums leading-tight"
                style={{
                  fontSize: isLarge ? '10px' : '6px',
                  color: i === 0 ? calendar.accentColor : calendar.textColor,
                }}
              >
                {d.day}
              </span>
              <div className="flex-1 flex flex-col justify-evenly mt-1">
                {Array.from({ length: isLarge ? 7 : 5 }).map((_, ln) => (
                  <div
                    key={ln}
                    className="border-b opacity-55"
                    style={{ borderColor: calendar.gridColor }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MONTHLY / CUSTOM-NOTES */}
      {(calendar.layout === 'monthly' || calendar.layout === 'custom-notes') && (
        <div className="flex-1 min-h-0 flex gap-[4px]">
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="grid grid-cols-7 mb-[2px]">
              {matrix.shortWeekdayLabels.map((lbl, i) => (
                <div
                  key={i}
                  className="font-mono uppercase opacity-60 leading-none text-center"
                  style={{ fontSize: isLarge ? '7px' : '4.5px' }}
                >
                  {lbl.slice(0, 2)}
                </div>
              ))}
            </div>
            <div
              className="flex-1 min-h-0 grid grid-cols-7"
              style={{
                gridTemplateRows: `repeat(${matrix.weeks.length}, minmax(0, 1fr))`,
                borderTop: calendar.showGridLines ? `0.5px solid ${calendar.gridColor}` : undefined,
                borderLeft: calendar.showGridLines ? `0.5px solid ${calendar.gridColor}` : undefined,
              }}
            >
              {matrix.weeks.flatMap((wk) =>
                wk.days.map((cell) => {
                  const hasImp = doc.importantDates.some(
                    (d) => d.month === cell.month && d.day === cell.day
                  );
                  return (
                    <div
                      key={cell.dateKey}
                      className="flex flex-col justify-between p-[1.5px] overflow-hidden"
                      style={{
                        borderRight: calendar.showGridLines
                          ? `0.5px solid ${calendar.gridColor}`
                          : undefined,
                        borderBottom: calendar.showGridLines
                          ? `0.5px solid ${calendar.gridColor}`
                          : undefined,
                        backgroundColor:
                          calendar.shadeWeekends && cell.isWeekend && cell.inCurrentMonth
                            ? isDark
                              ? 'rgba(255,255,255,0.04)'
                              : 'rgba(20,20,19,0.035)'
                            : 'transparent',
                      }}
                    >
                      {cell.inCurrentMonth && (
                        <span
                          className="tabular-nums leading-none font-semibold"
                          style={{
                            fontSize: isLarge ? '8.5px' : '5px',
                            color: hasImp ? calendar.accentColor : calendar.textColor,
                          }}
                        >
                          {cell.day}
                        </span>
                      )}
                      {isLarge && cell.inCurrentMonth && hasImp && (
                        <span
                          className="truncate leading-none font-medium"
                          style={{ fontSize: '5.5px', color: calendar.accentColor }}
                        >
                          ★ Event
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {calendar.layout === 'custom-notes' && (
            <div
              className="w-[24%] p-[3px] border flex flex-col justify-between"
              style={{ borderColor: calendar.gridColor }}
            >
              <span
                className="font-mono uppercase leading-none"
                style={{ fontSize: isLarge ? '6px' : '4px', color: calendar.accentColor }}
              >
                Notes
              </span>
              <div className="flex-1 flex flex-col justify-evenly mt-1">
                {Array.from({ length: isLarge ? 9 : 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="border-b opacity-60"
                    style={{ borderColor: calendar.gridColor }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const TemplateLiveCardPreview: React.FC<TemplateLiveCardPreviewProps> = ({
  template,
  userPhotoSrc,
  year = 2027,
  size = 'card',
}) => {
  const doc = useMemo(
    () => template.createDocument({ year, userPhotoSrc }),
    [template, year, userPhotoSrc]
  );

  const logical = getLogicalCanvasSize(doc.page.paperSize, doc.page.orientation);
  const isLarge = size === 'modal';

  const textureOverlayStyle: React.CSSProperties =
    doc.page.texture === 'dot-grid'
      ? {
          backgroundImage: 'radial-gradient(rgba(20,20,19,0.16) 0.7px, transparent 0.7px)',
          backgroundSize: '8px 8px',
        }
      : doc.page.texture === 'blueprint'
        ? {
            backgroundImage:
              'linear-gradient(to right, rgba(30,70,110,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,70,110,0.08) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }
        : doc.page.texture === 'botanical-wash'
          ? {
              backgroundImage:
                'radial-gradient(circle at 18% 15%, rgba(47,82,65,0.12), transparent 55%), radial-gradient(circle at 86% 85%, rgba(176,125,59,0.12), transparent 55%)',
            }
          : {};

  return (
    <div
      style={{
        aspectRatio: `${logical.width} / ${logical.height}`,
        backgroundColor: doc.page.backgroundColor,
        ...textureOverlayStyle,
      }}
      className="paper-grain relative w-full overflow-hidden border border-black/10 paper-sheet-shadow select-none"
    >
      {/* Calendar Block Layer */}
      {doc.calendar.visible && (
        <div
          style={{
            position: 'absolute',
            left: `${(doc.calendar.x / logical.width) * 100}%`,
            top: `${(doc.calendar.y / logical.height) * 100}%`,
            width: `${(doc.calendar.width / logical.width) * 100}%`,
            height: `${(doc.calendar.height / logical.height) * 100}%`,
          }}
        >
          <MiniCalendarGridVisual doc={doc} isLarge={isLarge} />
        </div>
      )}

      {/* Editable Layers Rendered Proportionally */}
      {doc.layers.map((layer) => {
        const left = `${(layer.x / logical.width) * 100}%`;
        const top = `${(layer.y / logical.height) * 100}%`;
        const width = `${(layer.width / logical.width) * 100}%`;

        if (layer.type === 'photo') {
          const height = `${(layer.height / logical.height) * 100}%`;
          const radius =
            layer.shape === 'circle'
              ? '9999px'
              : layer.shape === 'arch'
                ? '9999px 9999px 0 0'
                : layer.shape === 'rounded'
                  ? `${Math.max(4, Math.round(layer.cornerRadius * (isLarge ? 0.6 : 0.35)))}px`
                  : '0px';

          return (
            <div
              key={layer.id}
              style={{
                position: 'absolute',
                left,
                top,
                width,
                height,
                transform: layer.angle ? `rotate(${layer.angle}deg)` : undefined,
                opacity: layer.opacity,
                borderRadius: radius,
                border:
                  layer.borderWidth > 0
                    ? `${Math.max(1, Math.round(layer.borderWidth * (isLarge ? 0.45 : 0.25)))}px solid ${layer.borderColor}`
                    : undefined,
                overflow: 'hidden',
              }}
            >
              <img
                src={layer.src}
                alt={layer.name}
                loading="lazy"
                className="w-full h-full object-cover"
                style={{
                  filter: PHOTO_FILTERS[layer.filter]?.cssFilter ?? 'none',
                }}
              />
            </div>
          );
        }

        if (layer.type === 'text') {
          const scaleFactor = isLarge ? 0.54 : 0.26;
          return (
            <div
              key={layer.id}
              style={{
                position: 'absolute',
                left,
                top,
                width,
                fontFamily: layer.fontFamily,
                fontSize: `${Math.max(5.5, layer.fontSize * scaleFactor)}px`,
                fontWeight: layer.fontWeight,
                fontStyle: layer.fontStyle,
                color: layer.fill,
                textAlign: layer.textAlign,
                lineHeight: layer.lineHeight,
                letterSpacing: `${layer.letterSpacing * 0.008}em`,
                opacity: layer.opacity,
                whiteSpace: 'pre-line',
              }}
            >
              {layer.text}
            </div>
          );
        }

        const height = `${(layer.height / logical.height) * 100}%`;
        return (
          <div
            key={layer.id}
            style={{
              position: 'absolute',
              left,
              top,
              width,
              height,
              transform: layer.angle ? `rotate(${layer.angle}deg)` : undefined,
              opacity: layer.opacity,
            }}
          >
            <DecorSvgMini layer={layer} />
          </div>
        );
      })}
    </div>
  );
};
