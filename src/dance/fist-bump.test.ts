import { describe, expect, it } from "vitest";
import {
  EXTEND_SECONDS,
  HOLD_SECONDS,
  TOTAL_SECONDS,
  bumpContact,
  bumpPose,
  canBump,
  contactFraction,
  envelopeAt,
  facingYaw,
  axialReach,
  maxSeparation,
  resolveContact,
  twistFor,
  twistOf,
  separationOf,
  localPartner,
  SELF,
} from "./fist-bump";
import {
  armMetrics,
  armPose,
  gripHeight,
  localHeight,
  upperArmStrain,
  type ArmMetrics,
  type Placement,
} from "./arm-pose";
import {
  EMBER_DEFAULTS,
  MYCO_DEFAULTS,
  PLAYER_DEFAULTS,
  PLAYER_LOOK,
  RYAN_DEFAULTS,
  SPROUT_DEFAULTS,
  type CharacterBodyShape,
} from "../services/body-shapes";

const CAST: readonly [string, CharacterBodyShape][] = [
  ["Myco", MYCO_DEFAULTS],
  ["Ember", EMBER_DEFAULTS],
  ["Ryan", RYAN_DEFAULTS],
  ["Sprout", SPROUT_DEFAULTS],
  ["Player", PLAYER_DEFAULTS],
  ["the player in townage", PLAYER_LOOK],
];

function at(x: number, z: number, yaw = 0): Placement {
  return { x, z, yaw };
}

/**
 * The `restPose` sign of the **anatomical right** shoulder, which is the side every
 * bump here uses (the handshake convention). Facing `+z`, right is at `−x`.
 *
 * A pose needs one since ADR-0017: the shoulder is an input now, not a by-product.
 */
const RIGHT = -1;

/**
 * Where a posed arm's hand centre actually ends up, from the pose alone.
 *
 * A forearm span from the **elbow**, which is what a pose names. It used to be a whole
 * `handReach` from the arm group's origin; the difference is the undrawn upper arm, and
 * the point of the split is that it is no longer part of the drawn segment.
 */
function handOf(pose: ReturnType<typeof armPose>, m: ArmMetrics) {
  const reach = m.forearmSpan;
  return {
    x: pose.x + pose.aimX * reach,
    y: pose.y + pose.aimY * reach,
    z: pose.z + pose.aimZ * reach,
  };
}

/** The height these two meet at, under the fist bump's own vertical rule. */
function meetAt(a: ArmMetrics, b: ArmMetrics) {
  return gripHeight(a, b);
}

/** Stand the pair the fraction of their max separation apart, facing each other. */
function facingPair(a: ArmMetrics, b: ArmMetrics, frac = 0.8) {
  const sep = maxSeparation(a, b, meetAt(a, b)) * frac;
  return [at(0, 0), at(0, sep)] as const;
}

describe("envelope", () => {
  it("starts at rest and is not touching", () => {
    const e = envelopeAt(0);
    expect(e.t).toBe(0);
    expect(e.touching).toBe(false);
    expect(e.done).toBe(false);
  });

  it("reaches full extension exactly when the hold begins", () => {
    expect(envelopeAt(EXTEND_SECONDS).t).toBe(1);
    expect(envelopeAt(EXTEND_SECONDS).touching).toBe(true);
  });

  it("writes the hold exactly — no easing through contact", () => {
    // The grip's lesson: a contact window that eases is how a defect looks right
    // and measures wrong.
    for (let s = EXTEND_SECONDS; s < EXTEND_SECONDS + HOLD_SECONDS; s += 0.02) {
      expect(envelopeAt(s).t).toBe(1);
      expect(envelopeAt(s).touching).toBe(true);
    }
  });

  it("is monotonic while extending and while withdrawing", () => {
    let prev = -1;
    for (let s = 0; s <= EXTEND_SECONDS; s += 0.01) {
      const t = envelopeAt(s).t;
      expect(t).toBeGreaterThanOrEqual(prev);
      prev = t;
    }
    prev = 2;
    for (let s = EXTEND_SECONDS + HOLD_SECONDS; s <= TOTAL_SECONDS; s += 0.01) {
      const t = envelopeAt(s).t;
      expect(t).toBeLessThanOrEqual(prev + 1e-9);
      prev = t;
    }
  });

  it("finishes at rest, and stays done", () => {
    expect(envelopeAt(TOTAL_SECONDS).done).toBe(true);
    expect(envelopeAt(TOTAL_SECONDS).t).toBe(0);
    expect(envelopeAt(TOTAL_SECONDS + 10).done).toBe(true);
  });

  it("never leaves 0..1", () => {
    for (let s = -1; s < TOTAL_SECONDS + 1; s += 0.01) {
      const t = envelopeAt(s).t;
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThanOrEqual(1);
    }
  });

  it("fills a caller-owned result, allocating nothing", () => {
    const out = { t: 0, touching: false, done: false };
    expect(envelopeAt(EXTEND_SECONDS, out)).toBe(out);
    expect(out.touching).toBe(true);
  });
});

