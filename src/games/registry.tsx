// The game registry: each registry game's table and rules, looked up by kind (Bluff, Crazy 7 and Rang are wired by hand)
import { lazy, Suspense, useMemo, type ComponentType, type LazyExoticComponent } from 'react';
import type { GameConfig, PluggedKind, RoomView } from '../types';
import type { Auth } from '../useAuth';
import type { Actions, ChatBubble, Note } from '../useBluff';
import { BombRules } from './bomb/BombRules';
import { CarromRules } from './carrom/CarromRules';
import { ChessRulesLazy } from './chess/lazy';
import { ColorWarRules } from './colorwar/ColorWarRules';
import { DartsRules } from './darts/DartsRules';
import { DotsRules } from './dots/DotsRules';
import { FruitRules } from './fruit/FruitRules';
import { GomokuRules } from './gomoku/GomokuRules';
import { GotiRules } from './goti/GotiRules';
import { KancheRules } from './kanche/KancheRules';
import { LudoRules } from './ludo/LudoRules';
import { RmcsRules } from './rmcs/RmcsRules';
import { SeaRules } from './seabattle/SeaRules';
import { SikkaRules } from './sikka/SikkaRules';
import { SnakesRules } from './snakes/SnakesRules';
import { SpikesRules } from './spikes/SpikesRules';
import { UtttRules } from './uttt/UtttRules';
import { WordHuntRules } from './wordhunt/WordHuntRules';
import { BingoRules } from './bingo/BingoRules';
import { NavaRules } from './nava/NavaRules';
import { RastaRules } from './rasta/RastaRules';
import { AnkRules } from './ank/AnkRules';
import { TapuRules } from './tapu/TapuRules';
import { SprintRules } from './sprint/SprintRules';
import { NimRules } from './nim/NimRules';
import { WythoffRules } from './wythoff/WythoffRules';
import { FibNimRules } from './fibnim/FibNimRules';
import { GrundyRules } from './grundy/GrundyRules';
import { StaircaseRules } from './staircase/StaircaseRules';
import { CoinRowRules } from './coinrow/CoinRowRules';
import { StoneRowRules } from './stonerow/StoneRowRules';
import { ChompRules } from './chomp/ChompRules';
import { DomineeringRules } from './domineering/DomineeringRules';
import { AainaRules } from './aaina/AainaRules';
import { KhazanaRules } from './khazana/KhazanaRules';
import { BarsaatRules } from './barsaat/BarsaatRules';
import { HaddRules } from './hadd/HaddRules';
import { MelaRules } from './mela/MelaRules';
import { ImliRules } from './imli/ImliRules';
import { HissaRules } from './hissa/HissaRules';
import { DhoopRules } from './dhoop/DhoopRules';
import { RaatBazaarRules } from './raatbazaar/RaatBazaarRules';
import { BandarRules } from './bandar/BandarRules';
import { HawaRules } from './hawa/HawaRules';
import { JhoomarRules } from './jhoomar/JhoomarRules';
import { KhotaSikkaRules } from './khotasikka/KhotaSikkaRules';
import { MirchiRules } from './mirchi/MirchiRules';
import { LOADED, loadTable } from './tableLoaders';

export interface TableProps {
  view: RoomView;
  actions: Actions;
  bubbles: ChatBubble[];
  auth: Auth;
  notes?: Note[];
}

export interface PluggedEntry {
  /** the game's table, loaded when first needed */
  Table: LazyExoticComponent<ComponentType<TableProps>>;
  /** the rules, for the lobby's Help and the Rules page */
  Rules?: ComponentType<{ config?: GameConfig }>;
}

const lazyTable = (kind: PluggedKind) => lazy(() => loadTable(kind).then((Table) => ({ default: Table })));

