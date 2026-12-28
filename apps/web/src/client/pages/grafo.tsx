import { Component, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useReducedMotion } from 'motion/react';
import type {
  GraphCanvas as GraphCanvasType,
  GraphCanvasRef,
  NodePositionArgs,
  Sphere as GraphSphere,
  Label as GraphLabel,
  Theme,
} from 'reagraph';
import {
  Box,
  BrainCircuit,
  Check,
  ChevronDown,
  SlidersHorizontal,
  ChevronRight,
  ExternalLink,
  Layers3,
  Network,
  PanelLeft,
  RefreshCw,
  Square,
  X,
} from '@/components/ui/icons';
import { AnimatedPage } from '../components/motion/animated-page';
import { GraphServerSearch } from '../components/graph-server-search';
import { GraphIndexDeferredState, GraphIndexStatusBadge } from '../components/graph-index-feedback';
import { Button } from '../components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '../components/ui/sheet';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { FetchError } from '../components/ui/fetch-error';
import { Spinner } from '../components/ui/spinner';
import {
  ALL_GRAPH_NODE_TYPES,
  buildGraphInsights,
  buildSigmaGraphModel,
  graphDescriptionText,
  filterGraphData,
  resolveGraphPalette,
  toOpaqueGraphColor,
  resolveNodeRadiusBounds,
  type GraphEdge,
  type GraphNode,
  type GraphNodeType,
  type GraphPalette,
  type GraphResp,
  type SigmaGraphModel,
} from '../lib/graph-model';
import { graphFocusFromSearch, nodePath } from '../lib/graph-node-path';
import { communitySelectionId } from '../lib/graph-community-model';
import { graphIndexState, isGraphIndexDeferred } from '../lib/graph-loading';
import {
  DEFAULT_GRAPH_MODE,
  GRAPH_3D_INIT_TIMEOUT_MS,
  resolveGraphRenderProfile,
  scheduleGraph3DInitializationFallback,
  type GraphMode,
} from '../lib/graph-renderer';
import { KnowledgeGraphCanvas as BrainGraph2DCanvas } from '../components/graph/knowledge-graph-canvas';
import { GraphViewportControls } from '../components/graph/graph-canvas-controls';
import { useFetch } from '../lib/hooks';
import { useI18n, type TranslateFn } from '../lib/i18n';
import { useIsCoarsePointer, useMediaQuery } from '../lib/use-media-query';
import { useGraphIndexPolling } from '../lib/use-graph-index-polling';
import { useTheme } from '../lib/theme-provider';
import { cn } from '../lib/utils';
import type { GraphIndexStatus } from '../../shared/graph-index';

export {
  ALL_GRAPH_NODE_TYPES,
  EDGE_COLORS,
  NODE_COLORS,
  buildGraphCommunities,
  buildGraphInsights,
  buildGraphLayout,
  buildSigmaGraphModel,
  filterGraphData,
  nodePath,
  resolveGraphPalette,
  toOpaqueGraphColor,
  resolveGraphViewBox,
  resolveNodeRadiusBounds,
} from '../lib/graph-model';
export type { GraphResp } from '../lib/graph-model';
import {
  buildVoxenTheme,
  createGraph3DNodeRenderer,
  graph3DScale,
} from '../lib/graph-3d-presentation';

type GraphCanvasComponent = typeof GraphCanvasType;
interface ReagraphModule {
  GraphCanvas: GraphCanvasComponent;
  darkTheme: Theme;
  Sphere: typeof GraphSphere;
  Label: typeof GraphLabel;
}
const EMPTY_REAGRAPH_NODES: SigmaGraphModel['reagraphNodes'] = [];
const EMPTY_REAGRAPH_EDGES: SigmaGraphModel['reagraphEdges'] = [];
const GRAPH_GL_OPTIONS = {
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance' as const,
};
let reagraphModulePromise: Promise<ReagraphModule> | null = null;
let cachedWebGLSupport: boolean | null = null;

function loadReagraph(): Promise<ReagraphModule> {
  reagraphModulePromise ??= import('reagraph');
  return reagraphModulePromise;
}