describe("reach", () => {
  it.each(CAST)("%s can bump themselves at a plausible distance", (_n, shape) => {
    const m = armMetrics(shape);
    const h = meetAt(m, m);
    expect(maxSeparation(m, m, h)).toBeGreaterThan(0);
    expect(canBump(m, m, at(0, 0), at(0, maxSeparation(m, m, h) * 0.9), h)).toBe(true);
  });

  it("declines a bump that is out of reach", () => {
    const a = armMetrics(PLAYER_DEFAULTS);
    const b = armMetrics(SPROUT_DEFAULTS);
    const h = meetAt(a, b);
    const tooFar = maxSeparation(a, b, h) * 1.01;
    expect(canBump(a, b, at(0, 0), at(0, tooFar), h)).toBe(false);
    expect(resolveContact(bumpContact(), a, b, at(0, 0), at(0, tooFar)).reachable).toBe(false);
  });

  it("measures separation on the floor, ignoring yaw", () => {
    expect(separationOf(at(0, 0, 1.2), at(3, 4, -2))).toBeCloseTo(5, 10);
  });
});

describe("where the fists meet", () => {
  it("splits an even pair down the middle", () => {
    const m = armMetrics(MYCO_DEFAULTS);
    expect(contactFraction(m, m, meetAt(m, m))).toBeCloseTo(0.5, 12);
  });

  it("makes the longer arm cover more of the gap", () => {
    // The dancer-size brief's rule, falling out of the split rather than deferred:
    // the character who *can* reach further is the one who does.
    const child = armMetrics(SPROUT_DEFAULTS);
    const adult = armMetrics(RYAN_DEFAULTS);
    const longer = adult.handReach > child.handReach ? adult : child;
    const shorter = longer === adult ? child : adult;

    const reach = maxSeparation(longer, shorter, meetAt(longer, shorter));
    const [pl, ps] = [at(0, 0), at(0, reach * 0.9)];
    const c = resolveContact(bumpContact(), longer, shorter, pl, ps);

    const fromLonger = Math.hypot(c.x - pl.x, c.z - pl.z);
    const fromShorter = Math.hypot(c.x - ps.x, c.z - ps.z);
    expect(fromLonger).toBeGreaterThan(fromShorter);
  });

  it("puts the contact point between them, on the line", () => {
    const a = armMetrics(PLAYER_DEFAULTS);
    const b = armMetrics(EMBER_DEFAULTS);
    const [pa, pb] = facingPair(a, b);
    const c = resolveContact(bumpContact(), a, b, pa, pb);
    const total = Math.hypot(c.x - pa.x, c.z - pa.z) + Math.hypot(c.x - pb.x, c.z - pb.z);
    expect(total).toBeCloseTo(c.separation, 10);
  });

  it("shares one height, which is the grip's", () => {
    const a = armMetrics(PLAYER_DEFAULTS);
    const b = armMetrics(SPROUT_DEFAULTS);
    const [pa, pb] = facingPair(a, b);
    expect(resolveContact(bumpContact(), a, b, pa, pb).height).toBe(gripHeight(a, b));
  });

  it("points each direction back at its own character", () => {
    const a = armMetrics(MYCO_DEFAULTS);
    const b = armMetrics(EMBER_DEFAULTS);
    const [pa, pb] = facingPair(a, b);
    const c = resolveContact(bumpContact(), a, b, pa, pb);
    // Stepping from the contact point along dirA must get closer to a.
    const near = Math.hypot(c.x + c.dirAX * 0.01 - pa.x, c.z + c.dirAZ * 0.01 - pa.z);
    expect(near).toBeLessThan(Math.hypot(c.x - pa.x, c.z - pa.z));
    expect(c.dirBX).toBeCloseTo(-c.dirAX, 12);
    expect(c.dirBZ).toBeCloseTo(-c.dirAZ, 12);
  });

  it("survives two characters standing in exactly the same spot", () => {
    const m = armMetrics(MYCO_DEFAULTS);
    const c = resolveContact(bumpContact(), m, m, at(2, 2, 0), at(2, 2, Math.PI));
    expect(Number.isFinite(c.x)).toBe(true);
    expect(Number.isFinite(c.z)).toBe(true);
    expect(Math.hypot(c.dirAX, c.dirAZ)).toBeCloseTo(1, 10);
  });
});

