import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  FileDown,
  Film,
  Printer,
  Search,
} from 'lucide-react';
import {
  CAMERA_MOVEMENTS,
  SHOT_TYPES,
  type Project,
  type Scene,
  type Shot,
} from '../../types';
import { formatDuration, formatSceneSlugline } from '../../utils/projectHelpers';

interface ShotListRow {
  scene: Scene;
  shot: Shot;
  sortOrder: number;
}

type SortKey =
  | 'order'
  | 'scene'
  | 'type'
  | 'angle'
  | 'lens'
  | 'movement'
  | 'duration'
  | 'description'
  | 'characters'
  | 'props'
  | 'audio';

interface ShotListViewProps {
  project: Project;
  onOpenPdfModal: () => void;
  onJumpToStoryboard: (sceneId: string, shotId: string) => void;
}

function parseLensMm(lens: string): number {
  const m = /(\d+(?:\.\d+)?)/.exec(lens);
  return m?.[1] ? Number.parseFloat(m[1]) : Number.MAX_SAFE_INTEGER;
}

export function ShotListView({
  project,
  onOpenPdfModal,
  onJumpToStoryboard,
}: ShotListViewProps) {
  const [search, setSearch] = useState('');
  const [sceneFilter, setSceneFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [movementFilter, setMovementFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('order');
  const [sortAsc, setSortAsc] = useState(true);

  const allRows = useMemo<ShotListRow[]>(() => {
    const rows: ShotListRow[] = [];
    let order = 0;
    for (const scene of project.scenes) {
      for (const shot of scene.shots) {
        rows.push({ scene, shot, sortOrder: order++ });
      }
    }
    return rows;
  }, [project.scenes]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allRows.filter(({ scene, shot }) => {
      if (sceneFilter !== 'all' && scene.id !== sceneFilter) return false;
      if (typeFilter !== 'all' && shot.shotType !== typeFilter) return false;
      if (movementFilter !== 'all' && shot.movement !== movementFilter) return false;
      if (!q) return true;
      const haystack = [
        `${scene.number}.${shot.number}`,
        scene.heading,
        scene.location,
        shot.shotType,
        shot.angle,
        shot.lens,
        shot.movement,
        shot.action,
        shot.dialogue,
        shot.sound,
        shot.notes,
        scene.characters.join(' '),
        scene.props.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'order':
          cmp = a.sortOrder - b.sortOrder;
          break;
        case 'scene':
          cmp = a.scene.number - b.scene.number || a.shot.number - b.shot.number;
          break;
        case 'type':
          cmp = a.shot.shotType.localeCompare(b.shot.shotType);
          break;
        case 'angle':
          cmp = a.shot.angle.localeCompare(b.shot.angle);
          break;
        case 'lens':
          cmp =
            parseLensMm(a.shot.lens) - parseLensMm(b.shot.lens) ||
            a.shot.lens.localeCompare(b.shot.lens);
          break;
        case 'movement':
          cmp = a.shot.movement.localeCompare(b.shot.movement);
          break;
        case 'duration':
          cmp = a.shot.duration - b.shot.duration;
          break;
        case 'description':
          cmp = a.shot.action.localeCompare(b.shot.action);
          break;
        case 'characters':
          cmp = a.scene.characters.join(', ').localeCompare(b.scene.characters.join(', '));
          break;
        case 'props':
          cmp = a.scene.props.join(', ').localeCompare(b.scene.props.join(', '));
          break;
        case 'audio':
          cmp = a.shot.sound.localeCompare(b.shot.sound);
          break;
      }
      return sortAsc ? cmp : -cmp;
    });

    return sorted;
  }, [allRows, search, sceneFilter, typeFilter, movementFilter, sortKey, sortAsc]);

  const totalDuration = useMemo(
    () => filteredRows.reduce((sum, r) => sum + (Number(r.shot.duration) || 0), 0),
    [filteredRows],
  );

  const handleSortClick = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const renderSortHeader = (key: SortKey, label: string) => {
    const active = sortKey === key;
    return (
      <button
        type="button"
        onClick={() => handleSortClick(key)}
        aria-label={`Sort by ${label}`}
        className={`inline-flex items-center gap-1 transition-colors ${
          active ? 'text-[#d4a259]' : 'text-[#8f96a3] hover:text-[#ededf0]'
        }`}
      >
        <span>{label}</span>
        {active ? (
          sortAsc ? (
            <ArrowUp className="w-3 h-3" />
          ) : (
            <ArrowDown className="w-3 h-3" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 opacity-60" />
        )}
      </button>
    );
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0a0a0c]">
      {/* Visible Search, Filter, Print, and Export PDF Controls Bar */}
      <div className="px-4 py-2.5 bg-[#0e1014] border-b border-[#1e212a] flex flex-wrap items-center justify-between gap-2.5 no-print shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8f96a3] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search shots, action, characters…"
              aria-label="Search shot list"
              className="pl-8 pr-3 py-1.5 text-xs bg-[#0a0b0e] border border-[#2a2e3a] rounded text-[#ededf0] placeholder:text-[#6b7280] focus:border-[#d4a259] focus:outline-none w-56"
            />
          </div>

          <select
            value={sceneFilter}
            onChange={(e) => setSceneFilter(e.target.value)}
            aria-label="Filter by scene"
            className="px-2.5 py-1.5 text-xs bg-[#0a0b0e] border border-[#2a2e3a] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
          >
            <option value="all">All Scenes</option>
            {project.scenes.map((sc) => (
              <option key={sc.id} value={sc.id}>
                Scene {sc.number}: {sc.heading}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by shot type"
            className="px-2.5 py-1.5 text-xs bg-[#0a0b0e] border border-[#2a2e3a] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
          >
            <option value="all">All Shot Types</option>
            {SHOT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={movementFilter}
            onChange={(e) => setMovementFilter(e.target.value)}
            aria-label="Filter by camera movement"
            className="px-2.5 py-1.5 text-xs bg-[#0a0b0e] border border-[#2a2e3a] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
          >
            <option value="all">All Movements</option>
            {CAMERA_MOVEMENTS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono text-[#9ca3af] mr-1">
            {filteredRows.length} {filteredRows.length === 1 ? 'shot' : 'shots'} ·{' '}
            {formatDuration(totalDuration)}
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#181b23] hover:bg-[#222631] border border-[#2d313e] text-[#ededf0] rounded"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={onOpenPdfModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Print Header */}
      <div className="hidden print-only px-4 py-3 border-b border-gray-300">
        <h1 className="text-lg font-bold">{project.title} — Shot List</h1>
        <p className="text-xs text-gray-600">
          {project.director ? `Director: ${project.director} · ` : ''}
          Aspect Ratio: {project.aspectRatio} · {filteredRows.length} shots ·{' '}
          {formatDuration(totalDuration)}
        </p>
      </div>

      {/* Derived Read-Only Table (All 11 Columns Sortable) */}
      <div className="flex-1 overflow-auto p-4">
        {allRows.length === 0 ? (
          <div className="border border-dashed border-[#262a36] bg-[#0e1014] rounded-md py-16 px-6 text-center max-w-md mx-auto mt-8 space-y-2">
            <Film className="w-6 h-6 text-[#565d6d] mx-auto" />
            <h3 className="text-sm font-semibold text-[#ededf0]">No shots in storyboard</h3>
            <p className="text-xs text-[#8f96a3]">
              The shot list automatically reflects shots created in your Storyboard workspace.
            </p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="border border-dashed border-[#262a36] bg-[#0e1014] rounded-md py-14 px-6 text-center max-w-md mx-auto mt-8 space-y-2.5">
            <p className="text-xs text-[#9ca3af]">No shots match your current search or filters.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSceneFilter('all');
                setTypeFilter('all');
                setMovementFilter('all');
              }}
              className="px-3 py-1.5 text-xs font-medium bg-[#1a1d25] hover:bg-[#242834] border border-[#2c303e] text-[#ededf0] rounded"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="border border-[#20232c] rounded-md overflow-x-auto bg-[#0e1014]">
            <table className="w-full text-left border-collapse text-xs print-table">
              <thead>
                <tr className="bg-[#14171e] border-b border-[#242834] text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {renderSortHeader('order', 'Shot')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {renderSortHeader('scene', 'Scene')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {renderSortHeader('type', 'Type')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {renderSortHeader('angle', 'Angle')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {renderSortHeader('lens', 'Lens')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {renderSortHeader('movement', 'Movement')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {renderSortHeader('duration', 'Dur')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold min-w-[200px]">
                    {renderSortHeader('description', 'Description')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold min-w-[120px]">
                    {renderSortHeader('characters', 'Characters')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold min-w-[120px]">
                    {renderSortHeader('props', 'Props')}
                  </th>
                  <th className="py-2.5 px-3 font-semibold min-w-[150px]">
                    {renderSortHeader('audio', 'Audio')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b1e27]">
                {filteredRows.map(({ scene, shot }) => (
                  <tr
                    key={shot.id}
                    onClick={() => onJumpToStoryboard(scene.id, shot.id)}
                    title="Click to inspect shot in Storyboard"
                    className="hover:bg-[#161922] transition-colors cursor-pointer align-top"
                  >
                    <td className="py-2 px-3 font-mono font-semibold text-[#d4a259] whitespace-nowrap">
                      {scene.number}.{shot.number}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="font-medium text-[#ededf0]">
                        SC {scene.number}: {scene.heading}
                      </div>
                      <div className="text-[10px] font-mono text-[#7c8494]">
                        {formatSceneSlugline(scene)}
                      </div>
                    </td>
                    <td className="py-2 px-3 text-[#cbd5e1] whitespace-nowrap">
                      {shot.shotType}
                    </td>
                    <td className="py-2 px-3 text-[#9ca3af] whitespace-nowrap">
                      {shot.angle}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#9ca3af] whitespace-nowrap">
                      {shot.lens || '—'}
                    </td>
                    <td className="py-2 px-3 text-[#9ca3af] whitespace-nowrap">
                      {shot.movement}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#cbd5e1] whitespace-nowrap">
                      {shot.duration}s
                    </td>
                    <td className="py-2 px-3 text-[#cbd5e1] leading-snug">
                      {shot.action || <span className="text-[#525866]">—</span>}
                    </td>
                    <td className="py-2 px-3 text-[#9ca3af]">
                      {scene.characters.length > 0 ? scene.characters.join(', ') : '—'}
                    </td>
                    <td className="py-2 px-3 text-[#9ca3af]">
                      {scene.props.length > 0 ? scene.props.join(', ') : '—'}
                    </td>
                    <td className="py-2 px-3 text-[#9ca3af] leading-snug">
                      {shot.sound || <span className="text-[#525866]">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