class GraphRendererBoundary extends Component<
  { children: React.ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(): void {
    this.props.onFailure();
  }

  override render(): React.ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

function latestGraphIndexStatus(
  snapshotStatus?: GraphIndexStatus,
  polledStatus?: GraphIndexStatus | null,
): GraphIndexStatus | null {
  if (!snapshotStatus) return polledStatus ?? null;
  if (!polledStatus) return snapshotStatus;
  return Date.parse(polledStatus.updatedAt) >= Date.parse(snapshotStatus.updatedAt)
    ? polledStatus
    : snapshotStatus;
}

export function GrafoPage(): React.ReactElement {
  const [graphRequest, setGraphRequest] = useState({ tick: 0, force: false });
  const [reprocessOpen, setReprocessOpen] = useState(false);
  const [search, setSearch] = useState('');
  const deferredSearch = useDebouncedValue(search, 140);
  const [focusedGraphId, setFocusedGraphId] = useState<string | null>(graphFocusFromSearch);
  const [activeTypes, setActiveTypes] = useState<Set<GraphNodeType>>(
    () => new Set(ALL_GRAPH_NODE_TYPES),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<GraphMode>(DEFAULT_GRAPH_MODE);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const persistentExplorer = useMediaQuery('(min-width: 80rem)');
  useEffect(() => {
    if (persistentExplorer) setExplorerOpen(false);
  }, [persistentExplorer]);
  const coarsePointer = useIsCoarsePointer();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { theme } = useTheme();
  const graphPath = useMemo(() => {
    const params = new URLSearchParams();
    params.set('view', 'full');
    if (focusedGraphId) {
      params.set('focus', focusedGraphId);
      params.set('hops', '2');
    }
    if (graphRequest.tick > 0) {
      params.set(graphRequest.force ? 'force' : 'refresh', '1');
      params.set('t', String(graphRequest.tick));
    }
    return `/api/graph?${params.toString()}`;
  }, [focusedGraphId, graphRequest.force, graphRequest.tick]);
  const { data, loading, error } = useFetch<GraphResp>(graphPath);
  const graphSearchPath = useMemo(() => {
    const query = deferredSearch.trim();
    return query.length >= 2 ? `/api/graph/search?q=${encodeURIComponent(query)}&limit=12` : null;
  }, [deferredSearch]);
  const { data: serverSearch, loading: searchLoading } = useFetch<{
    query: string;
    results: GraphNode[];
  }>(graphSearchPath);
  const serverSearchResults =
    serverSearch?.query === deferredSearch.trim() ? serverSearch.results : [];
  const {
    data: polledIndexStatus,
    error: statusError,
    refresh: refreshIndexStatus,
  } = useFetch<GraphIndexStatus>('/api/graph/status');
  const indexStatus = latestGraphIndexStatus(data?.indexStatus, polledIndexStatus);
  const indexing = indexStatus?.state === 'running' || (!indexStatus && data?.indexing === true);
  const indexDeferred = isGraphIndexDeferred(indexStatus);
  const indexFailed = indexStatus?.state === 'error' && !indexDeferred;
  const indexUnavailable = indexing || indexDeferred || indexFailed;
  const refreshGraphSnapshot = useCallback(
    () => setGraphRequest({ tick: Date.now(), force: false }),
    [],
  );

  useGraphIndexPolling({
    indexStatus,
    snapshotIndexing: data?.indexing === true,
    statusError,
    refreshIndexStatus,
    refreshSnapshot: refreshGraphSnapshot,
  });

  useEffect(() => {
    const events = new EventSource('/api/graph/events');
    events.addEventListener('invalidated', () => {
      refreshGraphSnapshot();
      refreshIndexStatus();
    });
    return () => events.close();
  }, [refreshGraphSnapshot, refreshIndexStatus]);

  const filtered = useMemo(
    () => (data ? filterGraphData(data, deferredSearch, activeTypes) : null),
    [activeTypes, data, deferredSearch],
  );
  const insights = useMemo(
    () => (filtered ? (filtered.insights ?? buildGraphInsights(filtered)) : null),
    [filtered],
  );
  const palette = useMemo(() => resolveGraphPalette(theme), [theme]);
  const radiusBounds = useMemo(() => resolveNodeRadiusBounds(coarsePointer), [coarsePointer]);
  const model = useMemo(
    () =>
      filtered
        ? buildSigmaGraphModel(
            filtered,
            t,
            { minNodeRadius: radiusBounds.min, maxNodeRadius: radiusBounds.max },
            palette,
          )
        : null,
    [filtered, palette, radiusBounds, t],
  );
  const selectedNode = useMemo(
    () => filtered?.nodes.find((node) => node.id === selectedId) ?? null,
    [filtered, selectedId],
  );
  const openNode = useCallback(
    (node: GraphNode) => {
      const path = nodePath(node);
      if (path) navigate(path);
    },
    [navigate],
  );
  const selectNode = useCallback((id: string | null) => {
    setSelectedId(id);
    if (id) setExplorerOpen(false);
  }, []);
  const selectSearchResult = useCallback((node: GraphNode) => {
    setActiveTypes((current) => new Set(current).add(node.type));
    setFocusedGraphId(node.id);
    setSelectedId(node.id);
    setSearch('');
    setExplorerOpen(false);
  }, []);
  const toggleType = useCallback((type: GraphNodeType) => {
    setActiveTypes((current) => {
      const next = new Set(current);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }, []);
  const resetFilters = useCallback(() => {
    setActiveTypes(new Set(ALL_GRAPH_NODE_TYPES));
    setSearch('');
    setFocusedGraphId(null);
    setSelectedId(null);
  }, []);
  const fallbackTo2d = useCallback(() => setMode('2d'), []);
  const hasGraph = Boolean(model && model.layout.nodes.length > 0);
  const explorer = data && filtered && insights && (
    <GraphExplorer
      sourceData={data}
      visibleData={filtered}
      insights={insights}
      activeTypes={activeTypes}
      palette={palette}
      translate={t}
      onToggleType={toggleType}
      onReset={resetFilters}
      onSelect={selectNode}
    />
  );

  return (
    <AnimatedPage className="h-full">
      <div className="flex h-full min-h-0 flex-col bg-[var(--color-app-bg)] text-[var(--color-app-fg)]">
        <header className="relative z-30 shrink-0 px-3 pb-3 pt-4 md:px-4">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <BrainCircuit className="h-5 w-5 shrink-0 text-[var(--color-accent-primary)]" />
              <h1 className="font-display text-2xl font-semibold tracking-tight">
                {t('shell.nav.graph')}
              </h1>
              <GraphIndexStatusBadge
                state={graphIndexState(indexing, indexDeferred, indexFailed, Boolean(data))}
                translate={t}
              />
            </div>
            {filtered && (
              <p className="hidden text-xs tabular-nums text-[var(--color-app-muted)] sm:block">
                {t('graph.visibleCount', {
                  nodes: filtered.totalNodes,
                  edges: filtered.totalEdges,
                })}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <GraphServerSearch
              query={search}
              results={serverSearchResults}
              loading={searchLoading}
              focusedId={focusedGraphId}
              translate={t}
              onQueryChange={setSearch}
              onSelect={selectSearchResult}
              onClearFocus={() => {
                setFocusedGraphId(null);
                setSelectedId(null);
              }}
            />
            <div
              role="group"
              aria-label={t('graph.viewMode')}
              className="flex shrink-0 gap-0.5 rounded-xl bg-[var(--color-app-surface)] p-0.5"
            >
              {(['2d', '3d'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onPointerEnter={value === '3d' ? () => void loadReagraph() : undefined}
                  onFocus={value === '3d' ? () => void loadReagraph() : undefined}
                  onClick={() => setMode(value)}
                  title={t(value === '3d' ? 'graph.switchTo3d' : 'graph.switchTo2d')}
                  className={cn(
                    'flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus)]',
                    mode === value
                      ? 'bg-[var(--color-app-bg-elevated)] text-[var(--color-accent-primary)]'
                      : 'text-[var(--color-app-muted)] hover:text-[var(--color-app-fg)]',
                  )}
                >
                  {value === '2d' ? (
                    <Square className="hidden h-4 w-4 sm:block" />
                  ) : (
                    <Box className="hidden h-4 w-4 sm:block" />
                  )}
                  {value.toUpperCase()}
                </button>
              ))}
            </div>
            <Sheet open={explorerOpen} onOpenChange={setExplorerOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="min-h-11 px-3 xl:hidden" disabled={!explorer}>
                  <PanelLeft className="h-4 w-4" />
                  {t('graph.explore')}
                </Button>
              </SheetTrigger>
              <SheetContent
                aria-describedby={undefined}
                className="h-[min(75dvh,var(--visual-viewport-height,75dvh))] md:h-auto"
              >
                <SheetTitle className="sr-only">{t('graph.explore')}</SheetTitle>
                {explorer}
              </SheetContent>
            </Sheet>
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11"
              onClick={() => setReprocessOpen(true)}
              disabled={loading || indexing}
              title={t('graph.reprocessBrainTitle')}
              aria-label={t('graph.reprocessBrain')}
            >
              <RefreshCw
                className={cn('h-4 w-4', (loading || indexing) && 'motion-safe:animate-spin')}
              />
            </Button>
          </div>
        </header>

        <ConfirmDialog
          open={reprocessOpen}
          onOpenChange={setReprocessOpen}
          title={t('graph.reprocessBrainTitle')}
          description={
            <div className="space-y-2 text-sm text-[var(--color-app-muted)]">
              <p>{t('graph.reprocessBrainDescription')}</p>
              <ul className="list-disc space-y-1 pl-4">
                <li>{t('graph.reprocessBrainDoes')}</li>
                <li>{t('graph.reprocessBrainDoesNot')}</li>
              </ul>
            </div>
          }
          confirmLabel={t('graph.reprocessBrainConfirm')}
          onConfirm={() => {
            setGraphRequest({ tick: Date.now(), force: true });
            refreshIndexStatus();
          }}
        />

        <div className="flex min-h-0 flex-1 flex-col gap-3 px-3 pb-3 md:px-4 md:pb-4 xl:flex-row">
          <section
            data-drawer-gesture-ignore
            className="relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-xl border border-[var(--color-app-border)] bg-[var(--color-app-bg)]"
            data-testid="knowledge-graph-map"
          >
            <BrainGraphCanvas
              model={model}
              selectedId={selectedId}
              mode={mode}
              coarsePointer={coarsePointer}
              palette={palette}
              translate={t}
              onSelect={selectNode}
              onOpen={openNode}
              onFallbackTo2d={fallbackTo2d}
            />

            {filtered && hasGraph && (
              <p className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 hidden text-xs text-[var(--color-app-muted)] md:block">
                {t(mode === '3d' ? 'graph.controlsHint3d' : 'graph.controlsHint')}
              </p>
            )}
            {!loading && data && filtered && data.nodes.length > 0 && !hasGraph && (
              <div
                role="status"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
              >
                <p className="text-sm text-[var(--color-app-muted)]">{t('graph.noMatches')}</p>
                <Button variant="outline" onClick={resetFilters}>
                  {t('graph.resetFilters')}
                </Button>
              </div>
            )}

            {loading && !data && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--color-app-bg)]/70 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-3 text-sm text-[var(--color-app-muted)]">
                  <Spinner />
                  {t('graph.loading')}
                </div>
              </div>
            )}
            {loading && data && (
              <div className="pointer-events-none absolute left-3 top-16 z-20 flex items-center gap-2 rounded-full border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)]/90 px-2.5 py-1 text-xs text-[var(--color-app-muted)] backdrop-blur-md">
                <Spinner size={12} />
                {t('graph.refreshing')}
              </div>
            )}
            {error && !loading && !data && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--color-app-bg)]/80 px-4 backdrop-blur-sm">
                <FetchError
                  message={error}
                  onRetry={() => setGraphRequest({ tick: Date.now(), force: false })}
                />
              </div>
            )}
            {error && !loading && data && (
              <div
                role="alert"
                className="absolute right-3 top-12 z-20 flex max-w-xs items-center gap-3 rounded-xl border border-rose-400/25 bg-[var(--color-app-bg-elevated)]/95 p-3 text-xs shadow-lg backdrop-blur-md"
              >
                <span className="min-w-0 flex-1 text-[var(--color-app-muted)]">{error}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setGraphRequest({ tick: Date.now(), force: false })}
                >
                  {t('graph.refresh')}
                </Button>
              </div>
            )}
            {!loading && data && data.nodes.length === 0 && !indexUnavailable && (
              <GraphEmptyState translate={t} onNavigate={navigate} />
            )}
            {indexing && data && data.nodes.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6">
                <div className="max-w-sm rounded-2xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)]/90 p-6 text-center shadow-xl backdrop-blur-xl">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-accent-violet-soft)] text-[var(--color-accent-violet)]">
                    <Layers3 className="h-5 w-5 animate-pulse" />
                  </div>
                  <p className="font-display text-sm font-semibold">{t('graph.buildingTitle')}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-app-muted)]">
                    {t('graph.buildingDescription')}
                  </p>
                </div>
              </div>
            )}
            {indexDeferred && data && data.nodes.length === 0 && (
              <GraphIndexDeferredState translate={t} onRetry={() => setReprocessOpen(true)} />
            )}
            {indexFailed && data && data.nodes.length === 0 && (
              <div className="absolute inset-0 z-10 flex items-center justify-center px-6">
                <div className="max-w-sm rounded-2xl border border-rose-400/20 bg-[var(--color-app-bg-elevated)]/95 p-6 text-center shadow-xl backdrop-blur-xl">
                  <p className="font-display text-sm font-semibold">{t('graph.indexErrorTitle')}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-app-muted)]">
                    {t('graph.indexErrorDescription')}
                  </p>
                  <Button className="mt-4" onClick={() => setReprocessOpen(true)}>
                    {t('graph.retryIndex')}
                  </Button>
                </div>
              </div>
            )}
          </section>
          {selectedNode && filtered && (
            <aside
              aria-label={t('graph.nodeDetails')}
              className="flex h-[52%] min-h-0 shrink-0 overflow-hidden rounded-xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] xl:hidden"
            >
              <GraphNodeInspector
                key={selectedNode.id}
                node={selectedNode}
                data={filtered}
                palette={palette}
                translate={t}
                onClose={() => setSelectedId(null)}
                onOpen={openNode}
                onSelect={selectNode}
              />
            </aside>
          )}
          {data && filtered && insights && (
            <aside
              aria-label={t(selectedNode ? 'graph.nodeDetails' : 'graph.explore')}
              className="hidden w-72 shrink-0 overflow-hidden rounded-xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] xl:flex"
            >
              {selectedNode ? (
                <GraphNodeInspector
                  key={selectedNode.id}
                  node={selectedNode}
                  data={filtered}
                  palette={palette}
                  translate={t}
                  onClose={() => setSelectedId(null)}
                  onOpen={openNode}
                  onSelect={selectNode}
                />
              ) : (
                explorer
              )}
            </aside>
          )}
        </div>
      </div>
    </AnimatedPage>
  );
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, value]);
  return debounced;
}