describe("the fists actually touch", () => {
  // The property the whole module exists for, asserted as a number rather than
  // judged by camera angle — this repo's arm work has been wrong by eye three times
  // with green tests behind it.
  it.each(CAST)("%s bumping every castmate leaves hands exactly touching", (_n, shape) => {
    const a = armMetrics(shape);
    for (const [, other] of CAST) {
      const b = armMetrics(other);
      const [pa, pb] = facingPair(a, b);
      const c = resolveContact(bumpContact(), a, b, pa, pb);

      const poseA = bumpPose(armPose(), a, c, c.dirAX, c.dirAZ, RIGHT);
      const poseB = bumpPose(armPose(), b, c, c.dirBX, c.dirBZ, RIGHT);
      const ha = handOf(poseA, a);
      const hb = handOf(poseB, b);

      const gap = Math.hypot(ha.x - hb.x, ha.y - hb.y, ha.z - hb.z);
      expect(gap).toBeCloseTo(a.handRadius + b.handRadius, 10);
    }
  });

  it("holds both fists at the shared height", () => {
    const a = armMetrics(PLAYER_DEFAULTS);
    const b = armMetrics(SPROUT_DEFAULTS);
    const [pa, pb] = facingPair(a, b);
    const c = resolveContact(bumpContact(), a, b, pa, pb);
    const ha = handOf(bumpPose(armPose(), a, c, c.dirAX, c.dirAZ, RIGHT), a);
    const hb = handOf(bumpPose(armPose(), b, c, c.dirBX, c.dirBZ, RIGHT), b);
    expect(ha.y).toBeCloseTo(c.height, 10);
    expect(hb.y).toBeCloseTo(c.height, 10);
  });

  it("keeps touching as the pair drifts, which is why it is per-frame", () => {
    const a = armMetrics(MYCO_DEFAULTS);
    const b = armMetrics(EMBER_DEFAULTS);
    const c = bumpContact();
    const full = maxSeparation(a, b, meetAt(a, b));
    for (let sep = full * 0.4; sep < full; sep += 0.03) {
      resolveContact(c, a, b, at(0, 0), at(0, sep));
      const ha = handOf(bumpPose(armPose(), a, c, c.dirAX, c.dirAZ, RIGHT), a);
      const hb = handOf(bumpPose(armPose(), b, c, c.dirBX, c.dirBZ, RIGHT), b);
      const gap = Math.hypot(ha.x - hb.x, ha.y - hb.y, ha.z - hb.z);
      expect(gap).toBeCloseTo(a.handRadius + b.handRadius, 10);
    }
  });

  // 🔴 **This replaces "aims both arms horizontally", which is no longer true and was
  // never the property that mattered.** A horizontal forearm was what the one-segment
  // model produced when it forced the arm along the contact axis, and forcing it is what
  // dragged the shoulder off the body. Under ADR-0017 the forearm tilts by whatever the
  // elbow needs, and what has to hold instead is that the arm is still *attached*.
  const keepsArmOnShoulder = (shape: CharacterBodyShape) => {
    const a = armMetrics(shape);
    const b = armMetrics(PLAYER_DEFAULTS);
    const full = maxSeparation(a, b, meetAt(a, b));
    const c = bumpContact();
    for (let sep = full * 0.3; sep <= full; sep += 0.02) {
      resolveContact(c, a, b, at(0, 0), at(0, sep));
      const pose = bumpPose(armPose(), a, c, c.dirAX, c.dirAZ, RIGHT);
      // The elbow is exactly one upper arm from the shoulder — no stretch, no slide.
      expect(upperArmStrain(pose, a, RIGHT)).toBeCloseTo(0, 10);
      const dx = pose.x - RIGHT * a.restX;
      const dy = pose.y - a.restY;
      expect(Math.hypot(dx, dy, pose.z - a.restZ)).toBeCloseTo(a.elbowReach, 10);
    }
  };
  it.each(CAST.filter(([name]) => name !== "Myco"))("keeps %s's arm on their shoulder at every reach", (_n, shape) => {
    keepsArmOnShoulder(shape);
  });
  // ⏳ Known finding, kept as `it.fails` (2026-10-31): vitest reports it red the day it passes, which is when to re-pin it.
  // Myco's 2026-09-20 arm: `upperArmStrain` reaches 0.1135 (elbowReach 0.33 → 0.10), so the authored
  // contact is past what her upper arm can make (journal 2026-09-20-2, kind C). Waits on choosing
  // her accommodation for the bump.
  it.fails("keeps Myco's arm on their shoulder at every reach", () => {
    keepsArmOnShoulder(MYCO_DEFAULTS);
  });

  it("stretches the undrawn upper arm rather than dropping the hand, past reach", () => {
    // Reach is a rule a move chooses, not a gate the geometry imposes (ADR-0016/0017), so
    // beyond it the hand still lands where it was authored and the strain says by how
    // much. This is the reading a lobbed fist will need.
    const a = armMetrics(PLAYER_DEFAULTS);
    const b = armMetrics(RYAN_DEFAULTS);
    const h = meetAt(a, b);
    const tooFar = maxSeparation(a, b, h) * 1.4;
    const c = resolveContact(bumpContact(), a, b, at(0, 0), at(0, tooFar));
    const pose = bumpPose(armPose(), a, c, c.dirAX, c.dirAZ, RIGHT);
    const hand = handOf(pose, a);
    expect(Math.hypot(hand.x - c.x, hand.z - c.z)).toBeCloseTo(a.handRadius, 10);
    expect(upperArmStrain(pose, a, RIGHT)).toBeGreaterThan(0);
  });

  it("fills a caller-owned pose", () => {
    const a = armMetrics(MYCO_DEFAULTS);
    const c = resolveContact(bumpContact(), a, a, at(0, 0), at(0, 0.5));
    const out = armPose();
    expect(bumpPose(out, a, c, c.dirAX, c.dirAZ, RIGHT)).toBe(out);
  });
});

