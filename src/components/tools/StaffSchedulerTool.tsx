import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { loadStaffData, saveStaffData } from '../../lib/storage/calendarStorage';
import { triggerFileDownload } from '../../lib/export/icsExporter';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

interface StaffMember {
  id: string;
  name: string;
  role: string;
  shifts: Record<string, string>;
}

interface StaffScheduleState {
  title: string;
  weekLabel: string;
  members: StaffMember[];
}

const DEFAULT_STAFF_STATE: StaffScheduleState = {
  title: 'Weekly Team Roster',
  weekLabel: 'Week of Dec 14, 2026',
  members: [
    {
      id: 'st-1',
      name: 'Elena Morales',
      role: 'Lead Barista',
      shifts: {
        Mon: '7am-3pm',
        Tue: '7am-3pm',
        Wed: '7am-3pm',
        Thu: 'OFF',
        Fri: '8am-4pm',
        Sat: '8am-4pm',
        Sun: 'OFF',
      },
    },
    {
      id: 'st-2',
      name: 'Marcus Chen',
      role: 'Studio Coordinator',
      shifts: {
        Mon: '9am-5pm',
        Tue: '9am-5pm',
        Wed: '9am-5pm',
        Thu: '9am-5pm',
        Fri: '9am-5pm',
        Sat: 'OFF',
        Sun: 'OFF',
      },
    },
    {
      id: 'st-3',
      name: 'Priya Nair',
      role: 'Afternoon Shift',
      shifts: {
        Mon: '12pm-8pm',
        Tue: 'OFF',
        Wed: '12pm-8pm',
        Thu: '12pm-8pm',
        Fri: '12pm-8pm',
        Sat: '10am-6pm',
        Sun: '10am-4pm',
      },
    },
  ],
};

/** Parse flexible shift strings like "9am-5pm", "8:30-16:30", "12p-8:30p" into decimal hours */
function parseShiftHours(raw: string): number {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned === 'off' || cleaned === '-') return 0;
  const parts = cleaned.split(/\s*(?:-|to|–)\s*/);
  if (parts.length !== 2) return 0;

  const toMinutes = (tok: string): number | null => {
    const m = tok.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?$/);
    if (!m) return null;
    let hr = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    const meridiem = m[3];
    if (meridiem === 'pm' || meridiem === 'p') {
      if (hr < 12) hr += 12;
    } else if (meridiem === 'am' || meridiem === 'a') {
      if (hr === 12) hr = 0;
    }
    if (hr > 24 || min > 59) return null;
    return hr * 60 + min;
  };

  const start = toMinutes(parts[0]);
  const end = toMinutes(parts[1]);
  if (start === null || end === null) return 0;
  let diff = end - start;
  if (diff <= 0) diff += 24 * 60; // overnight shift
  return Math.round((diff / 60) * 100) / 100;
}