function GraphExplorer({
  sourceData,
  visibleData,
  insights,
  activeTypes,
  palette,
  translate,
  onToggleType,
  onReset,
  onSelect,
}: {
  sourceData: GraphResp;
  visibleData: GraphResp;
  insights: NonNullable<GraphResp['insights']>;
  activeTypes: ReadonlySet<GraphNodeType>;
  palette: GraphPalette;
  translate: TranslateFn;
  onToggleType: (type: GraphNodeType) => void;
  onReset: () => void;
  onSelect: (id: string) => void;
}): React.ReactElement {
  const available = useMemo(() => {
    const counts = new Map<GraphNodeType, number>();
    for (const node of sourceData.nodes) counts.set(node.type, (counts.get(node.type) ?? 0) + 1);
    return ALL_GRAPH_NODE_TYPES.filter((type) => counts.has(type)).map((type) => ({
      type,
      count: counts.get(type),
    }));
  }, [sourceData.nodes]);
  const visible = available.filter(({ type }) => activeTypes.has(type)).length;
  const filtered = visible < available.length;
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="border-b border-[var(--color-app-border)] py-3.5 pl-4 pr-16 xl:pr-4">
        <p className="font-display text-lg font-semibold">{translate('graph.explore')}</p>
        <p className="text-xs text-[var(--color-app-muted)]">
          {translate('graph.resultSummary', {
            nodes: visibleData.totalNodes,
            total: sourceData.candidateNodes ?? sourceData.totalNodes,
          })}
        </p>
        {sourceData.truncated && (
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-app-muted)]">
            {translate('graph.sliceHint')}
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4">
        {available.length > 0 && (
          <details className="group/filters border-b border-[var(--color-app-border)] pb-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2.5 text-sm font-medium hover:bg-[var(--color-app-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus)]">
              <SlidersHorizontal className="h-4 w-4 text-[var(--color-app-muted)]" />
              {translate('graph.filters')}
              <span
                className={cn(
                  'ml-auto text-xs tabular-nums',
                  filtered ? 'text-[var(--color-accent-primary)]' : 'text-[var(--color-app-muted)]',
                )}
              >
                {visible} / {available.length}
              </span>
              <ChevronDown className="h-4 w-4 motion-safe:transition-transform group-open/filters:rotate-180" />
            </summary>
            <div className="mt-2 grid gap-1">
              {available.map(({ type, count }) => {
                const active = activeTypes.has(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onToggleType(type)}
                    aria-pressed={active}
                    className={cn(
                      'flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--color-app-surface-hover)]',
                      active
                        ? 'bg-[var(--color-app-surface)] text-[var(--color-app-fg)]'
                        : 'text-[var(--color-app-muted)]',
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: palette.nodes[type] }}
                    />
                    <span className="min-w-0 flex-1 break-words">
                      {translate(`graph.node.${type}`)}
                    </span>
                    <span className="text-xs tabular-nums text-[var(--color-app-muted)]">
                      {count}
                    </span>
                    <span className="w-4">
                      {active && (
                        <Check className="h-4 w-4 text-[var(--color-accent-primary)]" aria-hidden />
                      )}
                    </span>
                  </button>
                );
              })}
              {filtered && (
                <Button
                  variant="ghost"
                  className="min-h-11 text-[var(--color-accent-primary)]"
                  onClick={onReset}
                >
                  {translate('graph.resetFilters')}
                </Button>
              )}
            </div>
          </details>
        )}

        <section>
          <h2 className="mb-2.5 text-sm font-semibold tracking-tight text-[var(--color-app-muted)]">
            {translate('graph.hubs')}
          </h2>
          <div className="space-y-1">
            {insights.hubs.slice(0, 7).map((hub, index) => (
              <button
                key={hub.id}
                type="button"
                onClick={() => onSelect(hub.id)}
                className="group flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--color-app-surface-hover)]"
              >
                <span className="w-4 text-center text-xs tabular-nums text-[var(--color-app-muted)]">
                  {index + 1}
                </span>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: palette.nodes[hub.type] }}
                />
                <span
                  className="min-w-0 flex-1 text-xs font-medium leading-relaxed line-clamp-2"
                  title={hub.label}
                >
                  {hub.label}
                </span>
                <span className="rounded-md bg-[var(--color-app-bg)] px-1.5 py-0.5 text-xs tabular-nums text-[var(--color-app-muted)]">
                  {Math.round((hub.weightedDegreeCentrality ?? 0) * 100)}%
                </span>
              </button>
            ))}
            {insights.hubs.length === 0 && (
              <p className="rounded-xl border border-dashed border-[var(--color-app-border)] px-3 py-4 text-center text-xs text-[var(--color-app-muted)]">
                {translate('graph.noHubs')}
              </p>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-2.5 text-sm font-semibold tracking-tight text-[var(--color-app-muted)]">
            {translate('graph.communities')}
          </h2>
          <div className="space-y-1.5">
            {insights.communities.slice(0, 6).map((community) => (
              <button
                key={community.id}
                type="button"
                onClick={() => onSelect(communitySelectionId(community))}
                className="flex w-full items-center gap-3 rounded-xl border border-transparent px-2.5 py-2 text-left transition hover:border-[var(--color-app-border)] hover:bg-[var(--color-app-surface-hover)]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent-violet-soft)] text-[var(--color-accent-violet)]">
                  <Network className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className="text-xs font-medium leading-relaxed line-clamp-2"
                    title={community.label}
                  >
                    {community.label}
                  </span>
                  <span className="text-xs text-[var(--color-app-muted)]">
                    {translate('graph.communitySize', { count: community.size })}
                  </span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[var(--color-app-muted)]" />
              </button>
            ))}
          </div>
        </section>

        {visibleData.totalEdges > 0 && (
          <section>
            <h2 className="mb-2.5 text-sm font-semibold tracking-tight text-[var(--color-app-muted)]">
              {translate('graph.evidence')}
            </h2>
            <EvidenceBar insights={insights} translate={translate} />
          </section>
        )}
      </div>
    </div>
  );
}

