// Le panneau "MORSE CODE" : l arbre de decodage dessine en SVG.
// Points = ronds (verts une fois allumes), traits = rectangles (rouges allumes).
// Les coordonnees suivent l image de reference, dans un repere de 1723 x 2150.
import { memo } from 'react';
import Svg, { Circle, G, Line, Path, Rect, Text } from 'react-native-svg';

import { LETTER_TO_CODE } from './morse';

export const BOARD_W = 1723;
export const BOARD_H = 2150;

type Node = { letter: string; x: number; y: number; lx: number; ly: number };

// Racine de l arbre : le pied de l antenne.
const ROOT = { x: 870, y: 475 };

// Position du noeud (x, y) et de son etiquette (lx, ly, centre du texte).
const NODES: Node[] = [
  { letter: 'E', x: 1030, y: 475, lx: 1015, ly: 360 },
  { letter: 'I', x: 1210, y: 475, lx: 1210, ly: 360 },
  { letter: 'S', x: 1395, y: 475, lx: 1392, ly: 360 },
  { letter: 'H', x: 1580, y: 475, lx: 1578, ly: 360 },
  { letter: 'U', x: 1210, y: 715, lx: 1100, ly: 720 },
  { letter: 'V', x: 1395, y: 715, lx: 1495, ly: 715 },
  { letter: 'F', x: 1210, y: 965, lx: 1335, ly: 955 },
  { letter: 'A', x: 1030, y: 1215, lx: 930, ly: 1300 },
  { letter: 'R', x: 1220, y: 1215, lx: 1225, ly: 1345 },
  { letter: 'L', x: 1405, y: 1215, lx: 1520, ly: 1215 },
  { letter: 'W', x: 1030, y: 1710, lx: 935, ly: 1790 },
  { letter: 'P', x: 1225, y: 1710, lx: 1340, ly: 1710 },
  { letter: 'J', x: 1030, y: 1980, lx: 1140, ly: 1990 },
  { letter: 'T', x: 715, y: 475, lx: 705, ly: 365 },
  { letter: 'M', x: 468, y: 475, lx: 462, ly: 365 },
  { letter: 'O', x: 222, y: 475, lx: 218, ly: 365 },
  { letter: 'G', x: 468, y: 725, lx: 590, ly: 735 },
  { letter: 'Q', x: 225, y: 725, lx: 228, ly: 835 },
  { letter: 'Z', x: 468, y: 965, lx: 592, ly: 975 },
  { letter: 'N', x: 715, y: 1215, lx: 830, ly: 1150 },
  { letter: 'K', x: 475, y: 1215, lx: 472, ly: 1105 },
  { letter: 'Y', x: 232, y: 1215, lx: 230, ly: 1105 },
  { letter: 'C', x: 475, y: 1465, lx: 585, ly: 1420 },
  { letter: 'D', x: 715, y: 1710, lx: 835, ly: 1640 },
  { letter: 'X', x: 480, y: 1710, lx: 340, ly: 1715 },
  { letter: 'B', x: 715, y: 1975, lx: 610, ly: 1975 },
];

const BY_CODE = new Map(NODES.map((n) => [LETTER_TO_CODE[n.letter], n]));

// Un trait est dessine horizontal si son parent est sur la meme ligne,
// vertical sinon (comme sur le panneau d origine).
function isHorizontal(code: string): boolean {
  const parent = code.length === 1 ? ROOT : BY_CODE.get(code.slice(0, -1))!;
  const node = BY_CODE.get(code)!;
  return Math.abs(parent.y - node.y) < 20;
}

const C = {
  frame: '#c7cacc',
  frameEdge: '#8d9194',
  board: '#13161c',
  wire: '#d6d8da',
  wireCore: '#7b7f85',
  off: '#3b3f45',
  outline: '#e2e4e6',
  dot: '#39d353',
  dash: '#ef4a1f',
  text: '#e8eaec',
  antennaGlow: '#d9f26b',
};

type Props = {
  litCodes: Set<string>; // codes des noeuds allumes
  transmitting: boolean; // bouton enfonce : l antenne s illumine
  onPressLetter?: (letter: string) => void;
  onPressIndicator?: () => void; // voyant rouge : ouvre le tableau
};

