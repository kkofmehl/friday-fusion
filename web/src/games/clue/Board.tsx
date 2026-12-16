import {
  CLUE_BOARD_HEIGHT,
  CLUE_BOARD_WIDTH,
  CLUE_DOORS,
  CLUE_ROOMS,
  CLUE_ROOM_FILLS,
  CLUE_SUSPECTS,
  CLUE_WEAPONS,
  clueCell,
  clueRoomName,
  squareId,
  type ClueLocation,
  type ClueRoomId,
  type ClueSuspectId,
  type ClueWeaponId
} from "../../../../shared/clueLogic";

const CELL = 28;

const TOKEN_LETTER: Record<ClueSuspectId, string> = {
  scarlet: "S",
  mustard: "M",
  white: "W",
  green: "G",
  peacock: "P",
  plum: "F"
};

const DOOR_SQUARES = new Set(CLUE_DOORS.map((door) => door.square));

type SuspectToken = {
  id: ClueSuspectId;
  location: ClueLocation;
  label: string;
};

type WeaponToken = {
  id: ClueWeaponId;
  room: ClueRoomId;
};

function tokenInk(id: ClueSuspectId): string {
  return id === "white" || id === "mustard" ? "#2b2118" : "#fffdf8";
}

function roomBoxes(): Record<ClueRoomId, { minX: number; minY: number; maxX: number; maxY: number }> {
  const boxes = {} as Record<ClueRoomId, { minX: number; minY: number; maxX: number; maxY: number }>;
  for (let y = 0; y < CLUE_BOARD_HEIGHT; y += 1) {
    for (let x = 0; x < CLUE_BOARD_WIDTH; x += 1) {
      const cell = clueCell(x, y);
      if (cell?.kind !== "room") continue;
      const box = boxes[cell.room];
      if (!box) {
        boxes[cell.room] = { minX: x, minY: y, maxX: x, maxY: y };
      } else {
        box.minX = Math.min(box.minX, x);
        box.minY = Math.min(box.minY, y);
        box.maxX = Math.max(box.maxX, x);
        box.maxY = Math.max(box.maxY, y);
      }
    }
  }
  return boxes;
}

const ROOM_BOXES = roomBoxes();

function blockCenter(): { x: number; y: number } | null {
  let count = 0;
  let sx = 0;
  let sy = 0;
  for (let y = 0; y < CLUE_BOARD_HEIGHT; y += 1) {
    for (let x = 0; x < CLUE_BOARD_WIDTH; x += 1) {
      if (clueCell(x, y)?.kind !== "block") continue;
      sx += x + 0.5;
      sy += y + 0.5;
      count += 1;
    }
  }
  if (count === 0) return null;
  return { x: (sx / count) * CELL, y: (sy / count) * CELL };
}

const CASE_FILE = blockCenter();

