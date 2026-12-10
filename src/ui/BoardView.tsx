/** Interaktivní plán: SVG se zoomem a posunem. */
import type { ReactNode } from 'react';
import type { Board } from '../engine/types';
import { t } from '../i18n/cs';
import { BOARD_VIEWBOX, BoardSvg } from './BoardSvg';
import { useZoomPan } from './useZoomPan';

export function BoardView({ board, children }: { board: Board; children?: ReactNode }) {
  const zp = useZoomPan(BOARD_VIEWBOX);
  return (
    <div className="board-view">
      <svg
        ref={zp.svgRef}
        className="board-svg"
        viewBox={zp.viewBox}
        role="img"
        aria-label={t.appName}
        {...zp.handlers}
        onClickCapture={(e) => {
          // Tažení/zoom není klepnutí na místo na plánu.
          if (zp.wasDrag()) e.stopPropagation();
        }}
      >
        <BoardSvg board={board} />
        {children}
      </svg>
      <div className="zoom-controls">
        <button type="button" aria-label={t.board.zoomIn} onClick={() => zp.zoomBy(1 / 1.4)}>
          +
        </button>
        <button type="button" aria-label={t.board.zoomOut} onClick={() => zp.zoomBy(1.4)}>
          −
        </button>
        {zp.zoomed && (
          <button type="button" aria-label={t.board.resetView} title={t.board.resetView} onClick={zp.reset}>
            ⤢
          </button>
        )}
      </div>
    </div>
  );
}