export const PLUGGED: Record<PluggedKind, PluggedEntry> = {
  ludo: { Table: lazyTable('ludo'), Rules: LudoRules },
  snakes: { Table: lazyTable('snakes'), Rules: SnakesRules },
  rmcs: { Table: lazyTable('rmcs'), Rules: RmcsRules },
  fruit: { Table: lazyTable('fruit'), Rules: FruitRules },
  spikes: { Table: lazyTable('spikes'), Rules: SpikesRules },
  darts: { Table: lazyTable('darts'), Rules: DartsRules },
  colorwar: { Table: lazyTable('colorwar'), Rules: ColorWarRules },
  dots: { Table: lazyTable('dots'), Rules: DotsRules },
  chess: { Table: lazyTable('chess'), Rules: ChessRulesLazy },
  carrom: { Table: lazyTable('carrom'), Rules: CarromRules },
  bomb: { Table: lazyTable('bomb'), Rules: BombRules },
  seabattle: { Table: lazyTable('seabattle'), Rules: SeaRules },
  gomoku: { Table: lazyTable('gomoku'), Rules: GomokuRules },
  uttt: { Table: lazyTable('uttt'), Rules: UtttRules },
  wordhunt: { Table: lazyTable('wordhunt'), Rules: WordHuntRules },
  sikka: { Table: lazyTable('sikka'), Rules: SikkaRules },
  goti: { Table: lazyTable('goti'), Rules: GotiRules },
  kanche: { Table: lazyTable('kanche'), Rules: KancheRules },
  bingo: { Table: lazyTable('bingo'), Rules: BingoRules },
  nava: { Table: lazyTable('nava'), Rules: NavaRules },
  rasta: { Table: lazyTable('rasta'), Rules: RastaRules },
  ank: { Table: lazyTable('ank'), Rules: AnkRules },
  tapu: { Table: lazyTable('tapu'), Rules: TapuRules },
  sprint: { Table: lazyTable('sprint'), Rules: SprintRules },
  nim: { Table: lazyTable('nim'), Rules: NimRules },
  wythoff: { Table: lazyTable('wythoff'), Rules: WythoffRules },
  fibnim: { Table: lazyTable('fibnim'), Rules: FibNimRules },
  grundy: { Table: lazyTable('grundy'), Rules: GrundyRules },
  staircase: { Table: lazyTable('staircase'), Rules: StaircaseRules },
  coinrow: { Table: lazyTable('coinrow'), Rules: CoinRowRules },
  stonerow: { Table: lazyTable('stonerow'), Rules: StoneRowRules },
  chomp: { Table: lazyTable('chomp'), Rules: ChompRules },
  domineering: { Table: lazyTable('domineering'), Rules: DomineeringRules },
  aaina: { Table: lazyTable('aaina'), Rules: AainaRules },
  khazana: { Table: lazyTable('khazana'), Rules: KhazanaRules },
  barsaat: { Table: lazyTable('barsaat'), Rules: BarsaatRules },
  hadd: { Table: lazyTable('hadd'), Rules: HaddRules },
  hawa: { Table: lazyTable('hawa'), Rules: HawaRules },
  jhoomar: { Table: lazyTable('jhoomar'), Rules: JhoomarRules },
  khotasikka: { Table: lazyTable('khotasikka'), Rules: KhotaSikkaRules },
  bandar: { Table: lazyTable('bandar'), Rules: BandarRules },
  mirchi: { Table: lazyTable('mirchi'), Rules: MirchiRules },
  raatbazaar: { Table: lazyTable('raatbazaar'), Rules: RaatBazaarRules },
  hissa: { Table: lazyTable('hissa'), Rules: HissaRules },
  imli: { Table: lazyTable('imli'), Rules: ImliRules },
  dhoop: { Table: lazyTable('dhoop'), Rules: DhoopRules },
  mela: { Table: lazyTable('mela'), Rules: MelaRules },
};

/** App: the table of whichever registry game the room is playing */
export function PluggedTable(props: TableProps & { kind: PluggedKind }) {
  const { Table } = PLUGGED[props.kind];
  // fetched ahead (lobby / idle prefetch): no fallback frame; picked once per game so the table never swaps mid-game
  const Ready = useMemo(() => LOADED[props.kind], [props.kind]);
  if (Ready) return <Ready {...props} />;
  return (
    <Suspense
      fallback={
        <main className="screen center-screen">
          <p className="muted">Setting up the table…</p>
        </main>
      }
    >
      <Table {...props} />
    </Suspense>
  );
}
