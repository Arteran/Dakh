import { DragPad } from '@/components/viewer/DragPad';
import '@/components/viewer/viewer.css';
import { ViewerControls } from '@/components/viewer/ViewerControls';
import { useModelViewer } from '@/hooks/useModelViewer';

/** The house without the site, for development. */
export function ModelViewer() {
  const { canvasRef, viewerRef, slotRef, view, stats, changeView, flyTo } = useModelViewer();

  return (
    <>
      <canvas ref={canvasRef} id="scene" aria-hidden="true" />
      <main ref={viewerRef} id="viewer">
        <div ref={slotRef} className="slot" data-slot />
        <DragPad onTurn={changeView} />
        <p className="readout" aria-hidden="true">
          {stats}
        </p>
        <ViewerControls
          view={view}
          onChange={(change) => changeView(() => change)}
          onSectionPick={flyTo}
        />
      </main>
    </>
  );
}
