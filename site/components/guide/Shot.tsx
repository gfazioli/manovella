import classes from './guide.module.css';

export interface ShotProps {
  /** A picture of the engine's own, `/img/…` (copied from its `docs/` by scripts/engine.mjs), or the site's */
  src: string;
  width: number;
  height: number;
  alt: string;
  /** The page's first picture, its largest paint: fetched at once, with high priority */
  priority?: boolean;
  /** The caption, in Markdown */
  children?: React.ReactNode;
}

/**
 * A still of the engine in a frame, with its caption. The served file keeps its own address
 * (`/img/looks.jpg`), sized by its attributes; the picture viewer (`PictureViewer`) opens it full
 * size.
 */
export function Shot({ src, width, height, alt, priority, children }: ShotProps) {
  return (
    <figure className={classes.shot}>
      <div className={classes.frame} data-shot>
        <img
          src={src}
          width={width}
          height={height}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
        />
      </div>
      {children && <figcaption className={classes.caption}>{children}</figcaption>}
    </figure>
  );
}