export const StaffSchedulerTool: React.FC = () => {
  const [state, setState] = useState<StaffScheduleState>(DEFAULT_STAFF_STATE);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');

  useEffect(() => {
    setState(loadStaffData<StaffScheduleState>(DEFAULT_STAFF_STATE));
  }, []);

  const updateState = (next: StaffScheduleState) => {
    setState(next);
    saveStaffData(next);
  };

  const dayTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const d of DAYS) {
      totals[d] = state.members.reduce(
        (sum, m) => sum + parseShiftHours(m.shifts[d] ?? ''),
        0
      );
    }
    return totals;
  }, [state.members]);

  const grandTotal = useMemo(
    () => Object.values(dayTotals).reduce((a, b) => a + b, 0),
    [dayTotals]
  );

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    updateState({
      ...state,
      members: [
        ...state.members,
        {
          id: `st-${Date.now()}`,
          name: newName.trim(),
          role: newRole.trim() || 'Team Member',
          shifts: { Mon: '9am-5pm', Tue: '9am-5pm', Wed: '9am-5pm', Thu: '9am-5pm', Fri: '9am-5pm', Sat: 'OFF', Sun: 'OFF' },
        },
      ],
    });
    setNewName('');
    setNewRole('');
  };

  const handleShiftEdit = (memberId: string, day: string, val: string) => {
    updateState({
      ...state,
      members: state.members.map((m) =>
        m.id === memberId ? { ...m, shifts: { ...m.shifts, [day]: val } } : m
      ),
    });
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Role', ...DAYS, 'Total Hours'];
    const rows = state.members.map((m) => {
      const hrs = DAYS.reduce((s, d) => s + parseShiftHours(m.shifts[d] ?? ''), 0);
      return [m.name, m.role, ...DAYS.map((d) => m.shifts[d] ?? ''), String(hrs)];
    });
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    triggerFileDownload(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      'daypress-staff-schedule.csv'
    );
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <input
            type="text"
            value={state.title}
            onChange={(e) => updateState({ ...state, title: e.target.value })}
            aria-label="Schedule title"
            className="w-full sm:w-auto rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3 py-2 font-serif text-lg sm:text-xl text-[#141413]"
          />
          <input
            type="text"
            value={state.weekLabel}
            onChange={(e) => updateState({ ...state, weekLabel: e.target.value })}
            aria-label="Week label"
            className="w-full sm:w-auto rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3 py-2 font-mono text-xs text-[#57534E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateState(DEFAULT_STAFF_STATE)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#DFD9CE] text-xs font-medium text-[#57534E] hover:text-[#141413] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#141413] text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Roster</span>
          </button>
        </div>
      </div>

      {/* Printable Roster Sheet */}
      <div className="print-full bg-white rounded-2xl border border-[#DED8CE] paper-sheet-shadow p-4 sm:p-7 overflow-x-auto">
        <div className="flex items-baseline justify-between pb-3 mb-4 border-b-2 border-[#141413]">
          <div>
            <h2 className="font-serif text-3xl text-[#141413]">{state.title}</h2>
            <p className="font-mono text-xs text-[#C83E2B] mt-0.5">{state.weekLabel}</p>
          </div>
          <div className="font-mono text-xs text-[#57534E] tabular-nums">
            Total Coverage: <strong className="text-[#141413]">{grandTotal} hrs</strong>
          </div>
        </div>

        <table className="w-full border-collapse min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-[#141413] bg-[#FAF8F4]">
              <th className="text-left py-2.5 px-3 font-mono text-[10.5px] uppercase tracking-wider text-[#57534E] w-48">
                Team Member
              </th>
              {DAYS.map((d) => (
                <th
                  key={d}
                  className="text-left py-2.5 px-2.5 font-mono text-[10.5px] uppercase tracking-wider text-[#57534E]"
                >
                  {d}
                </th>
              ))}
              <th className="text-right py-2.5 px-3 font-mono text-[10.5px] uppercase tracking-wider text-[#57534E] w-24">
                Hours
              </th>
              <th className="no-print w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE7DF]">
            {state.members.map((member) => {
              const memberHours = DAYS.reduce(
                (s, d) => s + parseShiftHours(member.shifts[d] ?? ''),
                0
              );
              const isOvertime = memberHours > 40;
              return (
                <tr key={member.id} className="hover:bg-[#FAF8F4]/60">
                  <td className="py-2.5 px-3 align-middle">
                    <div className="font-semibold text-[#141413]">{member.name}</div>
                    <div className="text-[11px] text-[#78716C]">{member.role}</div>
                  </td>
                  {DAYS.map((d) => {
                    const val = member.shifts[d] ?? '';
                    const hrs = parseShiftHours(val);
                    const isOff = val.trim().toUpperCase() === 'OFF' || !val.trim();
                    return (
                      <td key={d} className="p-1.5 align-middle">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) => handleShiftEdit(member.id, d, e.target.value)}
                          placeholder="9am-5pm"
                          className={`w-full rounded-lg border px-2 py-1.5 text-xs font-mono transition-colors focus:outline-none focus:border-[#C83E2B] ${
                            isOff
                              ? 'border-[#EFECE4] bg-[#FAF8F4] text-[#9A948A]'
                              : 'border-[#DFD9CE] bg-white text-[#141413]'
                          }`}
                        />
                        {hrs > 0 && (
                          <div className="text-[9.5px] font-mono text-[#8C867C] pl-1 mt-0.5 tabular-nums">
                            {hrs}h
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-3 text-right align-middle font-mono tabular-nums">
                    <span
                      className={`font-semibold ${
                        isOvertime ? 'text-[#C83E2B]' : 'text-[#141413]'
                      }`}
                    >
                      {memberHours}h
                    </span>
                    {isOvertime && (
                      <div className="text-[9px] uppercase text-[#C83E2B]">OT</div>
                    )}
                  </td>
                  <td className="no-print py-2 px-1 text-center align-middle">
                    <button
                      type="button"
                      onClick={() =>
                        updateState({
                          ...state,
                          members: state.members.filter((m) => m.id !== member.id),
                        })
                      }
                      aria-label={`Remove ${member.name}`}
                      className="text-[#9A948A] hover:text-[#C83E2B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[#141413] bg-[#FAF8F4] font-mono text-xs tabular-nums">
              <td className="py-3 px-3 font-semibold text-[#141413]">Daily Totals</td>
              {DAYS.map((d) => (
                <td key={d} className="py-3 px-2.5 font-semibold text-[#141413]">
                  {dayTotals[d]}h
                </td>
              ))}
              <td className="py-3 px-3 text-right font-bold text-[#C83E2B]">{grandTotal}h</td>
              <td className="no-print" />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Add Team Member Bar */}
      <form
        onSubmit={handleAddMember}
        className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-4 flex flex-wrap items-center gap-3"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New employee name..."
          className="flex-1 min-w-[180px] rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3.5 py-2 text-xs text-[#141413]"
        />
        <input
          type="text"
          value={newRole}
          onChange={(e) => setNewRole(e.target.value)}
          placeholder="Role (optional)"
          className="w-48 rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3.5 py-2 text-xs text-[#141413]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#141413] hover:bg-[#C83E2B] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Staff Member</span>
        </button>
      </form>
    </div>
  );
};