function EvidenceBar({
  insights,
  translate,
}: {
  insights: NonNullable<GraphResp['insights']>;
  translate: TranslateFn;
}): React.ReactElement {
  const values = insights.edgeEvidence;
  const total = values.extracted + values.inferred + values.ambiguous || 1;
  const groups = [
    ['graph.evidenceExtracted', values.extracted, 'bg-[var(--color-accent-primary)]'],
    ['graph.evidenceInferred', values.inferred, 'bg-[var(--color-app-warning-fg)]'],
    ['graph.evidenceAmbiguous', values.ambiguous, 'bg-[var(--color-app-muted)]'],
  ] as const;
  return (
    <div className="space-y-3">
      <div
        aria-hidden
        className="flex h-1.5 overflow-hidden rounded-full bg-[var(--color-app-surface)]"
      >
        {groups.map(([key, count, color]) => (
          <span key={key} className={color} style={{ width: `${(count / total) * 100}%` }} />
        ))}
      </div>
      <dl className="grid gap-2 text-xs">
        {groups.map(([key, count, color]) => (
          <div key={key} className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-2 text-[var(--color-app-subtle)]">
              <span aria-hidden className={cn('size-2 shrink-0 rounded-full', color)} />
              {translate(key)}
            </dt>
            <dd className="tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function GraphNodeInspector({
  node,
  data,
  palette,
  translate,
  onClose,
  onOpen,
  onSelect,
}: {
  node: GraphNode;
  data: GraphResp;
  palette: GraphPalette;
  translate: TranslateFn;
  onClose: () => void;
  onOpen: (node: GraphNode) => void;
  onSelect: (id: string) => void;
}): React.ReactElement {
  const [connectionLimit, setConnectionLimit] = useState(20);
  const byId = useMemo(() => new Map(data.nodes.map((item) => [item.id, item])), [data.nodes]);
  const connections = useMemo(
    () =>
      data.edges
        .filter((edge) => edge.from === node.id || edge.to === node.id)
        .map((edge) => ({ edge, neighbor: byId.get(edge.from === node.id ? edge.to : edge.from) }))
        .filter((item): item is { edge: GraphEdge; neighbor: GraphNode } => Boolean(item.neighbor))
        .sort(
          (a, b) =>
            Number(Boolean(nodePath(b.neighbor))) - Number(Boolean(nodePath(a.neighbor))) ||
            b.neighbor.weight - a.neighbor.weight ||
            a.neighbor.label.localeCompare(b.neighbor.label),
        ),
    [byId, data.edges, node.id],
  );
  const path = nodePath(node);

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex items-start gap-3 border-b border-[var(--color-app-border)] p-4">
        <span
          className="mt-0.5 h-3 w-3 shrink-0 rounded-full"
          style={{ background: palette.nodes[node.type] }}
        />
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-base font-semibold leading-snug">{node.label}</h2>
          <p className="mt-1 text-xs text-[var(--color-app-muted)]">
            {translate(`graph.node.${node.type}`)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--color-app-muted)] hover:bg-[var(--color-app-surface-hover)] hover:text-[var(--color-app-fg)]"
          aria-label={translate('graph.closeInspector')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {node.description && (
          <details className="mb-4 text-xs text-[var(--color-app-subtle)]">
            <summary className="min-h-11 cursor-pointer rounded-sm py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus)]">
              {translate('graph.aboutNode')}
            </summary>
            <p className="mt-2 leading-relaxed">{graphDescriptionText(node.description)}</p>
          </details>
        )}
        <p className="mb-5 text-xs text-[var(--color-app-muted)]">
          {translate('graph.connections', { count: connections.length })} ·{' '}
          {node.source ?? node.sourceType ?? 'Brain'}
        </p>
        <h3 className="mb-2 text-sm font-semibold tracking-tight text-[var(--color-app-muted)]">
          {translate('graph.connectionsLabel')}
        </h3>
        <div className="space-y-1">
          {connections.slice(0, connectionLimit).map(({ edge, neighbor }) => (
            <div
              key={edge.id}
              className="border-b border-[var(--color-app-border)] py-2 last:border-0"
            >
              <div className="flex items-start gap-1">
                <button
                  type="button"
                  onClick={() => onSelect(neighbor.id)}
                  className="flex min-w-0 flex-1 items-start gap-2 rounded-md p-1.5 text-left transition-colors hover:bg-[var(--color-app-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus)]"
                >
                  <span
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: palette.nodes[neighbor.type] }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-xs font-medium leading-relaxed">
                      {neighbor.label}
                    </span>
                    <span className="mt-1 block text-xs text-[var(--color-app-muted)]">
                      {translate('graph.relationReason', {
                        reason: translate(`graph.edge.${edge.kind}`),
                      })}{' '}
                      · {translate(`graph.node.${neighbor.type}`)}
                    </span>
                  </span>
                </button>
                {nodePath(neighbor) && (
                  <button
                    type="button"
                    onClick={() => onOpen(neighbor)}
                    aria-label={translate('graph.openRelated', { title: neighbor.label })}
                    title={translate('graph.openSource')}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--color-app-subtle)] hover:bg-[var(--color-app-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <details className="ml-6 mt-1 text-xs text-[var(--color-app-muted)]">
                <summary className="min-h-11 cursor-pointer py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus)]">
                  {translate('graph.relationEvidence', {
                    evidence: translate(
                      edge.evidence === 'EXTRACTED'
                        ? 'graph.evidenceExtracted'
                        : edge.evidence === 'INFERRED'
                          ? 'graph.evidenceInferred'
                          : 'graph.evidenceAmbiguous',
                    ),
                  })}
                </summary>
                <p className="mt-1 break-words leading-relaxed">
                  {translate('graph.relationMethod', { method: edge.method })} ·{' '}
                  {translate('graph.relationConfidence', {
                    confidence: String(Math.round(Number(edge.confidence) * 100)),
                  })}
                </p>
              </details>
            </div>
          ))}
          {connections.length > connectionLimit && (
            <Button
              variant="ghost"
              className="mt-2 w-full"
              onClick={() => setConnectionLimit((limit) => limit + 20)}
            >
              {translate('graph.moreConnections', { count: connections.length - connectionLimit })}
            </Button>
          )}
          {connections.length === 0 && (
            <p className="rounded-xl border border-dashed border-[var(--color-app-border)] px-3 py-4 text-center text-xs text-[var(--color-app-muted)]">
              {translate('graph.noConnections')}
            </p>
          )}
        </div>
      </div>

      {path && (
        <div className="border-t border-[var(--color-app-border)] p-3">
          <Button className="min-h-11 w-full" variant="primary" onClick={() => onOpen(node)}>
            <ExternalLink className="h-3.5 w-3.5" />
            {translate('graph.openSource')}
          </Button>
        </div>
      )}
    </div>
  );
}

function GraphEmptyState({
  translate,
  onNavigate,
}: {
  translate: TranslateFn;
  onNavigate: (path: string) => void;
}): React.ReactElement {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center px-6">
      <div className="max-w-sm text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] text-[var(--color-accent-violet)] shadow-sm">
          <Network className="h-5 w-5" />
        </div>
        <h2 className="mt-4 font-display text-lg font-semibold">{translate('graph.emptyTitle')}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-app-muted)]">
          {translate('graph.emptyDescription')}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" onClick={() => onNavigate('/notas')}>
            {translate('graph.createNote')}
          </Button>
          <Button onClick={() => onNavigate('/transcricoes')}>
            {translate('graph.addContent')}
          </Button>
        </div>
      </div>
    </div>
  );
}

