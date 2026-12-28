import { createElement, Fragment } from 'react';
import type { NodeRenderer, Theme, Sphere as GraphSphere, Label as GraphLabel } from 'reagraph';
import { toOpaqueGraphColor, type GraphPalette, type SigmaGraphModel } from './graph-model';

/** Keep the overview's marks and type proportional to its world-space extent. */
export function graph3DScale(model: SigmaGraphModel | null, minimum = 1): number {
  const points = [...(model?.positions3d.values() ?? [])];
  if (!points.length) return minimum;
  return Math.max(
    minimum,
    ...(['x', 'y', 'z'] as const).map(
      (axis) =>
        (Math.max(...points.map((point) => point[axis])) -
          Math.min(...points.map((point) => point[axis]))) /
        1500,
    ),
  );
}

/** Reuse Reagraph's geometry and billboards without eagerly loading its renderer. */
export function createGraph3DNodeRenderer(
  { Sphere, Label }: { Sphere: typeof GraphSphere; Label: typeof GraphLabel },
  model: SigmaGraphModel,
  palette: GraphPalette,
  coarsePointer: boolean,
  selectedId?: string | null,
): NodeRenderer {
  // Small scenes keep the existing touchable markers, but their labels must
  // follow the actual extent instead of inheriting the marker's minimum scale.
  const fontSize = Math.max(14, (coarsePointer ? 60 : 40) * graph3DScale(model, 0.25));
  const xs = [...model.positions3d.values()].map((point) => point.x);
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const extentX = Math.max(...xs) - Math.min(...xs);
  const points = [...model.positions3d.values()];
  const minY = points.length ? Math.min(...points.map((point) => point.y)) : 0;
  const maxY = points.length ? Math.max(...points.map((point) => point.y)) : 0;
  const centerY = (minY + maxY) / 2;
  const nearTop = (y: number): boolean => maxY > minY && y > centerY + (maxY - minY) * 0.25;
  const offsetY = (y: number, size: number): number =>
    (nearTop(y) ? -1 : 1) * (size + fontSize * 0.8);
  const centerZ = points.length
    ? (Math.min(...points.map((p) => p.z)) + Math.max(...points.map((p) => p.z))) / 2
    : 0;
  const distance = Math.max(600, extentX * 1.5);
  const offsetX = (x: number, y: number): number =>
    x < centerX - extentX * 0.25
      ? fontSize * 6
      : x > centerX + extentX * 0.25
        ? -fontSize * 6
        : nearTop(y)
          ? fontSize * 4
          : 0;
  const representatives = new Set<string>();
  const occupied: Array<{ x: number; y: number; width: number; height: number }> = [];
  // Reserve text space in the initial frontal overview; selected names stay available.
  for (const id of model.graph.filterNodes((_id, attributes) => attributes.forceLabel === true)) {
    const point = model.positions3d.get(id);
    if (!point) continue;
    const projection = distance / Math.max(distance * 0.4, distance + centerZ - point.z);
    const label = model.nodeById.get(id)?.label ?? '';
    const box = {
      x: (point.x + offsetX(point.x, point.y) - centerX) * projection,
      y: (point.y + offsetY(point.y, coarsePointer ? 52 : 36) - centerY) * projection,
      width: Math.min(label.length, 20) * fontSize * 0.65 * projection,
      height: fontSize * 2 * projection,
    };
    if (
      occupied.some(
        (other) =>
          Math.abs(box.x - other.x) < (box.width + other.width) / 2 &&
          Math.abs(box.y - other.y) < (box.height + other.height) / 2,
      )
    )
      continue;
    representatives.add(id);
    occupied.push(box);
    if (representatives.size === 6) break;
  }
  return (props) => {
    // The inspector can already be open when Reagraph initializes its store.
    // Use the same selection during that first frame and subsequent changes.
    const selected = selectedId === undefined ? props.selected : selectedId === props.id;
    return createElement(
      Fragment,
      null,
      createElement(Sphere, { ...props, selected }),
      (props.active || selected || representatives.has(props.id)) && props.node.label
        ? createElement(
            'group',
            {
              position: [
                offsetX(props.node.position.x, props.node.position.y),
                offsetY(props.node.position.y, props.size),
                0,
              ],
              scale: fontSize / 7,
            },
            createElement(Label, {
              text: props.node.label,
              // Troika needs WOFF or TTF. Use a static 500-weight export of our local Inter.
              fontUrl: '/fonts/inter-graph.woff',
              fontSize: 7,
              color: palette.label,
              stroke: toOpaqueGraphColor(palette.labelStroke),
              opacity: props.opacity,
              ellipsis: 20,
              backgroundColor: palette.canvas,
              backgroundOpacity: 0.9,
              padding: 1,
            }),
          )
        : null,
    );
  };
}

export function buildVoxenTheme(baseTheme: Theme, palette: GraphPalette): Theme {
  return {
    ...baseTheme,
    canvas: { background: palette.canvas, fog: null },
    node: {
      ...baseTheme.node,
      fill: palette.nodes.content,
      activeFill: palette.activeNode,
      opacity: 1,
      selectedOpacity: 1,
      inactiveOpacity: 0.18,
      label: {
        color: palette.label,
        stroke: palette.labelStroke,
        activeColor: palette.label,
        // A canvas-colored background keeps names readable over colored nodes.
        backgroundColor: palette.canvas,
        backgroundOpacity: 0.88,
        padding: 6,
        radius: 6,
      },
    },
    ring: {
      fill: toOpaqueGraphColor(palette.neutralEdge),
      activeFill: palette.nodes.transcript,
    },
    edge: {
      ...baseTheme.edge,
      fill: toOpaqueGraphColor(palette.neutralEdge),
      activeFill: toOpaqueGraphColor(palette.label),
      opacity: 1,
      selectedOpacity: 1,
      inactiveOpacity: 0.05,
      label: {
        color: palette.label,
        activeColor: palette.label,
        stroke: palette.labelStroke,
      },
    },
    arrow: {
      fill: toOpaqueGraphColor(palette.neutralEdge),
      activeFill: toOpaqueGraphColor(palette.label),
    },
    lasso: baseTheme.lasso,
  };
}
