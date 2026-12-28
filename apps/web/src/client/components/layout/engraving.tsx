import { cn } from '../../lib/utils';

/** Local editorial art. Reserve the composition before its optional image arrives. */
export function Engraving({
  scene,
  className,
}: {
  scene: 'archive' | 'voyage' | 'flight';
  className: string;
}): React.ReactElement {
  return (
    <img
      src={`/brand/${scene}.webp`}
      width={780}
      height={260}
      className={cn(
        'pointer-events-none aspect-[3/1] h-auto select-none object-contain',
        className,
      )}
      alt=""
      decoding="async"
      draggable={false}
    />
  );
}