describe("the local frame", () => {
  // The rig write is local -- arm.position on a group parented to the character -- so
  // the pose has to be. Same conversion poseArms does, pulled out so resolveContact is
  // reused rather than duplicated.
  it("puts a partner dead ahead on +z when the character faces +z", () => {
    const l = localPartner(at(0, 0), at(2, 3, 0), at(2, 5, 0));
    expect(l.x).toBeCloseTo(0, 10);
    expect(l.z).toBeCloseTo(2, 10);
  });

  it("rotates the offset by the character's own yaw", () => {
    // Facing +x (yaw = PI/2), a partner at world +z is on the character's right.
    const l = localPartner(at(0, 0), at(0, 0, Math.PI / 2), at(0, 2, 0));
    expect(l.x).toBeCloseTo(-2, 10);
    expect(l.z).toBeCloseTo(0, 10);
  });

  it("preserves separation, whatever the yaw", () => {
    for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.3) {
      const l = localPartner(at(0, 0), at(1, -2, yaw), at(4, 2, 0));
      expect(Math.hypot(l.x, l.z)).toBeCloseTo(5, 10);
    }
  });

  it("gives the same contact in either frame, just expressed differently", () => {
    const a = armMetrics(PLAYER_DEFAULTS);
    const b = armMetrics(RYAN_DEFAULTS);
    const self = at(3, -1, 0.7);
    const partner = at(3.4, -0.6, 2.2);

    const world = resolveContact(bumpContact(), a, b, self, partner);
    const local = resolveContact(bumpContact(), a, b, SELF, localPartner(at(0, 0), self, partner));

    expect(local.separation).toBeCloseTo(world.separation, 10);
    expect(local.height).toBeCloseTo(world.height, 10);
    expect(local.reachable).toBe(world.reachable);
    // The contact sits the same distance from the character in both frames.
    expect(Math.hypot(local.x, local.z)).toBeCloseTo(
      Math.hypot(world.x - self.x, world.z - self.z),
      10,
    );
  });

  it("still leaves the fists touching when posed from the local frame", () => {
    const a = armMetrics(PLAYER_DEFAULTS);
    const b = armMetrics(MYCO_DEFAULTS);
    const self = at(-2, 5, 1.1);
    const partner = at(-1.7, 5.3, -0.4);

    const ca = resolveContact(bumpContact(), a, b, SELF, localPartner(at(0, 0), self, partner));
    const cb = resolveContact(bumpContact(), b, a, SELF, localPartner(at(0, 0), partner, self));
    const ha = handOf(bumpPose(armPose(), a, ca, ca.dirAX, ca.dirAZ, RIGHT), a);
    const hb = handOf(bumpPose(armPose(), b, cb, cb.dirAX, cb.dirAZ, RIGHT), b);

    // Each hand is its own radius from its own contact point, in its own frame.
    expect(Math.hypot(ha.x - ca.x, ha.z - ca.z)).toBeCloseTo(a.handRadius, 10);
    expect(Math.hypot(hb.x - cb.x, hb.z - cb.z)).toBeCloseTo(b.handRadius, 10);
    expect(ha.y).toBeCloseTo(hb.y, 10);
  });
});

