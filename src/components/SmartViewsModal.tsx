import React, { useMemo, useState } from "react";
import { Filter, Plus, Trash2, X } from "lucide-react";
import type { Note, SmartView, SmartViewRule } from "../types";

export function evaluateSmartView(view: SmartView, notes: Note[]): Note[] {
  const now = Date.now();
  return notes.filter((note) => {
    if (note.deletedAt || note.archived) return false;
    if (!view.rules || view.rules.length === 0) return true;

    const results = view.rules.map((rule) => {
      const val = (rule.value || "").trim().toLowerCase();
      switch (rule.field) {
        case "tag":
          return !val || note.tags.some((t) => t.toLowerCase().includes(val));
        case "notTag":
          return !val || !note.tags.some((t) => t.toLowerCase().includes(val));
        case "folder":
          return !val || note.category.toLowerCase() === val;
        case "pinned":
          return note.pinned === (val !== "false");
        case "encrypted":
          return note.isEncrypted === (val !== "false");
        case "hasDue":
          return Boolean(note.dueAt) === (val !== "false");
        case "hasMedia":
          return note.attachments.length > 0 === (val !== "false");
        case "status":
          return !val || (note.boardStatus || "todo").toLowerCase() === val;
        case "contextTag":
          return (
            !val ||
            (note.contextTags ?? []).some((t) => t.toLowerCase().includes(val))
          );
        case "updatedWithinDays": {
          const days = Math.max(1, Number(rule.value) || 7);
          return now - note.updatedAt <= days * 24 * 60 * 60 * 1000;
        }
        case "dateRange": {
          const [startStr = "", endStr = ""] = (rule.value || "")
            .split("..")
            .map((s) => s.trim());
          const startMs = startStr ? Date.parse(startStr) : NaN;
          const endMs = endStr ? Date.parse(endStr) + 86400000 - 1 : NaN;
          if (Number.isFinite(startMs) && note.updatedAt < startMs)
            return false;
          if (Number.isFinite(endMs) && note.updatedAt > endMs) return false;
          return true;
        }
        case "textRegex": {
          const rawPattern = (rule.value || "").trim();
          if (!rawPattern) return true;
          // Reject excessively long or nested-quantifier patterns to prevent catastrophic backtracking
          if (
            rawPattern.length > 80 ||
            /\([^)]*[+*][^)]*\)[+*]/.test(rawPattern)
          )
            return false;
          try {
            const re = new RegExp(rawPattern, "i");
            return re.test(note.title) || re.test(note.content);
          } catch {
            return false;
          }
        }
        case "textContains":
          return (
            !val ||
            note.title.toLowerCase().includes(val) ||
            note.content.toLowerCase().includes(val)
          );
        default:
          return true;
      }
    });

    return view.matchMode === "any"
      ? results.some(Boolean)
      : results.every(Boolean);
  });
}

const RULE_FIELDS: Array<{
  value: SmartViewRule["field"];
  label: string;
  placeholder: string;
}> = [
  { value: "tag", label: "Has tag", placeholder: "e.g. work" },
  { value: "notTag", label: "Exclude tag", placeholder: "e.g. archive" },
  { value: "folder", label: "In folder", placeholder: "e.g. Studio" },
  { value: "contextTag", label: "Context tag", placeholder: "e.g. @desk" },
  {
    value: "status",
    label: "Board status",
    placeholder: "todo / in_progress / done",
  },
  {
    value: "updatedWithinDays",
    label: "Updated within (days)",
    placeholder: "7",
  },
  {
    value: "dateRange",
    label: "Date range (YYYY-MM-DD..YYYY-MM-DD)",
    placeholder: "2026-12-01..2026-12-31",
  },
  { value: "textContains", label: "Text contains", placeholder: "keyword" },
  {
    value: "textRegex",
    label: "Regex match (safe)",
    placeholder: "e.g. #flashcard|TODO",
  },
  { value: "pinned", label: "Is pinned", placeholder: "true / false" },
  { value: "encrypted", label: "Is encrypted", placeholder: "true / false" },
  { value: "hasDue", label: "Has due date", placeholder: "true / false" },
  { value: "hasMedia", label: "Has media", placeholder: "true / false" },
];