export function ClueBoard({
  suspects,
  weapons,
  legalMoves,
  currentSuspectId,
  onMove
}: {
  suspects: SuspectToken[];
  weapons: WeaponToken[];
  legalMoves: ClueLocation[];
  currentSuspectId: ClueSuspectId | null;
  onMove?: (location: ClueLocation) => void;
}): JSX.Element {
  const width = CLUE_BOARD_WIDTH * CELL;
  const height = CLUE_BOARD_HEIGHT * CELL;
  const legalHalls = new Set(
    legalMoves.filter((move): move is { kind: "hall"; square: string } => move.kind === "hall").map((move) => move.square)
  );
  const legalRooms = new Set(
    legalMoves.filter((move): move is { kind: "room"; room: ClueRoomId } => move.kind === "room").map((move) => move.room)
  );

  const cells: JSX.Element[] = [];
  for (let y = 0; y < CLUE_BOARD_HEIGHT; y += 1) {
    for (let x = 0; x < CLUE_BOARD_WIDTH; x += 1) {
      const cell = clueCell(x, y);
      if (!cell) continue;
      const id = squareId(x, y);
      const legalHall = cell.kind === "hall" && legalHalls.has(id);
      const fill =
        cell.kind === "room"
          ? CLUE_ROOM_FILLS[cell.room]
          : cell.kind === "block"
            ? "#24180f"
            : legalHall
              ? "#ffe082"
              : DOOR_SQUARES.has(id)
                ? "#f3e6c8"
                : "#c4a574";
      cells.push(
        <rect
          key={id}
          x={x * CELL + 0.4}
          y={y * CELL + 0.4}
          width={CELL - 0.8}
          height={CELL - 0.8}
          rx={cell.kind === "hall" ? 2 : 1}
          fill={fill}
          stroke={legalHall ? "#8d6e00" : "transparent"}
        />
      );
    }
  }

  return (
    <svg className="clue-board" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Mansion board">
      <rect width={width} height={height} fill="#143d2c" />
      {cells}
      {CLUE_ROOMS.map((room) => {
        const box = ROOM_BOXES[room.id];
        if (!box) return null;
        const x = box.minX * CELL;
        const y = box.minY * CELL;
        const w = (box.maxX - box.minX + 1) * CELL;
        const h = (box.maxY - box.minY + 1) * CELL;
        const roomWeapons = weapons.filter((weapon) => weapon.room === room.id);
        const legal = legalRooms.has(room.id);
        return (
          <g key={room.id}>
            {legal ? (
              <rect
                x={x + 2}
                y={y + 2}
                width={w - 4}
                height={h - 4}
                fill="transparent"
                stroke="#ffe082"
                strokeWidth={3}
              />
            ) : null}
            <text
              x={x + w / 2}
              y={y + 22}
              textAnchor="middle"
              fill="#fffdf8"
              fontSize={14}
              fontWeight={700}
            >
              {room.name}
            </text>
            {roomWeapons.map((weapon, index) => (
              <text
                key={weapon.id}
                x={x + w / 2}
                y={y + 40 + index * 14}
                textAnchor="middle"
                fill="#fff8e8"
                fontSize={11}
              >
                {CLUE_WEAPONS.find((item) => item.id === weapon.id)?.name}
              </text>
            ))}
            {legal && onMove ? (
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill="transparent"
                role="button"
                tabIndex={0}
                aria-label={`Enter the ${clueRoomName(room.id)}`}
                style={{ cursor: "pointer" }}
                onClick={() => onMove({ kind: "room", room: room.id })}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onMove({ kind: "room", room: room.id });
                  }
                }}
              />
            ) : null}
          </g>
        );
      })}
      {CASE_FILE ? (
        <text x={CASE_FILE.x} y={CASE_FILE.y + 4} textAnchor="middle" fill="#f6e7c1" fontSize={11} fontWeight={700}>
          Case
        </text>
      ) : null}
      {[...legalHalls].map((id) => {
        if (!onMove) return null;
        const [xs, ys] = id.split(",");
        const x = Number(xs) * CELL;
        const y = Number(ys) * CELL;
        return (
          <rect
            key={`move-${id}`}
            x={x}
            y={y}
            width={CELL}
            height={CELL}
            fill="transparent"
            role="button"
            tabIndex={0}
            aria-label={`Move to ${id}`}
            style={{ cursor: "pointer" }}
            onClick={() => onMove({ kind: "hall", square: id })}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onMove({ kind: "hall", square: id });
              }
            }}
          />
        );
      })}
      {CLUE_SUSPECTS.map((suspect) => {
        const token = suspects.find((item) => item.id === suspect.id);
        if (!token) return null;
        const spot = tokenSpot(token, suspects);
        if (!spot) return null;
        const current = token.id === currentSuspectId;
        return (
          <g key={suspect.id}>
            <title>{token.label}</title>
            <circle
              cx={spot.x}
              cy={spot.y}
              r={10}
              fill={suspect.color}
              stroke={current ? "#ffe082" : "#2b2118"}
              strokeWidth={current ? 3 : 1.4}
            />
            <text
              x={spot.x}
              y={spot.y + 4}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              fill={tokenInk(suspect.id)}
            >
              {TOKEN_LETTER[suspect.id]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function tokenSpot(token: SuspectToken, suspects: SuspectToken[]): { x: number; y: number } | null {
  if (token.location.kind === "hall") {
    const [xs, ys] = token.location.square.split(",");
    return { x: Number(xs) * CELL + CELL / 2, y: Number(ys) * CELL + CELL / 2 };
  }
  const room = token.location.room;
  const box = ROOM_BOXES[room];
  if (!box) return null;
  const roommates = suspects.filter((item) => item.location.kind === "room" && item.location.room === room);
  const index = Math.max(0, roommates.findIndex((item) => item.id === token.id));
  const cx = ((box.minX + box.maxX + 1) / 2) * CELL;
  const cy = ((box.minY + box.maxY + 1) / 2) * CELL + 12;
  const spread = 22;
  const offset = (index - (roommates.length - 1) / 2) * spread;
  return { x: cx + offset, y: cy };
}
