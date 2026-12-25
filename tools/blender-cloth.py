# Blender cloth simulation -> tiny int16 grids. usage: python cloth.py <name> out.json
import bpy, sys, json, base64, struct, math, random
name, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; random.seed(4)
def obj(n, v, f): m = bpy.data.meshes.new(n); m.from_pydata(v, [], f); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
def box(n, x0, x1, y0, y1, z0, z1, bev=.03):
    v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]; f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    o = obj(n, v, f)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    c = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .008; o.collision.cloth_friction = 12; return o
def grid(nx, ny, fn): v = [fn(i / (nx - 1), j / (ny - 1)) for j in range(ny) for i in range(nx)]; f = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]; return obj('cloth', v, f)
def cloth(o, frames, q=8, pin=None, pressure=0, bend=.4, stiff=12, mass=.25, shrink=0, selfc=True):
    m = o.modifiers.new('cl', 'CLOTH'); s = m.settings; s.quality = q; s.mass = mass; s.tension_stiffness = stiff; s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.air_damping = 1.5; s.tension_damping = 6
    if shrink: s.shrink_min = shrink
    if pin: g = o.vertex_groups.new(name='p'); g.add(pin, 1, 'REPLACE'); s.vertex_group_mass = 'p'
    if pressure: s.use_pressure = True; s.uniform_pressure_force = pressure
    c = m.collision_settings; c.use_collision = True; c.distance_min = .006; c.collision_quality = 3; c.use_self_collision = selfc; c.self_distance_min = .006
    sc.frame_end = frames; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d).to_mesh(); return [tuple(v.co) for v in e.vertices]
res = {}
if name == 'blanket':  # bed: 1.5 x 2.1, mattress top .5; covers the lower two thirds and hangs over the sides
    box('mat', -.72, .72, -1.02, 1.02, .2, .5, .06); box('floor', -3, 3, -3, 3, -.1, 0, 0); hump = box('h', -.3, .22, -.8, .3, .4, .53, .05)
    nx, ny = 38, 36; o = grid(nx, ny, lambda u, v: ((u - .5) * 2.0 + .04 * math.sin(v * 7), -1.1 + v * 1.62 + .03 * math.sin(u * 9), .62 + .03 * math.sin(u * 23 + v * 5) * math.sin(v * 17))); p = cloth(o, 70, 7, bend=.6, stiff=8, selfc=False); res = dict(nx=nx, ny=ny, p=p)
elif name == 'sheet':  # hanging laundry 2.3 wide, 1.75 tall, five pegs, slack between them
    nx, ny = 44, 26; o = grid(nx, ny, lambda u, v: ((u - .5) * 2.3 + .0, .035 * math.sin(u * TAU * 5) + .01 * random.random(), 2.05 - v * 1.72)) if False else None
    TAU = 6.28318; o = grid(nx, ny, lambda u, v: ((u - .5) * 2.62, .05 * math.sin(u * 31.4) * (1 - .3 * v) + .008 * random.random(), 2.05 - v * 1.72)); pins = [0, 11, 22, 32, 43]
    for k in pins: vv = o.data.vertices[k]; vv.co.x = (k / 43 - .5) * 2.3; vv.co.y = 0
    p = cloth(o, 60, 8, pin=pins, bend=.25, stiff=10, selfc=False); res = dict(nx=nx, ny=ny, p=p)
elif name == 'table':  # tablecloth over 1.7 x 1.0 at .78
    box('t', -.8, .8, -.45, .45, .7, .78, .01); nx, ny = 44, 34; o = grid(nx, ny, lambda u, v: ((u - .5) * 2.55, (v - .5) * 1.9, .82 + .01 * math.sin(u * 19) * math.sin(v * 13))); p = cloth(o, 60, 8, bend=.35, stiff=10, selfc=False); res = dict(nx=nx, ny=ny, p=p)
elif name == 'pillow':  # two sheets sewn at the rim, inflated, then left to settle with a dent from a head
    nx, ny = 22, 17; W, H = .66, .46
    def rim(u, v): return u in (0, 1) or v in (0, 1)
    vs = []; idx = {}
    for s in (1, -1):
        for j in range(ny):
            for i in range(nx):
                r = i in (0, nx - 1) or j in (0, ny - 1); key = (i, j, 0 if r else s)
                if key not in idx: idx[key] = len(vs); vs.append(((i / (nx - 1) - .5) * W, (j / (ny - 1) - .5) * H, .12 + (0 if r else s * .012)))
    G = lambda i, j, s: idx[(i, j, 0 if (i in (0, nx - 1) or j in (0, ny - 1)) else s)]; f = []
    for j in range(ny - 1):
        for i in range(nx - 1): f.append((G(i, j, 1), G(i + 1, j, 1), G(i + 1, j + 1, 1), G(i, j + 1, 1))); f.append((G(i, j, -1), G(i, j + 1, -1), G(i + 1, j + 1, -1), G(i + 1, j, -1)))
    o = obj('cloth', vs, f); box('floor', -2, 2, -2, 2, -.1, 0, 0); P = cloth(o, 45, 8, pressure=float(__import__("os").environ.get("PR","20")), bend=.3, stiff=6, mass=.12, selfc=False); p = [P[G(i, j, 1)] for j in range(ny) for i in range(nx)]; b = [P[G(i, j, -1)] for j in range(ny) for i in range(nx)]
    res = dict(nx=nx, ny=ny, p=p); res['b'] = [min(q[2] for q in b)]
P = res['p']; zs = [q[2] for q in P]; print(name, res['nx'], res['ny'], 'z', min(zs), max(zs), 'x', min(q[0] for q in P), max(q[0] for q in P), 'y', min(q[1] for q in P), max(q[1] for q in P))
# game axes: x right, y up, z depth
data = struct.pack('<%dh' % (len(P) * 3), *[max(-32767, min(32767, round(c * 10000))) for q in P for c in (q[0], q[2], q[1])]); json.dump({'nx': res['nx'], 'ny': res['ny'], 'd': base64.b64encode(data).decode()}, open(out, 'w'))