describe("rig frames — the fists have to meet in the world, not each in its own rig", () => {
  // `Player`'s group sits at `BASE_Y` 0.75 with `PLAYER_BODY_CENTER_Y` 0; `Npc`'s sits at
  // 0 with `NPC_BODY_CENTER_Y` 0.5. Before `ArmMetrics` carried `rigOriginY`, `gripHeight`
  // averaged two rig-*local* elbows and both characters wrote that number as a local Y —
  // so the fists ended up exactly one rig offset apart vertically, the player's up at the
  // NPC's head. Every existing assertion above passes either way, because they all build
  // their pair with the default `rigOriginY` of 0, which is the only pairing `DanceFloor`
  // has. That is what made this survive a green suite and a watch.
  const PLAYER_RIG_Y = 0.75;
  const NPC_RIG_Y = 0;

  const player = armMetrics(PLAYER_DEFAULTS, 0, PLAYER_RIG_Y, "closed");
  const npc = armMetrics(RYAN_DEFAULTS, 0.5, NPC_RIG_Y, "closed");

  /** Both sides posed, each in its own local frame, the way the driver does it. */
  function poseBoth() {
    const [pa, pb] = facingPair(player, npc);
    const ca = resolveContact(bumpContact(), player, npc, SELF, localPartner(at(0, 0), pa, pb));
    const cb = resolveContact(bumpContact(), npc, player, SELF, localPartner(at(0, 0), pb, pa));
    return {
      player: bumpPose(armPose(), player, ca, ca.dirAX, ca.dirAZ, RIGHT),
      npc: bumpPose(armPose(), npc, cb, cb.dirAX, cb.dirAZ, RIGHT),
    };
  }

  // 🔴 **Both of these used to measure the pose's own `y` and now measure the hand's**,
  // because ADR-0017 changed what a pose's `y` *is*: the elbow, not the arm group's
  // origin. Two elbows solved from two different shoulders have no reason to share a
  // height and do not; the **fists** are what have to meet, which is what these were
  // always trying to say. The rig-frame defect they were written for is unaffected —
  // swap `localHeight` back out of `bumpPose` and they fail again by 0.75.
  it("puts both fists at the same height in world space", () => {
    const p = poseBoth();
    const playerWorldY = player.rigOriginY + handOf(p.player, player).y;
    const npcWorldY = npc.rigOriginY + handOf(p.npc, npc).y;
    expect(playerWorldY).toBeCloseTo(npcWorldY, 10);
  });

  it("writes different local heights to do it — the offset is the rig difference", () => {
    // The assertion that would have failed before the fix, where both were identical.
    const p = poseBoth();
    const localGap = handOf(p.npc, npc).y - handOf(p.player, player).y;
    expect(localGap).toBeCloseTo(PLAYER_RIG_Y - NPC_RIG_Y, 10);
  });

  it("gripHeight answers in world space", () => {
    const grounded = armMetrics(PLAYER_DEFAULTS, 0, 0, "closed");
    expect(gripHeight(player, npc) - gripHeight(grounded, npc)).toBeCloseTo(PLAYER_RIG_Y / 2, 10);
  });

  it("localHeight round-trips", () => {
    expect(player.rigOriginY + localHeight(player, 1.4)).toBeCloseTo(1.4, 10);
  });

  it("leaves dancers alone — two rigs at 0 are unchanged", () => {
    const a = armMetrics(MYCO_DEFAULTS);
    const b = armMetrics(EMBER_DEFAULTS);
    expect(a.rigOriginY).toBe(0);
    expect(gripHeight(a, b)).toBe((a.elbowY + b.elbowY) / 2);
    expect(localHeight(a, gripHeight(a, b))).toBe(gripHeight(a, b));
  });
});