const BrainGraphCanvas = memo(function BrainGraphCanvas({
  model,
  selectedId,
  mode,
  coarsePointer,
  palette,
  translate,
  onSelect,
  onOpen,
  onFallbackTo2d,
}: {
  model: SigmaGraphModel | null;
  selectedId: string | null;
  mode: GraphMode;
  coarsePointer: boolean;
  palette: GraphPalette;
  translate: TranslateFn;
  onSelect: (id: string | null) => void;
  onOpen: (node: GraphNode) => void;
  onFallbackTo2d: () => void;
}): React.ReactElement {
  if (mode === '3d') {
    return (
      <BrainGraph3DCanvas
        model={model}
        selectedId={selectedId}
        coarsePointer={coarsePointer}
        palette={palette}
        translate={translate}
        onSelect={onSelect}
        onOpen={onOpen}
        onFallback={onFallbackTo2d}
      />
    );
  }
  return (
    <BrainGraph2DCanvas
      model={model}
      selectedId={selectedId}
      palette={palette}
      translate={translate}
      onSelect={onSelect}
      onOpen={onOpen}
    />
  );
});

export function BrainGraph3DCanvas({
  model,
  selectedId,
  coarsePointer,
  palette,
  translate,
  onSelect,
  onOpen,
  onFallback: switchTo2d,
  initializationTimeoutMs = GRAPH_3D_INIT_TIMEOUT_MS,
}: {
  model: SigmaGraphModel | null;
  selectedId: string | null;
  coarsePointer: boolean;
  palette: GraphPalette;
  translate: TranslateFn;
  onSelect: (id: string | null) => void;
  onOpen: (node: GraphNode) => void;
  onFallback: () => void;
  initializationTimeoutMs?: number;
}): React.ReactElement {
  const reduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<GraphCanvasRef | null>(null);
  // The initialization timer and the first camera fit can expire together.
  // Switching modes unmounts this canvas. Notify its parent only once.
  const failed = useRef(false);
  const onFallback = useCallback(() => {
    if (failed.current) return;
    failed.current = true;
    switchTo2d();
  }, [switchTo2d]);
  const cancelInitializationBudgetRef = useRef<(() => void) | null>(null);
  const primaryNodeIdsRef = useRef<string[]>([]);
  const renderedNodeIdsRef = useRef<Set<string>>(new Set());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [reagraph, setReagraph] = useState<ReagraphModule | null>(null);
  const profile = useMemo(
    () => resolveGraphRenderProfile(model?.graph.order ?? 0, model?.graph.size ?? 0, coarsePointer),
    [coarsePointer, model?.graph.order, model?.graph.size],
  );
  const graphTheme = useMemo(
    () => (reagraph ? buildVoxenTheme(reagraph.darkTheme, palette) : null),
    [palette, reagraph],
  );
  const presentationScale = useMemo(() => graph3DScale(model), [model?.positions3d]);
  const renderNode = useMemo(
    () =>
      reagraph && model
        ? createGraph3DNodeRenderer(reagraph, model, palette, coarsePointer, selectedId)
        : undefined,
    [reagraph, model, palette, coarsePointer, selectedId],
  );
  const visibleEdges = useMemo(
    () =>
      model?.reagraphEdges.map((edge) => ({
        ...edge,
        fill: toOpaqueGraphColor(palette.neutralEdge),
        size: Math.max(edge.size ?? 1, coarsePointer ? 6 : 3) * presentationScale,
      })),
    [model?.reagraphEdges, palette.neutralEdge, coarsePointer, presentationScale],
  );
  const positionedNodes = useMemo(
    () => new Map<string, { x: number; y: number; z: number }>(),
    [model?.positions3d],
  );
  const layoutOverrides = useMemo(
    () =>
      ({
        getNodePosition: (id: string, { drags }: NodePositionArgs) => {
          const position = drags?.[id]?.position ??
            model?.positions3d.get(id) ?? { x: 0, y: 0, z: 0 };
          if ([position.x, position.y, position.z].every(Number.isFinite))
            positionedNodes.set(id, position);
          return position;
        },
      }) as unknown as React.ComponentProps<GraphCanvasComponent>['layoutOverrides'],
    [model?.positions3d, positionedNodes],
  );
  primaryNodeIdsRef.current = model?.primaryNodeIds ?? [];
  renderedNodeIdsRef.current = new Set(model?.reagraphNodes.map((node) => node.id) ?? []);
  const handleGraphRef = useCallback((instance: GraphCanvasRef | null) => {
    graphRef.current = instance;
  }, []);

  useEffect(() => {
    if (!supportsWebGL()) {
      onFallback();
      return;
    }
    let cancelled = false;
    const cancelInitializationBudget = scheduleGraph3DInitializationFallback(() => {
      if (!cancelled) onFallback();
    }, initializationTimeoutMs);
    cancelInitializationBudgetRef.current = cancelInitializationBudget;
    void loadReagraph()
      .then((module) => {
        if (!cancelled) setReagraph(module);
      })
      .catch(() => {
        cancelInitializationBudget();
        cancelInitializationBudgetRef.current = null;
        if (!cancelled) onFallback();
      });
    return () => {
      cancelled = true;
      cancelInitializationBudget();
      cancelInitializationBudgetRef.current = null;
    };
  }, [initializationTimeoutMs, onFallback]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleContextLost = (event: Event): void => {
      event.preventDefault();
      onFallback();
    };
    const handleContextCreationError = (): void => onFallback();
    container.addEventListener('webglcontextlost', handleContextLost, true);
    container.addEventListener('webglcontextcreationerror', handleContextCreationError, true);
    return () => {
      container.removeEventListener('webglcontextlost', handleContextLost, true);
      container.removeEventListener('webglcontextcreationerror', handleContextCreationError, true);
    };
  }, [onFallback]);

  const activeId = hoveredId ?? selectedId;
  const actives = useMemo(() => {
    if (!activeId || !model) return undefined;
    return [
      ...[...(model.neighborhoods.get(activeId) ?? new Set([activeId]))].filter((id) =>
        renderedNodeIdsRef.current.has(id),
      ),
      ...model.reagraphEdges
        .filter((edge) => edge.source === activeId || edge.target === activeId)
        .map((edge) => edge.id),
    ];
  }, [activeId, model]);

  const fitGraphView = useCallback(
    (scope: 'primary' | 'all' | 'selection', animated: boolean) => {
      const instance = graphRef.current;
      const graph = instance?.getGraph();
      if (
        !graph ||
        !instance?.getControls() ||
        ![...renderedNodeIdsRef.current].every((id) => graph.hasNode(id) && positionedNodes.has(id))
      )
        return false;
      try {
        const ids =
          scope === 'primary'
            ? primaryNodeIdsRef.current.filter((id) => renderedNodeIdsRef.current.has(id))
            : scope === 'selection' && selectedId
              ? [...(model?.neighborhoods.get(selectedId) ?? new Set([selectedId]))].filter((id) =>
                  renderedNodeIdsRef.current.has(id),
                )
              : undefined;
        const controls = instance.getControls();
        const points = (ids?.length ? ids : [...renderedNodeIdsRef.current]).map(
          (id) => positionedNodes.get(id)!,
        );
        const min = {
          x: Math.min(...points.map((p) => p.x)),
          y: Math.min(...points.map((p) => p.y)),
          z: Math.min(...points.map((p) => p.z)),
        };
        const max = {
          x: Math.max(...points.map((p) => p.x)),
          y: Math.max(...points.map((p) => p.y)),
          z: Math.max(...points.map((p) => p.z)),
        };
        const center = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 };
        // Reagraph publishes its ref before its internal node store is ready.
        // Frame our known geometry directly; fitting that empty store poisons
        // the camera and the first rendered node transforms with NaN values.
        const zoomReset = controls.zoomTo(1, false);
        controls.update(0);
        const distance = controls.getDistanceToFitBox(
          max.x - min.x + 300 * presentationScale,
          max.y - min.y + 300 * presentationScale,
          max.z - min.z + 300 * presentationScale,
        );
        if (!Number.isFinite(distance)) return false;
        void Promise.all([
          zoomReset,
          controls.setLookAt(
            center.x,
            center.y,
            center.z + Math.max(controls.minDistance, Math.min(controls.maxDistance, distance)),
            center.x,
            center.y,
            center.z,
            animated,
          ),
        ]).catch(onFallback);
        if (!animated) controls.update(0);
        return true;
      } catch {
        onFallback();
        return false;
      }
    },
    [model?.neighborhoods, onFallback, positionedNodes, presentationScale, selectedId],
  );
  const fitGraphViewRef = useRef(fitGraphView);
  fitGraphViewRef.current = fitGraphView;

  const zoomGraph = useCallback((direction: 'in' | 'out') => {
    try {
      if (direction === 'in') graphRef.current?.zoomIn();
      else graphRef.current?.zoomOut();
    } catch {
      // Os controles podem chegar antes de a câmera 3D estar pronta.
    }
  }, []);

  useEffect(() => {
    if (!model || model.graph.order === 0 || !reagraph) return;
    let timer: number | undefined;
    let cancelled = false;
    const deadline = Date.now() + initializationTimeoutMs;
    const fitWhenReady = (): void => {
      if (cancelled) return;
      if (fitGraphViewRef.current('all', false)) {
        cancelInitializationBudgetRef.current?.();
        cancelInitializationBudgetRef.current = null;
      } else if (Date.now() >= deadline) {
        onFallback();
      } else {
        timer = window.setTimeout(fitWhenReady, 16);
      }
    };
    fitWhenReady();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [initializationTimeoutMs, model?.topologyKey, onFallback, reagraph]);

  const GraphCanvas = reagraph?.GraphCanvas;
  return (
    <div ref={containerRef} className="absolute inset-0">
      {!GraphCanvas && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-full border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)]/90 px-3 py-1.5 text-xs text-[var(--color-app-muted)] backdrop-blur-md">
            <Spinner size={14} />
            {translate('graph.loading3d')}
          </div>
        </div>
      )}
      {GraphCanvas && graphTheme && (
        <GraphRendererBoundary onFailure={onFallback}>
          <GraphCanvas
            ref={handleGraphRef}
            nodes={model?.reagraphNodes ?? EMPTY_REAGRAPH_NODES}
            edges={visibleEdges ?? EMPTY_REAGRAPH_EDGES}
            theme={graphTheme}
            layoutType="custom"
            layoutOverrides={layoutOverrides}
            labelType="none"
            renderNode={renderNode}
            minNodeSize={(coarsePointer ? 32 : 20) * presentationScale}
            maxNodeSize={(coarsePointer ? 52 : 36) * presentationScale}
            edgeInterpolation={profile.edgeInterpolation}
            edgeArrowPosition="none"
            cameraMode="rotate"
            minDistance={180}
            maxDistance={50_000}
            animated={profile.animated && !reduceMotion}
            draggable={profile.draggable}
            aggregateEdges={profile.aggregateEdges}
            glOptions={GRAPH_GL_OPTIONS}
            selections={
              selectedId && renderedNodeIdsRef.current.has(selectedId) ? [selectedId] : []
            }
            actives={actives}
            onNodeClick={(node) => onSelect(node.id)}
            onNodeDoubleClick={(node) => {
              const original = model?.nodeById.get(node.id);
              if (original) onOpen(original);
            }}
            onNodePointerOver={(node) => setHoveredId(node.id)}
            onNodePointerOut={() => setHoveredId(null)}
            onCanvasClick={() => onSelect(null)}
          >
            <ambientLight intensity={0.72} />
            <directionalLight position={[450, 700, 900]} intensity={1.15} />
            <pointLight position={[-700, -300, 550]} intensity={0.72} />
          </GraphCanvas>
        </GraphRendererBoundary>
      )}
      {GraphCanvas && model && model.graph.order > 0 && (
        <GraphViewportControls
          translate={translate}
          onZoomIn={() => zoomGraph('in')}
          onZoomOut={() => zoomGraph('out')}
          onFit={() => fitGraphView('all', !reduceMotion)}
          onFocus={selectedId ? () => fitGraphView('selection', !reduceMotion) : undefined}
          onFocusCore={() => fitGraphView('primary', !reduceMotion)}
        />
      )}
    </div>
  );
}

function supportsWebGL(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', GRAPH_GL_OPTIONS) as WebGL2RenderingContext | null;
    cachedWebGLSupport = Boolean(context);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.width = 0;
    canvas.height = 0;
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}
