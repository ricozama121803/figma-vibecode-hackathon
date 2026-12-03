#!/usr/bin/env python3
"""
Generate an original Lottie animation of a hologram singer, keyframe by keyframe.

Output: public/lottie/hologram-singer.json  (play it with @lottiefiles/dotlottie-react)
Run:    python3 scripts/make_hologram_lottie.py

What's animated (3 s loop @ 30 fps):
  - body sway around the feet, head bob, free arm reaching to the crowd
  - mouth opening/closing in a singing rhythm
  - hologram flicker + a magenta "chromatic glitch" ghost that flashes offset
  - sound-wave rings pulsing out of the mic, music notes floating up
Scanlines and glow are added in CSS on top (see src/landing/HologramStage.tsx).
"""
import json
import os

FR, OP, W, H = 30, 90, 400, 500

CYAN = [0.369, 0.949, 1.0, 1]
VIOLET = [0.655, 0.545, 0.98, 1]
MAGENTA = [1.0, 0.31, 0.847, 1]
INK = [0.04, 0.02, 0.1, 1]
EASE_I = {"x": [0.42], "y": [1]}
EASE_O = {"x": [0.58], "y": [0]}


# ---------- property helpers ----------
def static(v):
    return {"a": 0, "k": v}


def anim(frames, hold=False):
    """frames: list of (t, value). value may be a number or list."""
    ks = []
    for t, v in frames:
        k = {"t": t, "s": v if isinstance(v, list) else [v]}
        if hold:
            k["h"] = 1
        else:
            k["i"], k["o"] = EASE_I, EASE_O
        ks.append(k)
    return {"a": 1, "k": ks}


def transform(p=(0, 0), a=(0, 0), s=(100, 100), r=0, o=100):
    def wrap(v):
        return v if isinstance(v, dict) else static(list(v) if isinstance(v, tuple) else v)

    return {"ty": "tr", "p": wrap(p), "a": wrap(a), "s": wrap(s), "r": wrap(r), "o": wrap(o),
            "sk": static(0), "sa": static(0)}


def group(items, name="", **tr):
    return {"ty": "gr", "nm": name, "it": items + [transform(**tr)]}


# ---------- shape helpers ----------
def smooth_path(points, closed=True, tension=0.35):
    """Catmull-Rom style smooth bezier through points."""
    n = len(points)
    ins, outs = [], []
    for i, (x, y) in enumerate(points):
        if not closed and (i == 0 or i == n - 1):
            ins.append([0, 0]); outs.append([0, 0]); continue
        px, py = points[(i - 1) % n]
        nx, ny = points[(i + 1) % n]
        dx, dy = (nx - px) * tension / 2, (ny - py) * tension / 2
        ins.append([-dx, -dy]); outs.append([dx, dy])
    return {"ty": "sh", "ks": static({"i": ins, "o": outs, "v": [list(p) for p in points], "c": closed})}


def line_path(points, closed=False):
    z = [[0, 0]] * len(points)
    return {"ty": "sh", "ks": static({"i": z, "o": z, "v": [list(p) for p in points], "c": closed})}


def ellipse(cx, cy, w, h):
    return {"ty": "el", "p": static([cx, cy]), "s": static([w, h]) if not isinstance(w, dict) else w}


def rect(cx, cy, w, h, r=0):
    return {"ty": "rc", "p": static([cx, cy]), "s": static([w, h]), "r": static(r)}


def fill(c, o=100):
    return {"ty": "fl", "c": static(c), "o": static(o) if not isinstance(o, dict) else o, "r": 1}


def stroke(c, w, o=100):
    return {"ty": "st", "c": static(c), "o": static(o) if not isinstance(o, dict) else o,
            "w": static(w), "lc": 2, "lj": 2}


def holo_gradient():
    # vertical cyan -> violet -> magenta across the figure
    return {"ty": "gf", "o": static(100), "r": 1, "t": 1,
            "s": static([200, 60]), "e": static([200, 440]),
            "g": {"p": 3, "k": static([0, *CYAN[:3], 0.5, *VIOLET[:3], 1, *MAGENTA[:3]])}}


def layer(ind, name, shapes, ip=0, op=OP, st=0, o=100, p=(W / 2, H / 2), a=(W / 2, H / 2)):
    return {"ddd": 0, "ind": ind, "ty": 4, "nm": name, "sr": 1,
            "ks": {"o": o if isinstance(o, dict) else static(o), "r": static(0),
                   "p": p if isinstance(p, dict) else static([*p, 0]),
                   "a": static([*a, 0]), "s": static([100, 100, 100])},
            "ao": 0, "shapes": shapes, "ip": ip, "op": op, "st": st, "bm": 0}