describe("a fist bump is bumped with fists", () => {
  // `armMetrics` measured `handRadius` off `shape.hand.open.radius` unconditionally, so a
  // closed-fist bump was solved with the open hand's size and the fists were separated by
  // the wrong amount by construction. Both radius *and* reach depend on the hand shape —
  // `handForearmGap` differs too — so this is not a cosmetic selector.
  it("sizes the hand from the named pose", () => {
    const closed = armMetrics(PLAYER_DEFAULTS, 0, 0, "closed");
    const open = armMetrics(PLAYER_DEFAULTS, 0, 0, "open");
    expect(closed.handRadius).toBe(PLAYER_DEFAULTS.hand.closed.radius);
    expect(open.handRadius).toBe(PLAYER_DEFAULTS.hand.open.radius);
    expect(closed.handRadius).not.toBe(open.handRadius);
  });

  // Reach is measured to the hand's *centre*, so it moves with `handForearmGap + radius`.
  // Asserted as that invariant rather than as "closed differs from open", because on
  // PLAYER_DEFAULTS the two happen to coincide exactly (0.005 + 0.09 = 0.025 + 0.07) — a
  // property of one authored body, and a test written against it would have passed with
  // the pose not threaded through at all.
  it.each(CAST)("reaches to the named hand's centre — %s", (_name, shape) => {
    const closed = armMetrics(shape, 0, 0, "closed");
    const open = armMetrics(shape, 0, 0, "open");
    const span = (h: typeof shape.hand.open) => h.handForearmGap + h.radius;
    expect(open.handReach - closed.handReach).toBeCloseTo(
      span(shape.hand.open) - span(shape.hand.closed),
      10,
    );
  });

  it("is not a vacuous invariant — some bodies really do reach further open", () => {
    const differs = CAST.filter(([, shape]) => {
      const closed = armMetrics(shape, 0, 0, "closed");
      const open = armMetrics(shape, 0, 0, "open");
      return Math.abs(open.handReach - closed.handReach) > 1e-6;
    });
    expect(differs.length).toBeGreaterThan(0);
  });

  it("defaults to open, so every existing caller is unchanged", () => {
    const d = armMetrics(MYCO_DEFAULTS);
    expect(d.handPose).toBe("open");
    expect(d.handRadius).toBe(MYCO_DEFAULTS.hand.open.radius);
  });

  it("lands two fists exactly their own radii apart", () => {
    const a = armMetrics(PLAYER_DEFAULTS, 0, 0, "closed");
    const b = armMetrics(RYAN_DEFAULTS, 0.5, 0, "closed");
    const [pa, pb] = facingPair(a, b);
    const c = resolveContact(bumpContact(), a, b, pa, pb);
    const ha = handOf(bumpPose(armPose(), a, c, c.dirAX, c.dirAZ, RIGHT), a);
    const hb = handOf(bumpPose(armPose(), b, c, c.dirBX, c.dirBZ, RIGHT), b);
    expect(Math.hypot(ha.x - hb.x, ha.z - hb.z)).toBeCloseTo(a.handRadius + b.handRadius, 10);
  });
});

