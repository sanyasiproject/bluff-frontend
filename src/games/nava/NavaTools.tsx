// Navakankari's own control by the board: Resign with a confirm box (any time during my game)
import { useState } from 'react';
import { ConfirmBox } from '../../components/ConfirmBox';

export function NavaTools({ onResign }: { onResign: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <>
      <div className="nv-tools">
        <button type="button" className="btn small nv-tools-btn" onClick={() => setAsk(true)}>
          🏳️ Resign
        </button>
      </div>
      {ask && <ConfirmBox title="Resign this game?" body="Your opponent wins." action="Resign" onConfirm={() => (setAsk(false), onResign())} onCancel={() => setAsk(false)} />}
    </>
  );
}
