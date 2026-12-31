// Places overlapping items side by side: each item gets a lane, and knows how
// many lanes its group of overlapping items needs.
export const assignLanes = <T extends { start: Date; end: Date }>(
  items: T[]
): (T & { lane: number; lanes: number })[] => {
  const sorted = [...items].sort(
    (a, b) => a.start.getTime() - b.start.getTime()
  );
  const placed: (T & { lane: number; lanes: number })[] = [];
  let group: (T & { lane: number; lanes: number })[] = [];
  let laneEnds: number[] = [];

  const closeGroup = () => {
    group.forEach((item) => (item.lanes = laneEnds.length));
    placed.push(...group);
    group = [];
    laneEnds = [];
  };

  for (const item of sorted) {
    const start = item.start.getTime();
    if (laneEnds.length > 0 && laneEnds.every((end) => end <= start)) {
      closeGroup();
    }

    const free = laneEnds.findIndex((end) => end <= start);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = item.end.getTime();
    group.push({ ...item, lane, lanes: 1 });
  }
  closeGroup();

  return placed;
};