describe("the arm is not inside out", () => {
  // Every other assertion in this file measures the **hand**, and the hand was right even
  // when the arm was mirrored about the contact point — `gripPose` reads `dir` as pointing
  // toward the partner and was being handed the direction toward self, which threw the
  // arm's origin past the contact point onto the partner's side with the aim reversed.
  // On screen: a shoulder standing at the partner's feet and a forearm pointing back
  // across the gap. Measure the **origin and the aim**, not just where the hand ends up.
  const a = armMetrics(PLAYER_DEFAULTS, 0, 0.75, "closed");
  const b = armMetrics(RYAN_DEFAULTS, 0.5, 0, "closed");

  /** `a` at the origin looking up +z, `b` in front of it. */
  function poseA(frac: number) {
    const [pa, pb] = facingPair(a, b, frac);
    const c = resolveContact(bumpContact(), a, b, SELF, localPartner(at(0, 0), pa, pb));
    return { pose: bumpPose(armPose(), a, c, c.dirAX, c.dirAZ, RIGHT), contact: c };
  }

  it.each([0.5, 0.75, 1])("aims toward the partner, not back at itself (%s of reach)", (frac) => {
    const { pose } = poseA(frac);
    // The partner is at +z, so a forward-reaching arm aims +z.
    expect(pose.aimZ).toBeGreaterThan(0);
  });

  it.each([0.5, 0.75, 1])("keeps its elbow on its own side of the contact (%s of reach)", (frac) => {
    const { pose, contact } = poseA(frac);
    expect(pose.z).toBeLessThan(contact.z);
  });

  // The assertion the old model could not have passed, and the reason it went unnoticed:
  // the quantity it got wrong — the arm's own origin — was one nothing measured, while
  // the hand, which everything measured, stayed correct. Measure the join.
  it.each([0.5, 0.75, 1])("keeps the shoulder on the body (%s of reach)", (frac) => {
    const { pose } = poseA(frac);
    expect(upperArmStrain(pose, a, RIGHT)).toBeCloseTo(0, 10);
  });

  it("still lands the hand exactly where it always did", () => {
    const { pose, contact } = poseA(0.75);
    const hand = handOf(pose, a);
    expect(Math.hypot(hand.x - contact.x, hand.z - contact.z)).toBeCloseTo(a.handRadius, 10);
  });
});

describe("facing", () => {
  it("gives the yaw that turns one character toward the other", () => {
    expect(facingYaw(at(0, 0), at(0, 1))).toBeCloseTo(0, 10);
    expect(facingYaw(at(0, 0), at(1, 0))).toBeCloseTo(Math.PI / 2, 10);
  });

  it("is opposite for the two ends of a pair", () => {
    const f = facingYaw(at(0, 0), at(3, 4));
    const r = facingYaw(at(3, 4), at(0, 0));
    expect(Math.abs(Math.atan2(Math.sin(f - r), Math.cos(f - r)))).toBeCloseTo(Math.PI, 10);
  });
});