const VIEW_COLORS = [
  "#E5A235",
  "#5EA37A",
  "#4F86E8",
  "#E06C75",
  "#9B7BF7",
  "#2BB0A6",
];

interface SmartViewsModalProps {
  open: boolean;
  onClose: () => void;
  smartViews: SmartView[];
  notes: Note[];
  folders: string[];
  isDark: boolean;
  onSaveSmartViews: (next: SmartView[]) => void;
}

export const SmartViewsModal: React.FC<SmartViewsModalProps> = ({
  open,
  onClose,
  smartViews,
  notes,
  folders,
  isDark,
  onSaveSmartViews,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [colorHex, setColorHex] = useState(VIEW_COLORS[0]);
  const [matchMode, setMatchMode] = useState<"all" | "any">("all");
  const [pinnedChip, setPinnedChip] = useState(true);
  const [rules, setRules] = useState<SmartViewRule[]>([
    { id: `sr-${Date.now()}`, field: "updatedWithinDays", value: "7" },
  ]);

  const draftView: SmartView = useMemo(
    () => ({
      id: editingId ?? "draft",
      name: name || "Preview",
      colorHex,
      matchMode,
      rules,
      pinnedChip,
      createdAt: Date.now(),
    }),
    [editingId, name, colorHex, matchMode, rules, pinnedChip],
  );

  const previewCount = useMemo(
    () => evaluateSmartView(draftView, notes).length,
    [draftView, notes],
  );

  if (!open) return null;

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setColorHex(VIEW_COLORS[smartViews.length % VIEW_COLORS.length]);
    setMatchMode("all");
    setPinnedChip(true);
    setRules([{ id: `sr-${Date.now()}`, field: "tag", value: "" }]);
  };

  const handleEdit = (view: SmartView) => {
    setEditingId(view.id);
    setName(view.name);
    setColorHex(view.colorHex);
    setMatchMode(view.matchMode);
    setPinnedChip(Boolean(view.pinnedChip));
    setRules(
      view.rules.length > 0
        ? view.rules
        : [{ id: `sr-${Date.now()}`, field: "tag", value: "" }],
    );
  };

  const handleSave = () => {
    const cleanName = name.trim();
    if (!cleanName) return;
    if (editingId) {
      onSaveSmartViews(
        smartViews.map((v) =>
          v.id === editingId
            ? { ...v, name: cleanName, colorHex, matchMode, rules, pinnedChip }
            : v,
        ),
      );
    } else {
      const created: SmartView = {
        id: `sv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        colorHex,
        matchMode,
        rules,
        pinnedChip,
        createdAt: Date.now(),
      };
      onSaveSmartViews([...smartViews, created]);
    }
    resetForm();
  };

  const handleDelete = (id: string) => {
    onSaveSmartViews(smartViews.filter((v) => v.id !== id));
    if (editingId === id) resetForm();
  };

  const surface = isDark
    ? "bg-[#12151B] border-white/10 text-neutral-100"
    : "bg-white border-black/10 text-neutral-900";
  const inputCls = isDark
    ? "bg-[#0B0D10] border-white/10 text-neutral-100 placeholder:text-neutral-600"
    : "bg-[#F8F6F1] border-black/10 text-neutral-900 placeholder:text-neutral-400";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden ${surface}`}
      >
        <div
          className={`flex items-center justify-between px-5 py-3.5 border-b ${isDark ? "border-white/10" : "border-black/10"}`}
        >
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Smart Query Views</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg opacity-65 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-5 gap-5 max-h-[75vh] overflow-y-auto">
          {/* Existing Views */}
          <div className="md:col-span-2 space-y-2">
            <div className="text-[11px] font-medium opacity-60 uppercase tracking-wider">
              Saved Views
            </div>
            {smartViews.length === 0 ? (
              <p className="text-xs opacity-55 py-2">
                No saved smart views yet. Build your first dynamic folder on the
                right.
              </p>
            ) : (
              smartViews.map((sv) => {
                const count = evaluateSmartView(sv, notes).length;
                return (
                  <div
                    key={sv.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                      editingId === sv.id
                        ? "border-amber-500/60 bg-amber-500/10"
                        : isDark
                          ? "border-white/10 bg-white/[0.02]"
                          : "border-black/10 bg-black/[0.02]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleEdit(sv)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sv.colorHex }}
                      />
                      <span className="text-xs font-medium truncate">
                        {sv.name}
                      </span>
                    </button>
                    <span className="text-[11px] opacity-60 tabular-nums">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(sv.id)}
                      className="opacity-50 hover:opacity-100 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Builder Form */}
          <div className="md:col-span-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-medium opacity-60 uppercase tracking-wider">
                {editingId ? "Edit Query" : "New Query"}
              </div>
              <span className="text-xs font-medium text-amber-500 tabular-nums">
                {previewCount}{" "}
                {previewCount === 1 ? "note matches" : "notes match"}
              </span>
            </div>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="View name (e.g. Active @desk Sprint)"
              className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${inputCls}`}
            />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {VIEW_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColorHex(hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-4 h-4 rounded-full ${colorHex === hex ? "ring-2 ring-white scale-110" : "opacity-70"}`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1 text-[11px]">
                <span className="opacity-60">Match</span>
                <button
                  type="button"
                  onClick={() => setMatchMode("all")}
                  className={`px-2 py-0.5 rounded-md font-medium ${matchMode === "all" ? "bg-amber-500/20 text-amber-500" : "opacity-60"}`}
                >
                  ALL (AND)
                </button>
                <button
                  type="button"
                  onClick={() => setMatchMode("any")}
                  className={`px-2 py-0.5 rounded-md font-medium ${matchMode === "any" ? "bg-amber-500/20 text-amber-500" : "opacity-60"}`}
                >
                  ANY (OR)
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-[11px] opacity-80 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pinnedChip}
                onChange={(e) => setPinnedChip(e.target.checked)}
                className="rounded accent-amber-500"
              />
              <span>
                Pin as quick-filter chip in the main workspace toolbar
              </span>
            </label>

            <div className="space-y-2">
              {rules.map((r) => {
                const meta = RULE_FIELDS.find((f) => f.value === r.field);
                return (
                  <div key={r.id} className="flex items-center gap-2">
                    <select
                      value={r.field}
                      onChange={(e) =>
                        setRules((prev) =>
                          prev.map((item) =>
                            item.id === r.id
                              ? {
                                  ...item,
                                  field: e.target
                                    .value as SmartViewRule["field"],
                                  value: "",
                                }
                              : item,
                          ),
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs outline-none ${inputCls}`}
                    >
                      {RULE_FIELDS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>

                    {r.field === "folder" ? (
                      <select
                        value={r.value}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item) =>
                              item.id === r.id
                                ? { ...item, value: e.target.value }
                                : item,
                            ),
                          )
                        }
                        className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs outline-none ${inputCls}`}
                      >
                        <option value="">Any folder</option>
                        {folders.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    ) : ["pinned", "encrypted", "hasDue", "hasMedia"].includes(
                        r.field,
                      ) ? (
                      <select
                        value={r.value || "true"}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item) =>
                              item.id === r.id
                                ? { ...item, value: e.target.value }
                                : item,
                            ),
                          )
                        }
                        className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs outline-none ${inputCls}`}
                      >
                        <option value="true">True</option>
                        <option value="false">False</option>
                      </select>
                    ) : (
                      <input
                        value={r.value}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item) =>
                              item.id === r.id
                                ? { ...item, value: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder={meta?.placeholder ?? "value"}
                        className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs outline-none ${inputCls}`}
                      />
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setRules((prev) =>
                          prev.filter((item) => item.id !== r.id),
                        )
                      }
                      className="p-1 opacity-55 hover:opacity-100 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() =>
                  setRules((prev) => [
                    ...prev,
                    {
                      id: `sr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                      field: "tag",
                      value: "",
                    },
                  ])
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium ${isDark ? "bg-white/5 hover:bg-white/10" : "bg-black/5 hover:bg-black/10"}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add rule</span>
              </button>

              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-3 py-1.5 rounded-lg text-xs opacity-70 hover:opacity-100"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!name.trim()}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-neutral-950 text-xs font-semibold disabled:opacity-40"
                >
                  {editingId ? "Update View" : "Save Smart View"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
