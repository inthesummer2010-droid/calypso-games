(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NYRushWorld = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LANE_WIDTH = 2.4;
  const CORNER_RADIUS = 11;
  const GRID_SPACING = 220;
  const GRID_ORIGIN_Z = -141;
  const ROUTE_NOTICE_DISTANCE = 30;
  const ROUTE_PREVIEW_DISTANCE = 60;
  const ROUTE_APPROACH_DISTANCE = 20;
  const STEP = 1 / 120;
  const JUMP_DURATION = 0.94;
  const JUMP_PEAK = 2.3;
  const SLIDE_DURATION = 0.9;
  const PLAYER_HALF_WIDTH = 0.34;
  const PLAYER_HALF_LENGTH = 0.25;
  // Load objects before the renderer's daylight fog clears and retain passed
  // objects until both the travelled path and their world position are distant.
  // A previous block can still be in the camera after a curved street corner.
  const ITEM_SPAWN_AHEAD = 300;
  const ITEM_RETAIN_DISTANCE = 250;
  // Keep several previous blocks around bends, but expire earlier laps even
  // when repeated turns bring their world positions close to the runner again.
  const PATH_RETAIN_DISTANCE = 1200;
  const HISTORY_PRUNE_INTERVAL = 64;
  // SoHo is the starting neighborhood. Moving north leads through Chelsea to
  // Midtown; the familiar lights of Times Square are a later city destination.
  // These are world coordinates, never a lap counter. Returning to a street or
  // taking the subway cannot replace its neighborhood with another one.
  const DISTRICTS = Object.freeze([
    Object.freeze({ id: 'soho', name: 'SoHo', station: 'Canal St', surfaceStart: 0 }),
    Object.freeze({ id: 'chelsea', name: 'Chelsea', station: '23 St', surfaceStart: 400 }),
    Object.freeze({ id: 'midtown', name: 'Midtown', station: '42 St – Times Sq', surfaceStart: 840 })
  ]);
  function districtAtSurfaceDistance(distance) {
    for (let i = DISTRICTS.length - 1; i >= 0; i--) {
      if (distance >= DISTRICTS[i].surfaceStart) return DISTRICTS[i].id;
    }
    return 'soho';
  }
  function districtAtPosition(position, z) {
    const worldZ = typeof position === 'object' ? position.z : z;
    return districtAtSurfaceDistance(Math.max(0, -(Number(worldZ) || 0)));
  }
  function spatialSeed(x, z, axis = 0) {
    return ((Math.imul(x | 0, 73856093) ^ Math.imul(z | 0, 19349663) ^ Math.imul(axis + 1, 83492791)) >>> 0) % 1000000;
  }
  function gridJunction(gx, gz) {
    const x = gx * GRID_SPACING, z = GRID_ORIGIN_Z + gz * GRID_SPACING;
    return { key: 'junction:' + gx + ':' + gz, gx, gz, x, y: 0, z, radius: CORNER_RADIUS,
      district: districtAtPosition({ x, z }), station: (Math.abs(gx) + Math.abs(gz)) % 2 === 0, seed: spatialSeed(gx, gz, 2) };
  }
  function gridRoad(first, second) {
    const vertical = first.gx === second.gx;
    const from = vertical ? (first.gz > second.gz ? first : second) : (first.gx < second.gx ? first : second);
    const to = from === first ? second : first, heading = vertical ? 0 : Math.PI / 2;
    const dx = vertical ? 0 : 1, dz = vertical ? -1 : 0;
    const canonicalStart = { x: from.x + dx * CORNER_RADIUS, y: 0, z: from.z + dz * CORNER_RADIUS, heading };
    const key = (vertical ? 'road:v:' : 'road:h:') + Math.min(first.gx, second.gx) + ':' + Math.min(first.gz, second.gz);
    const district = districtAtPosition({ x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 });
    return { key, roadKey: key, kind: 'street', canonicalStart: { ...canonicalStart, district, kind: 'street' },
      x: canonicalStart.x, y: 0, z: canonicalStart.z, heading, length: GRID_SPACING - CORNER_RADIUS * 2,
      district, seed: spatialSeed(Math.min(first.gx, second.gx), Math.min(first.gz, second.gz), vertical ? 0 : 1), from, to };
  }
  function cardinal(heading) {
    return { dx: Math.round(Math.sin(heading)), dz: -Math.round(Math.cos(heading)) };
  }
  const HAZARDS = {
    barrier: { halfWidth: 0.88, halfLength: 0.3, bottom: 0, top: 0.95 },
    crate: { halfWidth: 0.8, halfLength: 0.55, bottom: 0, top: 1.0 },
    sign: { halfWidth: 0.86, halfLength: 0.24, bottom: 1.10, top: 2.15 },
    cab: { halfWidth: 0.9, halfLength: 1.8, bottom: 0, top: 1.65 }
  };

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const lerp = (a, b, t) => a + (b - a) * t;

  // Geometry stays anchored to the original route, including when a later
  // block returns to the same location. Scenery can query these corridors
  // instead of placing a second facade or subway shell across the route.
  const CORRIDOR_WIDTHS = Object.freeze({ street: 7.8, intersection: 7.8, corner: 7.8, descent: 5.25, ascent: 5.25, station: 12.4, tunnel: 12.4 });
  const SCENERY_EPSILON = 0.015;
  function segmentPose(segment, s, lateral = 0) {
    // Keep straight-road positions exact when a late choice lengthens this
    // section; dividing and multiplying by its length introduces roundoff.
    const along = clamp(s - segment.startS, 0, segment.length);
    const progress = along / segment.length;
    let heading = segment.heading, x = segment.x, z = segment.z;
    if (segment.kind === 'corner') {
      const sign = Math.sign(segment.turnAngle);
      heading += segment.turnAngle * progress;
      x += CORNER_RADIUS / sign * (Math.cos(segment.heading) - Math.cos(heading));
      z += CORNER_RADIUS / sign * (Math.sin(segment.heading) - Math.sin(heading));
    } else {
      x += Math.sin(heading) * along;
      z -= Math.cos(heading) * along;
    }
    return {
      x: x + Math.cos(heading) * lateral,
      y: segment.y + (segment.rise || 0) * progress,
      z: z + Math.sin(heading) * lateral,
      heading, kind: segment.kind, district: segment.district
    };
  }
  function polygonBounds(polygon, minY, maxY) {
    return {
      min: [Math.min(...polygon.map(p => p[0])), minY, Math.min(...polygon.map(p => p[1]))],
      max: [Math.max(...polygon.map(p => p[0])), maxY, Math.max(...polygon.map(p => p[1]))]
    };
  }
  function boundsOverlap(a, b, epsilon = SCENERY_EPSILON) {
    for (let axis = 0; axis < 3; axis++) {
      if (a.max[axis] <= b.min[axis] + epsilon || b.max[axis] <= a.min[axis] + epsilon) return false;
    }
    return true;
  }
  function polygonsOverlap(a, b, epsilon = SCENERY_EPSILON) {
    // Separating axes of both oriented footprints distinguish a real crossing
    // from two nearby diagonal lots whose axis-aligned bounds happen to meet.
    for (const polygon of [a, b]) for (let i = 0; i < polygon.length; i++) {
      const first = polygon[i], next = polygon[(i + 1) % polygon.length];
      let nx = -(next[1] - first[1]), nz = next[0] - first[0];
      const length = Math.hypot(nx, nz);
      if (length < 1e-9) continue;
      nx /= length; nz /= length;
      let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;
      for (const p of a) { const d = p[0] * nx + p[1] * nz; aMin = Math.min(aMin, d); aMax = Math.max(aMax, d); }
      for (const p of b) { const d = p[0] * nx + p[1] * nz; bMin = Math.min(bMin, d); bMax = Math.max(bMax, d); }
      if (aMax <= bMin + epsilon || bMax <= aMin + epsilon) return false;
    }
    return true;
  }
  function localFootprint(pose, box) {
    const left = Number(box.left ?? -Number(box.width || 0) / 2), right = Number(box.right ?? Number(box.width || 0) / 2);
    const front = Number(box.front ?? -Number(box.depth || 0) / 2), back = Number(box.back ?? Number(box.depth || 0) / 2);
    const heading = Number(pose.heading) || 0, c = Math.cos(heading), s = Math.sin(heading), x = Number(pose.x) || 0, z = Number(pose.z) || 0;
    const polygon = [[left, front], [right, front], [right, back], [left, back]].map(([xx, zz]) => [x + c * xx - s * zz, z + s * xx + c * zz]);
    const minY = (Number(pose.y) || 0) + Number(box.bottom ?? .16), maxY = (Number(pose.y) || 0) + Number(box.top ?? 80);
    return { polygon, bounds: polygonBounds(polygon, minY, maxY) };
  }
  function coincidentSurfaceRoads(first, second) {
    if (first.kind !== second.kind) return false;
    if (first.kind === 'street') {
      if (Math.abs(Math.sin(first.heading - second.heading)) > .05) return false;
      // Parallel roads across a block are separate streets. Only a later lap
      // on the same centreline is a duplicate incarnation of this geometry.
      const dx = second.x - first.x, dz = second.z - first.z;
      return Math.abs(dx * Math.cos(first.heading) + dz * Math.sin(first.heading)) < .6;
    }
    if (first.kind !== 'corner' || Math.abs(first.length - second.length) > .5) return false;
    const a = segmentPose(first, first.startS + first.length / 2), b = segmentPose(second, second.startS + second.length / 2);
    return Math.hypot(a.x - b.x, a.z - b.z) < .6 && Math.abs(Math.sin(a.heading - b.heading)) < .05;
  }

  class Model {
    constructor(options = {}) {
      if (typeof options === 'function') options = { random: options };
      this.random = options.random || Math.random;
      this.onEnd = options.onEnd || null;
      this.reset();
    }

    reset() {
      this.phase = 'menu';
      this.time = 0;
      this.distance = 0;
      this.speed = 12;
      this.score = 0;
      this.stars = 0;
      this.lives = 3;
      this.lane = 1;
      this.lateral = 0;
      this.jump = 0;
      this.jumpHeight = 0;
      this.slide = 0;
      this.invulnerable = 0;
      this.hits = 0;
      this.turns = 0;
      this.subwayVisits = 0;
      this.items = [];
      this.sparks = [];
      this.segments = [];
      this._junctions = [];
      this._spawnedRows = new Set();
      this._nextHistoryPrune = PATH_RETAIN_DISTANCE + HISTORY_PRUNE_INTERVAL;
      this._nextSegmentId = 1;
      this._nextJunctionId = 1;
      this._nextItemId = 1;
      this._lastSafeLane = 1;
      this._accumulator = 0;
      this._inputHeld = {};
      this._ended = false;
      this.rewardUsed = false;
      this.rankedResult = null;
      this.geometryRevision = 0;
      this.routeRevision = 0;
      // Render caches do not belong to game saves or paused simulation state.
      Object.defineProperties(this, {
        _corridorCache: { value: new WeakMap(), writable: true, configurable: true },
        _routeFootprints: { value: null, writable: true, configurable: true },
        _sceneryVisibilityStamp: { value: '', writable: true, configurable: true },
        _scenerySegmentVisibility: { value: new WeakMap(), writable: true, configurable: true },
        _sceneryItemVisibility: { value: new WeakMap(), writable: true, configurable: true }
      });
      const first = gridJunction(0, 0), behind = gridJunction(0, 1);
      this._appendSegment('street', 130, { x: 0, y: 0, z: 0, heading: 0 }, { roadKey: gridRoad(behind, first).key, roadFrom: behind, roadTo: first });
      this._appendJunction(first);
      this._ensurePath(380);
      this._spawnItems(true);
      return this;
    }

    start() {
      this.reset();
      this.phase = 'playing';
      return this;
    }

    pause() {
      if (this.phase === 'playing') this.phase = 'paused';
      return this.phase;
    }

    resume() {
      if (this.phase === 'paused') this.phase = 'playing';
      return this.phase;
    }

    finish() {
      if (this.phase !== 'playing' && this.phase !== 'paused') return false;
      this._finish();
      return true;
    }

    changeLane(direction) {
      if (this.phase !== 'playing' || !direction) return false;
      const lane = clamp(this.lane + Math.sign(direction), 0, 2);
      if (lane === this.lane) return false;
      this.lane = lane;
      return true;
    }

    steer(direction) {
      if (this.phase !== 'playing' || !direction) return false;
      const junction = this.junction;
      if (junction && junction.open) return this.chooseRoute(direction < 0 ? 'left' : 'right');
      return this.changeLane(direction);
    }

    action() {
      if (this.phase !== 'playing' || this.jump > 0) return false;
      this.slide = 0;
      this.jump = JUMP_DURATION;
      this.jumpHeight = 0;
      return true;
    }

    duck() {
      if (this.phase !== 'playing' || this.jump > 0 || this.slide > 0) return false;
      this.slide = SLIDE_DURATION;
      return true;
    }

    chooseRoute(route) {
      if (this.phase !== 'playing' || !['left', 'right', 'straight', 'subway'].includes(route)) return false;
      const publicJunction = this.junction;
      if (!publicJunction || !publicJunction.open || (route === 'subway' && !publicJunction.station)) return false;
      const junction = this._junctions.find(j => j.id === publicJunction.id);
      if (!junction || junction.crossed) return false;
      if (junction.selected !== route) this._replan(junction, route);
      junction.selected = route;
      junction.chosen = true;
      return true;
    }

    get junction() {
      const junction = this._junctions.find(j => !j.crossed && j.atS >= this.distance - 0.00001);
      if (!junction) return null;
      // A decision closes before the fixed tangent point. A late input can
      // change the branch, but can never move a junction or the city itself.
      const remaining = (junction.decisionS ?? junction.atS) - this.distance;
      if (remaining > ROUTE_PREVIEW_DISTANCE) return null;
      return {
        id: junction.id,
        remaining: Math.max(0, remaining),
        approachRemaining: Math.max(0, junction.atS - this.distance),
        open: remaining >= -0.00001 && remaining <= ROUTE_NOTICE_DISTANCE,
        chosen: junction.chosen,
        committed: junction.chosen && remaining < -0.00001,
        selected: junction.selected,
        station: junction.station,
        district: junction.district,
        key: junction.key,
        center: { x: junction.x, y: 0, z: junction.z },
        label: junction.station ? 'Cross street · Subway station' : 'Cross street'
      };
    }

    get pose() {
      return this.poseAt(this.distance, this.lateral);
    }

    get district() {
      return this.pose.district;
    }

    get results() {
      if (this.rankedResult) return this.rankedResult;
      return {
        score: this.score,
        distance: Math.floor(this.distance),
        stars: this.stars,
        hits: this.hits,
        turns: this.turns,
        subwayVisits: this.subwayVisits
      };
    }

    _segmentAt(s) {
      // Segments stay ordered when a future branch is replaced or old blocks
      // are released. Lookup cost therefore depends only on the active window.
      let low = 0, high = this.segments.length - 1;
      while (low <= high) {
        const middle = (low + high) >>> 1, segment = this.segments[middle];
        if (s < segment.startS) high = middle - 1;
        else if (s >= segment.endS) low = middle + 1;
        else return segment;
      }
      return null;
    }

    poseAt(s, lateral = 0) {
      s = Math.max(0, Number(s) || 0);
      const segment = this._segmentAt(s) || (s < this.segments[0]?.startS ? this.segments[0] : this.segments[this.segments.length - 1]);
      if (!segment) return { x: lateral, y: 0, z: -s, heading: 0, kind: 'street', district: districtAtPosition({ z: -s }) };
      return segmentPose(segment, s, lateral);
    }

    streetScenery(segment) {
      if (!segment || segment.kind !== 'street' || !segment.roadFrom || !segment.roadTo) return null;
      const road = gridRoad(segment.roadFrom, segment.roadTo);
      return { ...road, ownerId: segment.id, portals: this._cityPortals() };
    }

    cityJunctions(position = this.pose, radius = 300) {
      const x = Number(position.x) || 0, z = Number(position.z) || 0, reach = Math.max(0, Number(radius) || 0);
      const result = [];
      for (let gx = Math.floor((x - reach) / GRID_SPACING); gx <= Math.ceil((x + reach) / GRID_SPACING); gx++) {
        for (let gz = Math.floor((z - GRID_ORIGIN_Z - reach) / GRID_SPACING); gz <= Math.ceil((z - GRID_ORIGIN_Z + reach) / GRID_SPACING); gz++) {
          const junction = gridJunction(gx, gz);
          if (Math.hypot(junction.x - x, junction.z - z) <= reach + CORNER_RADIUS) result.push(junction);
        }
      }
      return result;
    }

    _cityPortals() {
      const portals = new Map();
      for (const segment of this.segments) {
        if (!segment.portalKey || !this.scenerySegmentVisible(segment)) continue;
        const end = segmentPose(segment, segment.endS);
        portals.set(segment.portalKey, { key: segment.portalKey, segmentId: segment.id, kind: segment.kind,
          x: segment.x, y: segment.y, z: segment.z, heading: segment.heading, length: segment.length,
          rise: segment.rise, startS: segment.startS, endS: segment.endS, end, district: segment.district });
      }
      return [...portals.values()];
    }

    cityRoads(position = this.pose, radius = 300) {
      const roads = new Map(), portals = this._cityPortals();
      const reach = Math.max(0, Number(radius) || 0), x = Number(position.x) || 0, z = Number(position.z) || 0;
      for (const junction of this.cityJunctions(position, reach + GRID_SPACING / 2)) {
        for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const road = gridRoad(junction, gridJunction(junction.gx + dx, junction.gz + dz));
          if (roads.has(road.key)) continue;
          const lengthSquared = GRID_SPACING * GRID_SPACING;
          const t = clamp(((x - road.from.x) * (road.to.x - road.from.x) + (z - road.from.z) * (road.to.z - road.from.z)) / lengthSquared, 0, 1);
          if (Math.hypot(x - lerp(road.from.x, road.to.x, t), z - lerp(road.from.z, road.to.z, t)) > reach + CORNER_RADIUS) continue;
          const owners = this.segments.filter(segment => segment.roadKey === road.key);
          const rank = segment => Math.max(segment.startS - this.distance, this.distance - segment.endS, 0);
          owners.sort((a, b) => rank(a) - rank(b) || b.startS - a.startS);
          roads.set(road.key, { ...road, ownerId: owners[0]?.id, portals });
        }
      }
      return [...roads.values()];
    }

    sceneryRoadFootprintClear(pose, localBox, roadKey, options = {}) {
      const footprint = localFootprint(pose, localBox), kinds = options.kinds;
      const radius = Math.hypot(footprint.bounds.max[0] - footprint.bounds.min[0], footprint.bounds.max[2] - footprint.bounds.min[2]) + 40;
      const halfWidth = options.halfWidth ?? CORRIDOR_WIDTHS.street;
      if (!kinds || kinds.includes('street') || kinds.includes('intersection') || kinds.includes('corner')) {
        for (const road of this.cityRoads(pose, radius)) {
          if (road.key === roadKey) continue;
          const segment = { ...road, id: road.key, startS: 0, endS: road.length };
          for (const corridor of this.segmentFootprints(segment, { halfWidth })) {
            if (boundsOverlap(footprint.bounds, corridor.bounds) && polygonsOverlap(footprint.polygon, corridor.polygon)) return false;
          }
        }
        for (const junction of this.cityJunctions(pose, radius)) {
          for (const heading of [0, Math.PI / 2]) {
            const direction = cardinal(heading), segment = { id: junction.key, kind: 'intersection', x: junction.x - direction.dx * CORNER_RADIUS,
              y: 0, z: junction.z - direction.dz * CORNER_RADIUS, heading, startS: 0, endS: CORNER_RADIUS * 2, length: CORNER_RADIUS * 2 };
            for (const corridor of this.segmentFootprints(segment, { halfWidth })) {
              if (boundsOverlap(footprint.bounds, corridor.bounds) && polygonsOverlap(footprint.polygon, corridor.polygon)) return false;
            }
          }
        }
      }
      for (const segment of this.segments) {
        if (['street', 'corner', 'intersection'].includes(segment.kind) || kinds && !kinds.includes(segment.kind) || !this.scenerySegmentVisible(segment)) continue;
        for (const corridor of this.segmentFootprints(segment, Number.isFinite(options.halfWidth) ? { halfWidth: options.halfWidth } : {})) {
          if (boundsOverlap(footprint.bounds, corridor.bounds) && polygonsOverlap(footprint.polygon, corridor.polygon)) return false;
        }
      }
      return true;
    }

    _geometryChanged() {
      this.geometryRevision++;
      this._routeFootprints = null;
    }

    segmentFootprints(segment, options = {}) {
      if (!segment) return [];
      let cached = this._corridorCache.get(segment);
      if (!cached) { cached = new Map(); this._corridorCache.set(segment, cached); }
      const halfWidth = options.halfWidth ?? CORRIDOR_WIDTHS[segment.kind] ?? 7.8;
      if (cached.has(halfWidth)) return cached.get(halfWidth);
      const footprints = [];
      const surface = ['street', 'corner', 'intersection'].includes(segment.kind);
      const stairs = segment.kind === 'descent' || segment.kind === 'ascent';
      // Small curved slices follow the actual outer sidewalk; a single broad
      // corner bounding box would incorrectly erase whole neighboring lots.
      const stride = segment.kind === 'corner' ? 2 : stairs ? 3 : segment.length;
      for (let start = segment.startS; start < segment.endS - 1e-8; start += stride) {
        const end = Math.min(segment.endS, start + stride), a = segmentPose(segment, start), b = segmentPose(segment, end);
        const edge = (p, side) => [p.x + Math.cos(p.heading) * halfWidth * side, p.z + Math.sin(p.heading) * halfWidth * side];
        const polygon = [edge(a, -1), edge(a, 1), edge(b, 1), edge(b, -1)];
        const minY = Math.min(a.y, b.y) + (surface ? 0 : -.9), maxY = Math.max(a.y, b.y) + (surface ? 3 : stairs ? 5 : 5.7);
        footprints.push({ segment, segmentId: segment.id, kind: segment.kind, startS: start, endS: end, polygon, bounds: polygonBounds(polygon, minY, maxY) });
      }
      cached.set(halfWidth, footprints);
      return footprints;
    }

    routeFootprints() {
      if (!this._routeFootprints) this._routeFootprints = this.segments.flatMap(segment => this.segmentFootprints(segment));
      return this._routeFootprints;
    }

    sceneryFootprintClear(pose, localBox, ownerSegmentId, options = {}) {
      const footprint = localFootprint(pose, localBox), kinds = options.kinds;
      const corridors = Number.isFinite(options.halfWidth)
        ? this.segments.flatMap(segment => this.segmentFootprints(segment, { halfWidth: options.halfWidth }))
        : this.routeFootprints();
      for (const corridor of corridors) {
        if (corridor.segmentId === ownerSegmentId || kinds && !kinds.includes(corridor.kind)) continue;
        // An old parallel incarnation that is not drawn must not clear the
        // active street's awnings and stoops as though it were a second road.
        if (!this.scenerySegmentVisible(corridor.segment, options.distance ?? this.distance)) continue;
        if (boundsOverlap(footprint.bounds, corridor.bounds) && polygonsOverlap(footprint.polygon, corridor.polygon)) return false;
      }
      return true;
    }

    sceneryLayoutDominates(candidate, owner, distance = this.distance) {
      if (typeof candidate !== 'object') candidate = this.segments.find(segment => segment.id === candidate);
      if (typeof owner !== 'object') owner = this.segments.find(segment => segment.id === owner);
      if (!candidate || !owner || candidate === owner || candidate.id === owner.id) return false;
      // Their shared bend or stair doorway intentionally belongs to both
      // pieces of one continuous route, including markings beside that seam.
      if (Math.abs(candidate.startS - owner.endS) < 1e-5 || Math.abs(owner.startS - candidate.endS) < 1e-5) return false;
      const rank = segment => Math.max(segment.startS - distance, distance - segment.endS, 0);
      const delta = rank(candidate) - rank(owner);
      return delta < -1e-5 || Math.abs(delta) <= 1e-5 && candidate.startS > owner.startS;
    }

    sceneryLayoutClear(pose, localBox, ownerSegmentId, options = {}) {
      const owner = this.segments.find(segment => segment.id === ownerSegmentId);
      if (!owner) return true;
      const distance = options.distance ?? this.distance;
      const kinds = options.kinds || ['street', 'corner', 'intersection', 'descent', 'ascent'];
      const halfWidth = Number.isFinite(options.halfWidth) ? options.halfWidth : 4.55;
      // Asphalt and paint can lie a few centimetres below the route plane.
      // Give this comparison a thin surface envelope, rather than relying on
      // decorative-body heights or creating any raised rendering geometry.
      const surfaceY = Number(options.surfaceY) || 0;
      const tolerance = Math.max(SCENERY_EPSILON * 2, Number(options.surfaceTolerance) || .12);
      const footprint = localFootprint(pose, { ...localBox, bottom: surfaceY - tolerance, top: surfaceY + tolerance });
      for (const candidate of this.segments) {
        if (!kinds.includes(candidate.kind) || !this.sceneryLayoutDominates(candidate, owner, distance) || !this.scenerySegmentVisible(candidate, distance)) continue;
        for (const corridor of this.segmentFootprints(candidate, { halfWidth })) {
          if (boundsOverlap(footprint.bounds, corridor.bounds) && polygonsOverlap(footprint.polygon, corridor.polygon)) return false;
        }
      }
      return true;
    }

    segmentsOverlap(first, second, options = {}) {
      if (!first || !second || first === second || first.id === second.id) return false;
      const epsilon = Number.isFinite(options.epsilon) ? options.epsilon : SCENERY_EPSILON;
      const footprintOptions = options.roadOnly ? { halfWidth: 4.55 } : {};
      const firstOptions = Number.isFinite(options.firstHalfWidth) ? { halfWidth: options.firstHalfWidth } : footprintOptions;
      const secondOptions = Number.isFinite(options.secondHalfWidth) ? { halfWidth: options.secondHalfWidth } : footprintOptions;
      for (const a of this.segmentFootprints(first, firstOptions)) for (const b of this.segmentFootprints(second, secondOptions)) {
        if (boundsOverlap(a.bounds, b.bounds, epsilon) && polygonsOverlap(a.polygon, b.polygon, epsilon)) return true;
      }
      return false;
    }

    scenerySegmentVisible(segment, distance = this.distance) {
      if (!segment) return false;
      this._prepareSceneryVisibility(distance);
      if (this._scenerySegmentVisibility.has(segment)) return this._scenerySegmentVisibility.get(segment);
      const surface = ['street', 'corner', 'intersection'].includes(segment.kind);
      const stairs = segment.kind === 'descent' || segment.kind === 'ascent';
      const rank = candidate => Math.max(candidate.startS - distance, distance - candidate.endS, 0);
      const currentRank = rank(segment);
      for (const candidate of this.segments) {
        if (candidate === segment || candidate.id === segment.id) continue;
        const otherSurface = ['street', 'corner', 'intersection'].includes(candidate.kind);
        // Normal underground halls remain below surface buildings. A passed
        // stair mouth also occupies street level and can obstruct a later turn.
        const obsoleteStairMouth = stairs && otherSurface && segment.endS < distance;
        if (surface !== otherSurface && !obsoleteStairMouth) continue;
        // A perpendicular cross street remains part of the visible city. The
        // renderer opens its curbs at the crossing instead of erasing a block.
        if (surface && !coincidentSurfaceRoads(segment, candidate)) continue;
        const otherRank = rank(candidate);
        if (otherRank > ITEM_RETAIN_DISTANCE || otherRank > currentRank || otherRank === currentRank && candidate.startS <= segment.startS) continue;
        // Direct connections intentionally meet at the same doorway/corner.
        if (Math.abs(candidate.startS - segment.endS) < 1e-5 || Math.abs(segment.startS - candidate.endS) < 1e-5) continue;
        const overlapOptions = obsoleteStairMouth ? { secondHalfWidth: 4.55 } : { roadOnly: surface };
        if (this.segmentsOverlap(segment, candidate, overlapOptions)) { this._scenerySegmentVisibility.set(segment, false); return false; }
      }
      this._scenerySegmentVisibility.set(segment, true);
      return true;
    }

    _prepareSceneryVisibility(distance) {
      // Changes of the nearest route incarnation are infrequent. A small
      // travelled-distance bucket avoids repeating polygon comparisons for
      // every chunk and hazard on every animation frame.
      const stamp = this.geometryRevision + ':' + Math.floor(distance / 8);
      if (stamp === this._sceneryVisibilityStamp) return;
      this._sceneryVisibilityStamp = stamp;
      this._scenerySegmentVisibility = new WeakMap();
      this._sceneryItemVisibility = new WeakMap();
    }

    sceneryItemVisible(item, distance = this.distance) {
      if (!item || item.hit) return false;
      // This is a render filter: future hazards and every simulation hit test
      // retain the original safe-row rules. Only old scenery can be hidden.
      if (item.s >= distance - 8) return true;
      this._prepareSceneryVisibility(distance);
      if (this._sceneryItemVisibility.has(item)) return this._sceneryItemVisibility.get(item);
      const owner = this._segmentAt(item.s);
      if (!owner) return false;
      const at = segmentPose(owner, item.s, (item.lane - 1) * LANE_WIDTH);
      const footprint = localFootprint(at, { left: -1, right: 1, front: -2, back: 2, bottom: -.05, top: 2.6 });
      const oldRank = Math.abs(item.s - distance);
      for (const candidate of this.segments) {
        const rank = Math.max(candidate.startS - distance, distance - candidate.endS, 0);
        if (candidate === owner || candidate.id === owner.id || rank > ITEM_RETAIN_DISTANCE || rank >= oldRank) continue;
        if (Math.abs(candidate.startS - owner.endS) < 1e-5 || Math.abs(owner.startS - candidate.endS) < 1e-5) continue;
        const surface = ['street', 'corner', 'intersection'].includes(candidate.kind);
        for (const corridor of this.segmentFootprints(candidate, surface ? { halfWidth: 4.55 } : {})) {
          if (boundsOverlap(footprint.bounds, corridor.bounds) && polygonsOverlap(footprint.polygon, corridor.polygon)) { this._sceneryItemVisibility.set(item, false); return false; }
        }
      }
      this._sceneryItemVisibility.set(item, true);
      return true;
    }

    update(dt, input = {}) {
      this._readInput(input);
      if (this.phase !== 'playing') return;
      // Fixed simulation steps keep turns, jump arcs and hit tests stable across frame rates.
      const elapsed = Number(dt);
      this._accumulator += Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
      while (this._accumulator + 1e-9 >= STEP && this.phase === 'playing') {
        this._accumulator -= STEP;
        this._step(STEP);
      }
    }

    _readInput(input) {
      const direction = Number(input.steer || input.horizontal || 0) || (input.left ? -1 : input.right ? 1 : 0);
      const held = {
        direction: Math.sign(direction),
        jump: Boolean(input.jump || input.action),
        duck: Boolean(input.duck || input.slide),
        route: input.route || null
      };
      if (held.direction && held.direction !== this._inputHeld.direction) this.steer(held.direction);
      if (held.jump && !this._inputHeld.jump) this.action();
      if (held.duck && !this._inputHeld.duck) this.duck();
      if (held.route && held.route !== this._inputHeld.route) this.chooseRoute(held.route);
      this._inputHeld = held;
    }

    _step(dt) {
      const previous = {
        s: this.distance,
        lateral: this.lateral,
        jumpHeight: this.jumpHeight,
        slide: this.slide
      };
      this.time += dt;
      this.speed = Math.min(22, 12 + this.time * 0.055);
      this.distance += this.speed * dt;
      this.lateral = lerp(this.lateral, (this.lane - 1) * LANE_WIDTH, 1 - Math.exp(-14 * dt));
      this.jump = Math.max(0, this.jump - dt);
      const jumpProgress = this.jump > 0 ? 1 - this.jump / JUMP_DURATION : 0;
      this.jumpHeight = this.jump > 0 ? 4 * JUMP_PEAK * jumpProgress * (1 - jumpProgress) : 0;
      this.slide = Math.max(0, this.slide - dt);
      this.invulnerable = Math.max(0, this.invulnerable - dt);

      for (const junction of this._junctions) {
        if (!junction.crossed && previous.s <= junction.atS && this.distance > junction.atS) {
          junction.crossed = true;
          if (junction.selected === 'left' || junction.selected === 'right') this.turns++;
          if (junction.selected === 'subway') this.subwayVisits++;
        }
      }
      this._ensurePath(this.distance + 380);
      this._spawnItems(false);
      this._collide(previous);
      this.score = Math.floor(this.distance * 3) + this.stars * 25 + this.turns * 75 + this.subwayVisits * 125;
      let kept = 0;
      for (const spark of this.sparks) {
        spark.life -= dt;
        if (spark.life > 0) this.sparks[kept++] = spark;
      }
      this.sparks.length = kept;
      kept = 0;
      let pose;
      for (const item of this.items) {
        if (item.s <= this.distance - PATH_RETAIN_DISTANCE) continue;
        if (item.s <= this.distance - ITEM_RETAIN_DISTANCE) {
          pose ||= this.pose;
          const at = this.poseAt(item.s, (item.lane - 1) * LANE_WIDTH);
          const dx = at.x - pose.x, dy = at.y - pose.y, dz = at.z - pose.z;
          if (dx * dx + dy * dy + dz * dz > ITEM_RETAIN_DISTANCE * ITEM_RETAIN_DISTANCE) continue;
        }
        this.items[kept++] = item;
      }
      this.items.length = kept;
      this._pruneHistory();
      if (this.lives <= 0) this._finish();
    }

    _pruneHistory() {
      if (this.distance < this._nextHistoryPrune) return;
      this._nextHistoryPrune = this.distance + HISTORY_PRUNE_INTERVAL;
      const cutoff = this.distance - PATH_RETAIN_DISTANCE;
      let removed = 0;
      while (removed < this.segments.length - 1 && this.segments[removed].endS < cutoff) removed++;
      if (removed) { this.segments.splice(0, removed); this._geometryChanged(); }
      removed = 0;
      while (removed < this._junctions.length - 1 && this._junctions[removed].crossed && this._junctions[removed].atS < cutoff) removed++;
      if (removed) this._junctions.splice(0, removed);
      for (const row of this._spawnedRows) {
        if (52 + row * 14 < cutoff) this._spawnedRows.delete(row);
      }
    }

    _appendSegment(kind, length, start, extra = {}) {
      const previous = this.segments[this.segments.length - 1];
      const startS = previous ? previous.endS : 0;
      const surfaceStart = previous ? previous.surfaceEnd : 0;
      const surfaceEnd = surfaceStart + (['street', 'corner', 'intersection'].includes(kind) ? length : 0);
      const district = extra.roadFrom && extra.roadTo
        ? gridRoad(extra.roadFrom, extra.roadTo).district
        : (start.district || districtAtPosition(start));
      const segment = {
        id: this._nextSegmentId++, kind,
        startS, endS: startS + length, length,
        x: start.x, y: start.y, z: start.z, heading: start.heading,
        district, surfaceStart, surfaceEnd,
        ...extra
      };
      this.segments.push(segment);
      this._geometryChanged();
      return segment;
    }

    _endPose() {
      const last = this.segments[this.segments.length - 1];
      return this.poseAt(last.endS);
    }

    _appendJunction(center) {
      const street = this.segments[this.segments.length - 1];
      const previous = this._junctions[this._junctions.length - 1];
      const junction = {
        id: this._nextJunctionId++, index: previous ? previous.index + 1 : 0, atS: street.endS,
        decisionS: street.endS - ROUTE_APPROACH_DISTANCE,
        ...center, selected: 'straight', chosen: false, crossed: false
      };
      street.junctionId = junction.id;
      street.junctionKey = junction.key;
      this._junctions.push(junction);
      return junction;
    }

    _continueFrom(junction, route) {
      let start = this._endPose();
      if (route === 'left' || route === 'right') {
        const turnAngle = (route === 'left' ? -1 : 1) * Math.PI / 2;
        this._appendSegment('corner', CORNER_RADIUS * Math.PI / 2, start, { turnAngle, district: junction.district, junctionKey: junction.key, junctionCenter: gridJunction(junction.gx, junction.gz) });
        start = this._endPose();
      } else if (route === 'subway') {
        const direction = cardinal(start.heading), exitCenter = gridJunction(junction.gx + direction.dx, junction.gz + direction.dz);
        const extra = { stationKey: junction.key, district: junction.district };
        this._appendSegment('descent', 30, start, { ...extra, rise: -6, portalKey: junction.key + ':entry:' + direction.dx + ':' + direction.dz });
        this._appendSegment('station', 100, this._endPose(), extra);
        this._appendSegment('tunnel', GRID_SPACING + CORNER_RADIUS * 2 - 160, this._endPose(), extra);
        this._appendSegment('ascent', 30, this._endPose(), { ...extra, rise: 6, portalKey: exitCenter.key + ':exit:' + direction.dx + ':' + direction.dz });
        start = this._endPose();
        junction = { ...junction, ...exitCenter };
      } else {
        this._appendSegment('intersection', CORNER_RADIUS * 2, start, { district: junction.district, junctionKey: junction.key, junctionCenter: gridJunction(junction.gx, junction.gz) });
        start = this._endPose();
      }
      const direction = cardinal(start.heading), from = gridJunction(junction.gx, junction.gz), to = gridJunction(from.gx + direction.dx, from.gz + direction.dz);
      // Exact grid coordinates prevent accumulated trigonometric roundoff
      // across many laps while meeting the curved route to floating precision.
      start = { ...start, x: from.x + direction.dx * CORNER_RADIUS, y: 0, z: from.z + direction.dz * CORNER_RADIUS };
      this._appendSegment('street', GRID_SPACING - CORNER_RADIUS * 2, start, { roadKey: gridRoad(from, to).key, roadFrom: from, roadTo: to });
      this._appendJunction(to);
    }

    _ensurePath(aheadS) {
      while (this.segments[this.segments.length - 1].endS < aheadS) {
        this._continueFrom(this._junctions[this._junctions.length - 1], 'straight');
      }
    }

    _replan(junction, route) {
      // Replace only untravelled links. Street positions, junction centres,
      // districts and the approach deadline are independent of choice timing.
      const previousBranchS = junction.atS;
      this.segments = this.segments.filter(segment => segment.endS <= previousBranchS + 0.00001);
      this.routeRevision++;
      this._geometryChanged();
      this._junctions = this._junctions.filter(candidate => candidate.index <= junction.index);
      this.items = this.items.filter(item => item.s < previousBranchS);
      for (const row of this._spawnedRows) {
        if (52 + row * 14 >= previousBranchS - 2) this._spawnedRows.delete(row);
      }
      junction.selected = route;
      this._continueFrom(junction, route);
      this._ensurePath(this.distance + 380);
      this._spawnItems(false);
    }

    _spawnSafe(s) {
      const segment = this._segmentAt(s);
      if (!segment || !['street', 'station', 'tunnel'].includes(segment.kind)) return false;
      if (s - segment.startS < 18 || segment.endS - s < 28) return false;
      // The announcement precedes route-selection input. Keep the complete
      // object/body collision envelope out of it, including a recovery margin.
      for (const junction of this._junctions) {
        const begin = (junction.decisionS ?? junction.atS) - ROUTE_PREVIEW_DISTANCE - 4;
        if (s >= begin && s <= junction.atS + 12) return false;
      }
      return true;
    }

    _spawnItems(initial) {
      const minS = initial ? 40 : this.distance + 48;
      const maxS = this.distance + ITEM_SPAWN_AHEAD;
      const startRow = Math.max(0, Math.floor((minS - 52) / 14));
      const lastRow = Math.floor((maxS - 52) / 14);
      let added = false;
      for (let row = startRow; row <= lastRow; row++) {
        if (this._spawnedRows.has(row)) continue;
        const baseS = 52 + row * 14;
        if (baseS < minS) continue;
        this._spawnedRows.add(row);
        const s = baseS + (this.random() - 0.5) * 3;
        if (!this._spawnSafe(s)) continue;
        const safeCandidates = [0, 1, 2].filter(lane => Math.abs(lane - this._lastSafeLane) <= 1);
        const safeLane = safeCandidates[Math.floor(this.random() * safeCandidates.length)];
        this._lastSafeLane = safeLane;
        const blockedCandidates = [0, 1, 2].filter(lane => lane !== safeLane);
        if (this.random() < 0.5) blockedCandidates.reverse();
        const countRoll = this.random();
        const obstacleCount = row === 0 || countRoll < 0.2 ? 0 : countRoll < 0.7 ? 1 : 2;
        const kind = this.poseAt(s).kind;
        for (let i = 0; i < obstacleCount; i++) {
          const roll = this.random();
          const type = kind === 'street'
            ? (roll < 0.35 ? 'cab' : roll < 0.62 ? 'crate' : roll < 0.88 ? 'barrier' : 'sign')
            : (roll < 0.48 ? 'sign' : roll < 0.76 ? 'barrier' : 'crate');
          this.items.push({ id: this._nextItemId++, lane: blockedCandidates[i], s, type, hit: false });
        }
        this.items.push({ id: this._nextItemId++, lane: safeLane, s, type: 'star', hit: false });
        added = true;
      }
      if (added) this.items.sort((a, b) => a.s - b.s || a.id - b.id);
    }

    _collide(previous) {
      for (const item of this.items) {
        if (item.hit || item.passed) continue;
        const shape = item.type === 'star' ? { halfWidth: 0.65, halfLength: 0.35 } : HAZARDS[item.type];
        if (!shape) continue;
        const back = item.s - shape.halfLength - PLAYER_HALF_LENGTH;
        const front = item.s + shape.halfLength + PLAYER_HALF_LENGTH;
        if (previous.s > front) {
          // A missed object remains scenery on the old street. Marking it as a
          // hit would make the renderer erase it while it can still be visible.
          item.passed = true;
          continue;
        }
        if (this.distance < back || previous.s > front) continue;
        const travelled = this.distance - previous.s;
        const intervalStart = travelled > 0 ? clamp((back - previous.s) / travelled, 0, 1) : 0;
        const intervalEnd = travelled > 0 ? clamp((front - previous.s) / travelled, 0, 1) : 1;
        const laneCenter = (item.lane - 1) * LANE_WIDTH;
        const width = shape.halfWidth + PLAYER_HALF_WIDTH;
        const left = lerp(previous.lateral, this.lateral, intervalStart);
        const right = lerp(previous.lateral, this.lateral, intervalEnd);
        if (Math.max(left, right) < laneCenter - width || Math.min(left, right) > laneCenter + width) continue;
        // Evaluate the body where its sideways sweep actually enters the obstacle.
        let contact = (intervalStart + intervalEnd) / 2;
        if (Math.abs(this.lateral - previous.lateral) > 1e-8) {
          const closest = (laneCenter - previous.lateral) / (this.lateral - previous.lateral);
          contact = clamp(closest, intervalStart, intervalEnd);
        }
        if (item.type === 'star') {
          item.hit = true;
          this.stars++;
          this._spark(item, '#facc15');
          continue;
        }
        const feet = lerp(previous.jumpHeight, this.jumpHeight, contact);
        const bodyHeight = (contact < 0.5 ? previous.slide : this.slide) > 0 ? 0.7 : 1.7;
        if (feet >= shape.top || feet + bodyHeight <= shape.bottom) continue;
        if (this.invulnerable > 0) continue;
        item.hit = true;
        this.hits++;
        this.lives = Math.max(0, this.lives - 1);
        this.invulnerable = 1.4;
        this._spark(item, '#fb7185');
      }
    }

    _spark(item, color) {
      const pose = this.poseAt(item.s, (item.lane - 1) * LANE_WIDTH);
      this.sparks.push({ x: pose.x, y: pose.y + 1, z: pose.z, s: item.s, lateral: (item.lane - 1) * LANE_WIDTH, color, life: 0.5, duration: 0.5 });
    }

    revive() {
      if (this.phase !== 'over' || this.lives !== 0 || this.rewardUsed || !this.rankedResult) return false;
      this.rewardUsed = true;
      this.lives = 1;
      this.invulnerable = 3;
      this.jump = this.jumpHeight = this.slide = 0;
      this._inputHeld = {};
      this._accumulator = 0;
      this.phase = 'playing';
      return true;
    }

    _finish() {
      this.phase = 'over';
      this._accumulator = 0;
      if (this._ended) return;
      this.rankedResult = Object.freeze({ ...this.results });
      this._ended = true;
      if (typeof this.onEnd === 'function') this.onEnd(this.rankedResult);
    }
  }

  return { Model, LANE_WIDTH, CORNER_RADIUS, GRID_SPACING, GRID_ORIGIN_Z, ROUTE_NOTICE_DISTANCE, ROUTE_PREVIEW_DISTANCE, ROUTE_APPROACH_DISTANCE, JUMP_DURATION, JUMP_PEAK, SLIDE_DURATION, HAZARDS, STEP, DISTRICTS, districtAtSurfaceDistance, districtAtPosition, ITEM_SPAWN_AHEAD, ITEM_RETAIN_DISTANCE, PATH_RETAIN_DISTANCE, CORRIDOR_WIDTHS };
});