# ---------- the singer ----------
def singer_shapes(paint, arm_paint):
    """paint()/arm_paint(): fill/stroke items, so the silhouette can be reused for the glitch ghost."""
    hair = group([smooth_path([(166, 128), (160, 88), (182, 60), (220, 58), (244, 86), (246, 140),
                               (256, 182), (232, 166), (226, 124)])] + paint(), "hair")
    head = group([ellipse(200, 120, 58, 64)] + paint(), "head",
                 p=anim([(0, [0, 0]), (15, [0, 3]), (30, [0, 0]), (45, [0, 3]), (60, [0, 0]), (75, [0, 3]), (90, [0, 0])]))
    neck = group([rect(200, 162, 16, 22, 4)] + paint(), "neck")
    dress = group([smooth_path([(172, 172), (228, 172), (238, 204), (226, 282), (266, 440),
                                (134, 440), (174, 282), (162, 204)], tension=0.25)] + paint(), "dress")
    mic_arm = group([line_path([(176, 182), (146, 214), (176, 160)])] + arm_paint(), "mic arm")
    mic = group([rect(180, 150, 14, 20, 7), line_path([(178, 160), (170, 182)])] + paint(), "mic")
    free_arm = group([line_path([(224, 182), (262, 216), (302, 186)])] + arm_paint(), "free arm",
                     a=(224, 182), p=(224, 182),
                     r=anim([(0, -6), (22, 10), (45, -6), (67, 10), (90, -6)]))
    return [mic, mic_arm, free_arm, head, neck, hair, dress]


def holo_stroke(w):
    g = holo_gradient()
    g.update({"ty": "gs", "w": static(w), "lc": 2, "lj": 2, "ml": 4})
    return g


def face_shapes():
    eyes = group([
        line_path([(184, 116), (190, 120), (196, 116)]),
        line_path([(206, 116), (212, 120), (218, 116)]),
        stroke(INK, 3, 80),
    ], "eyes")
    # mouth size follows a singing rhythm
    mouth_sizes = [(0, [12, 6]), (8, [14, 16]), (14, [12, 8]), (22, [16, 18]), (30, [12, 6]),
                   (38, [14, 14]), (45, [12, 7]), (52, [16, 20]), (60, [12, 6]), (68, [14, 12]),
                   (75, [16, 18]), (84, [12, 8]), (90, [12, 6])]
    mouth = group([{"ty": "el", "p": static([200, 140]), "s": anim(mouth_sizes)}, fill(INK, 85)], "mouth")
    face = group([eyes, mouth], "face",
                 p=anim([(0, [0, 0]), (15, [0, 3]), (30, [0, 0]), (45, [0, 3]), (60, [0, 0]), (75, [0, 3]), (90, [0, 0])]))
    return [face]


def sway(items):
    return [group(items, "sway", a=(200, 440), p=(200, 440),
                  r=anim([(0, -2.5), (45, 2.5), (90, -2.5)]))]


def build():
    holo = lambda: [holo_gradient(), stroke([0.85, 1, 1, 1], 2, 70)]
    holo_arm = lambda: [holo_stroke(14)]
    ghost = lambda: [fill(MAGENTA, 100)]
    ghost_arm = lambda: [stroke(MAGENTA, 14)]

    layers = []
    ind = 1

    # Music notes floating up (top-most). Two cycles so the loop is seamless.
    def note(x):
        return [group([ellipse(x, 0, 14, 10), rect(x + 6, -14, 3, 28), line_path([(x + 7, -28), (x + 16, -20)]),
                       fill(CYAN), stroke(CYAN, 3)], "note")]

    for start, x, color_note in [(-45, 290, 0), (0, 300, 1), (15, 110, 2), (45, 290, 3), (60, 100, 4)]:
        layers.append(layer(ind, f"note {color_note}", note(x),
                            ip=max(0, start), op=min(OP, start + 60), st=start, a=(0, 0),
                            p=anim([(0, [0, 230, 0]), (60, [20 if x > 200 else -20, 80, 0])]),
                            o=anim([(0, 0), (10, 90), (45, 70), (60, 0)])))
        ind += 1

    # Sound-wave rings from the mic.
    for start in (-30, 0, 30, 60):
        ring = [group([{"ty": "el", "p": static([0, 0]), "s": anim([(0, [16, 16]), (60, [170, 170])])},
                       stroke(CYAN, 3), ], "ring")]
        layers.append(layer(ind, "wave", ring, ip=max(0, start), op=min(OP, start + 60), st=start,
                            p=(178, 150), a=(0, 0), o=anim([(0, 80), (60, 0)])))
        ind += 1

    # Face (mouth + eyes) above the body.
    layers.append(layer(ind, "face", sway(face_shapes()),
                        o=anim([(0, 95), (20, 55), (22, 95), (56, 70), (58, 95), (90, 95)], hold=True)))
    ind += 1

    # Main hologram body with flicker.
    layers.append(layer(ind, "singer", sway(singer_shapes(holo, holo_arm)),
                        o=anim([(0, 90), (20, 50), (22, 92), (40, 85), (56, 62), (58, 92), (90, 90)], hold=True)))
    ind += 1

    # Magenta chromatic-glitch ghost, offset, flashes briefly.
    layers.append(layer(ind, "glitch ghost", sway(singer_shapes(ghost, ghost_arm)),
                        p=anim([(0, [W / 2, H / 2, 0]), (20, [W / 2 + 7, H / 2, 0]), (23, [W / 2, H / 2, 0]),
                                (56, [W / 2 - 6, H / 2, 0]), (59, [W / 2, H / 2, 0])], hold=True),
                        o=anim([(0, 0), (20, 45), (23, 0), (56, 40), (59, 0)], hold=True)))
    ind += 1

    return {"v": "5.7.0", "fr": FR, "ip": 0, "op": OP, "w": W, "h": H, "nm": "Hologram Singer",
            "ddd": 0, "assets": [], "layers": layers}


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(__file__), "..", "public", "lottie", "hologram-singer.json")
    with open(out, "w") as f:
        json.dump(build(), f, separators=(",", ":"))
    print(f"wrote {os.path.normpath(out)} ({os.path.getsize(out)} bytes)")