function MorseBoard({ litCodes, transmitting, onPressLetter, onPressIndicator }: Props) {
  const edges = NODES.map((n) => {
    const code = LETTER_TO_CODE[n.letter];
    const parent = code.length === 1 ? ROOT : BY_CODE.get(code.slice(0, -1))!;
    return { key: code, x1: parent.x, y1: parent.y, x2: n.x, y2: n.y };
  });

  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}>
      {/* Cadre metallique et plaque noire */}
      <Rect x={8} y={20} width={1707} height={2122} rx={90} fill={C.frame} stroke={C.frameEdge} strokeWidth={6} />
      <Rect x={45} y={70} width={1633} height={2045} rx={60} fill={C.board} />

      {/* Voyant rouge dans le coin : c est un bouton qui ouvre le tableau alphabetique */}
      <G onPress={onPressIndicator}>
        <Circle cx={1640} cy={110} r={120} fill="#000000" opacity={0.001} />
        <Circle cx={1640} cy={110} r={84} fill={C.frame} stroke={C.frameEdge} strokeWidth={4} />
        <Circle cx={1640} cy={110} r={66} fill="#d9472a" />
        <Circle cx={1640} cy={110} r={66} fill="none" stroke="#ff9a7a" strokeWidth={4} opacity={0.6} />
        {/* Pictogramme tableau : grille 3 x 3 */}
        <Rect x={1608} y={78} width={64} height={64} rx={8} fill="none" stroke="#ffffff" strokeWidth={7} />
        <Line x1={1608} y1={99} x2={1672} y2={99} stroke="#ffffff" strokeWidth={6} />
        <Line x1={1608} y1={121} x2={1672} y2={121} stroke="#ffffff" strokeWidth={6} />
        <Line x1={1630} y1={78} x2={1630} y2={142} stroke="#ffffff" strokeWidth={6} />
      </G>

      {/* Titre */}
      <OutlinedText x={430} y={215} size={150}>MORSE</OutlinedText>
      <OutlinedText x={1240} y={205} size={150}>CODE</OutlinedText>

      {/* Fils de l arbre */}
      {edges.map((e) => (
        <G key={`w${e.key}`}>
          <Line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={C.wire} strokeWidth={16} strokeLinecap="round" />
          <Line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={C.wireCore} strokeWidth={5} />
        </G>
      ))}

      {/* Antenne */}
      <G>
        {transmitting && <Circle cx={870} cy={330} r={70} fill={C.antennaGlow} opacity={0.35} />}
        <Path d="M 782 218 L 958 218 L 870 340 Z" fill={C.board} stroke={C.outline} strokeWidth={9} strokeLinejoin="round" />
        <Path d="M 832 245 L 908 245 M 852 245 L 852 290 M 888 245 L 888 290" stroke={C.outline} strokeWidth={9} />
        <Rect x={858} y={300} width={24} height={190} rx={12} fill={transmitting ? C.antennaGlow : C.wire} />
      </G>

      {/* Noeuds */}
      {NODES.map((n) => {
        const code = LETTER_TO_CODE[n.letter];
        const lit = litCodes.has(code);
        const isDot = code.endsWith('.');
        const color = lit ? (isDot ? C.dot : C.dash) : C.off;
        const press = onPressLetter ? () => onPressLetter(n.letter) : undefined;
        const horiz = isHorizontal(code);
        const w = horiz ? 150 : 82;
        const h = horiz ? 82 : 160;
        return (
          <G key={n.letter} onPress={press}>
            {isDot ? (
              <>
                {lit && <Circle cx={n.x} cy={n.y} r={80} fill={color} opacity={0.3} />}
                <Circle cx={n.x} cy={n.y} r={56} fill={color} stroke={C.outline} strokeWidth={9} />
                {lit && <Circle cx={n.x - 16} cy={n.y - 18} r={14} fill="#ffffff" opacity={0.45} />}
              </>
            ) : (
              <>
                {lit && (
                  <Rect x={n.x - w / 2 - 18} y={n.y - h / 2 - 18} width={w + 36} height={h + 36} rx={20} fill={color} opacity={0.28} />
                )}
                <Rect x={n.x - w / 2} y={n.y - h / 2} width={w} height={h} rx={6} fill={color} stroke={C.outline} strokeWidth={9} />
              </>
            )}
            <OutlinedText x={n.lx} y={n.ly + 42} size={120}>{n.letter}</OutlinedText>
          </G>
        );
      })}
    </Svg>
  );
}

// Lettres "en relief" comme sur le panneau : fond sombre, contour clair.
function OutlinedText({ x, y, size, children }: { x: number; y: number; size: number; children: string }) {
  return (
    <Text
      x={x}
      y={y}
      fontSize={size}
      fontFamily="Helvetica, Arial, sans-serif"
      fontWeight="300"
      textAnchor="middle"
      fill={C.board}
      stroke={C.text}
      strokeWidth={size / 40}
    >
      {children}
    </Text>
  );
}

export default memo(MorseBoard);