describe("twisting toward the partner", () => {
  // ADR-0019. Ryan, on a watch that had the pair standing almost torso to torso: "we need
  // the body to twist — in a real life fist bump there is a turn towards a person."
  const player = armMetrics(PLAYER_DEFAULTS, 0, 0.75, "closed");
  const npc = armMetrics(RYAN_DEFAULTS, 0.5, 0, "closed");
  const h = gripHeight(player, npc);
  const deg = (d: number) => (d * Math.PI) / 180;

  it("buys reach, monotonically, up to a quarter turn", () => {
    let last = -Infinity;
    for (const d of [0, 10, 20, 35, 50, 70, 90]) {
      const r = axialReach(player, h, deg(d));
      expect(r).toBeGreaterThan(last);
      last = r;
    }
  });

  it("turns the lateral offset from a cost into a bonus at a quarter turn", () => {
    // Square on, the arm spends `restX` crossing the body. Side on, the shoulder *is*
    // `restX` further up the axis. That sign flip is the whole argument for twisting.
    const rise = player.rigOriginY + player.restY - h;
    const flat = Math.sqrt(player.handReach ** 2 - rise ** 2);
    expect(axialReach(player, h, 0)).toBeLessThan(flat);
    expect(axialReach(player, h, deg(90))).toBeCloseTo(flat + player.restX, 9);
  });

  it("gets the default pair past the flat limit that preceded all of this", () => {
    // The number that matters: 0.917 square-on, ~1.43 at 35°, against 1.215 for the old
    // `handReach + handReach`. Twisting is a fix, not a partial walk-back of ADR-0017.
    const square = maxSeparation(player, npc, h);
    const turned = maxSeparation(player, npc, h, deg(35), deg(35));
    expect(square).toBeLessThan(player.handReach + npc.handReach);
    expect(turned).toBeGreaterThan(player.handReach + npc.handReach);
    expect(turned / square).toBeGreaterThan(1.5);
  });

  it("twistFor is the exact inverse of axialReach", () => {
    // The solve is the law of cosines rather than a search, so this should be tight.
    for (const d of [10, 25, 35, 60]) {
      const reach = axialReach(player, h, deg(d)) + player.handRadius;
      const needed = twistFor(player, h, reach - player.handRadius, Math.PI / 2);
      expect(needed).toBeCloseTo(deg(d), 8);
    }
  });

  it("asks for no twist at all when the pair can reach squarely", () => {
    // A budget, not a pose — this is what keeps a close-up bump looking square-on.
    const easy = axialReach(player, h, 0) * 0.5;
    expect(twistFor(player, h, easy, Math.PI / 2)).toBe(0);
  });

  it("caps at the budget rather than reporting what it would need", () => {
    const far = axialReach(player, h, Math.PI / 2) * 1.5;
    expect(twistFor(player, h, far, deg(35))).toBeCloseTo(deg(35), 12);
  });

  it("never returns NaN, whatever it is asked", () => {
    for (const d of [0, 1e-9, 0.2, 5, 50]) {
      for (const max of [0, deg(35), Math.PI / 2]) {
        const t = twistFor(player, h, d, max);
        expect(Number.isFinite(t)).toBe(true);
        expect(t).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("reads a twist back off a placement, whichever way they turned", () => {
    // Derived rather than plumbed, so the reach maths agrees with the bodies whether an
    // approach turned them or the player just stopped at an angle.
    expect(twistOf(at(0, 0, 0), at(0, 1))).toBeCloseTo(0, 12);
    expect(twistOf(at(0, 0, deg(30)), at(0, 1))).toBeCloseTo(deg(30), 12);
    expect(twistOf(at(0, 0, deg(-30)), at(0, 1))).toBeCloseTo(deg(30), 12);
    // And across the ±π seam, where a subtraction would report nearly a full turn.
    expect(twistOf(at(0, 0, Math.PI - 0.1), at(0, -1))).toBeCloseTo(0.1, 12);
  });

  it("still lands the fists touching once they are turned", () => {
    // The pose maths is rig-local and the twist is rig yaw, so this should be untouched —
    // asserted because "should be untouched" is how the last three defects got in.
    const t = deg(35);
    const sep = maxSeparation(player, npc, h, t, t) * 0.9;
    const pa = at(0, 0, t);
    const pb = at(0, sep, Math.PI - t);
    const ca = resolveContact(bumpContact(), player, npc, SELF, localPartner(at(0, 0), pa, pb));
    const cb = resolveContact(bumpContact(), npc, player, SELF, localPartner(at(0, 0), pb, pa));
    const ha = handOf(bumpPose(armPose(), player, ca, ca.dirAX, ca.dirAZ, RIGHT), player);
    const hb = handOf(bumpPose(armPose(), npc, cb, cb.dirAX, cb.dirAZ, RIGHT), npc);
    expect(Math.hypot(ha.x - ca.x, ha.z - ca.z)).toBeCloseTo(player.handRadius, 10);
    expect(Math.hypot(hb.x - cb.x, hb.z - cb.z)).toBeCloseTo(npc.handRadius, 10);
    expect(upperArmStrain(bumpPose(armPose(), player, ca, ca.dirAX, ca.dirAZ, RIGHT),
      player, RIGHT)).toBeCloseTo(0, 9);
  });
});
