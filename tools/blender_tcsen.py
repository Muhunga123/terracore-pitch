"""
TerraCore TC-SEN — film-grade path-traced assembly sequence (Blender / Cycles).

Builds the sensor probe from primitives, lights it as a studio product shot,
animates a part-by-part assembly + gentle turntable, and renders a PNG sequence.

Run:
  blender -b -P tools/blender_tcsen.py -- --frames 72 --res 1080x1350 --samples 128 --out assets/frames
  blender -b -P tools/blender_tcsen.py -- --test            # 2 quick frames to check the look
"""

import bpy, sys, os, math, argparse

# ----------------------------------------------------------------------------- args
argv = sys.argv
argv = argv[argv.index("--") + 1:] if "--" in argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--frames", type=int, default=72)
ap.add_argument("--res", type=str, default="1080x1350")
ap.add_argument("--samples", type=int, default=128)
ap.add_argument("--out", type=str, default="assets/frames")
ap.add_argument("--test", action="store_true")
args = ap.parse_args(argv)

RES_W, RES_H = (int(x) for x in args.res.lower().split("x"))
PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # terracore-pitch/
OUT = os.path.join(PROJ, args.out)
os.makedirs(OUT, exist_ok=True)

# ----------------------------------------------------------------------------- helpers
def clamp(v, a, b): return a if v < a else (b if v > b else v)
def lerp(a, b, t): return a + (b - a) * t
def smooth(t):
    t = clamp(t, 0, 1)
    return t * t * (3 - 2 * t)

def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for b in list(block):
            block.remove(b)

def mat(name, base, metallic, rough, emission=None, emis_str=0.0, transmission=0.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    def setin(key, val):
        if key in b.inputs:
            b.inputs[key].default_value = val
    setin("Base Color", (*base, 1))
    setin("Metallic", metallic)
    setin("Roughness", rough)
    setin("IOR", ior)
    if transmission:
        setin("Transmission Weight", transmission)  # Blender 4.x
        setin("Transmission", transmission)          # older fallback
    if emission is not None:
        setin("Emission Color", (*emission, 1))      # Blender 4.x
        setin("Emission", (*emission, 1))            # older fallback
        setin("Emission Strength", emis_str)
    return m

def cylinder(r, h, m, verts=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=verts)
    o = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(m)
    return o

def cone(r, h, m, verts=96):
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=0.0, depth=h, vertices=verts)
    o = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(m)
    return o

def sphere(r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=32, ring_count=16)
    o = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(m)
    return o

def bevel(o, width=0.015, segments=3):
    md = o.modifiers.new("bevel", "BEVEL")
    md.width = width; md.segments = segments; md.limit_method = "ANGLE"

# ----------------------------------------------------------------------------- build
clear_scene()

m_gun   = mat("gun",   (0.055, 0.062, 0.072), 1.0, 0.36)
m_steel = mat("steel", (0.78, 0.80, 0.83),    1.0, 0.20)
m_green = mat("green", (0.028, 0.11, 0.055),  0.55, 0.42)
m_black = mat("black", (0.02, 0.024, 0.028),  0.45, 0.5)
m_glass = mat("glass", (0.02, 0.06, 0.04),    0.1, 0.06, transmission=0.0)
m_led   = mat("led",   (0.45, 0.95, 0.68),    0.0, 0.35, emission=(0.30, 1.0, 0.55), emis_str=0.0)

R = 0.62
# parts bottom -> top: (height, [w0,w1], builder) — window = scroll range for that part
specs = []
def add(h, w0, w1, builder):
    specs.append({"h": h, "w0": w0, "w1": w1, "builder": builder})

add(1.2,  0.08, 0.22, lambda: cone(R, 1.2, m_black))                      # auger tip (apex down after flip)
add(2.3,  0.00, 0.13, lambda: cylinder(R, 2.3, m_gun))                    # shaft
add(0.26, 0.20, 0.30, lambda: cylinder(R * 1.06, 0.26, m_gun))           # ring
add(0.26, 0.26, 0.36, lambda: cylinder(R * 1.06, 0.26, m_gun))           # ring
add(0.8,  0.34, 0.46, "sensor")                                          # sensor + window
add(0.26, 0.44, 0.53, lambda: cylinder(R * 1.06, 0.26, m_gun))           # ring
add(0.85, 0.52, 0.64, lambda: cylinder(R * 1.34, 0.85, m_steel))         # collar
add(2.0,  0.62, 0.78, "housing")                                         # housing + LED
add(0.2,  0.76, 0.87, lambda: cylinder(R * 1.42, 0.2, m_black))          # solar cap
add(1.15, 0.85, 0.95, lambda: cylinder(0.05, 1.15, m_gun))              # antenna

total_h = sum(s["h"] for s in specs)
group = bpy.data.objects.new("TCSEN", None)   # empty parent for turntable
bpy.context.collection.objects.link(group)

led_bsdf = m_led.node_tree.nodes.get("Principled BSDF")
parts = []
zc = -total_h / 2.0
for s in specs:
    cy = zc + s["h"] / 2.0
    if s["builder"] == "sensor":
        o = cylinder(R, 0.8, m_gun)
        win = cylinder(R * 0.42, 0.2, m_glass)
        win.rotation_euler = (math.radians(90), 0, 0)
        win.location = (0, -R * 0.92, cy)   # face -Y (toward camera)
        win.parent = group
        bevel(win, 0.01, 2)
    elif s["builder"] == "housing":
        o = cylinder(R * 1.4, 2.0, m_green)
        led = sphere(0.1, m_led)
        led.location = (0, -R * 1.4, cy - 0.1)  # LED on -Y face
        led.parent = group
    else:
        o = s["builder"]()
    if s is specs[0]:
        o.rotation_euler = (math.radians(180), 0, 0)  # flip cone so apex points down
    o.location = (0, 0, cy)
    if s["builder"] not in ("sensor",) and s["h"] > 0.3:
        bevel(o, 0.02, 3)
    o.parent = group
    parts.append({"obj": o, "z": cy, "dz": cy * 0.46, "w0": s["w0"], "w1": s["w1"]})
    zc += s["h"]

# find sensor & housing part centers (window + LED translate with their host part)
sensor_z = None; housing_z = None
i = 0
zc = -total_h / 2.0
for s in specs:
    cy = zc + s["h"] / 2.0
    if s["builder"] == "sensor": sensor_z = cy
    if s["builder"] == "housing": housing_z = cy
    zc += s["h"]

# ----------------------------------------------------------------------------- floor + lights + world
bpy.ops.mesh.primitive_plane_add(size=200)
floor = bpy.context.active_object
floor.location = (0, 0, -7.0)  # below the lowest exploded part so nothing clips through
m_floor = mat("floor", (0.015, 0.017, 0.02), 0.0, 0.4)
floor.data.materials.append(m_floor)

world = bpy.data.worlds.new("W"); bpy.context.scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.006, 0.008, 0.010, 1)
bg.inputs[1].default_value = 0.35

def area(name, loc, energy, size, color=(1,1,1)):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = energy; ld.size = size; ld.color = color
    ob = bpy.data.objects.new(name, ld); bpy.context.collection.objects.link(ob)
    ob.location = loc
    c = ob.constraints.new("TRACK_TO"); c.target = group
    return ob

area("key",  (-6, -7, 9), 5200, 7.0)
area("rim",  (7, 6, 4), 2600, 5.0, color=(0.75, 1.0, 0.88))
area("fill", (5, -6, 1), 1200, 6.0)
area("soft", (-1, -12, 3), 1800, 10.0)  # big softbox for a clean reflection streak on the metal

# ----------------------------------------------------------------------------- camera
cam_data = bpy.data.cameras.new("cam"); cam_data.sensor_fit = "VERTICAL"; cam_data.sensor_height = 36; cam_data.lens = 52
cam = bpy.data.objects.new("cam", cam_data); bpy.context.collection.objects.link(cam)
bpy.context.scene.camera = cam
cam_track = cam.constraints.new("TRACK_TO"); cam_track.target = group

# ----------------------------------------------------------------------------- render settings
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = args.samples
scene.cycles.use_denoising = True
try: scene.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
scene.render.resolution_x = RES_W
scene.render.resolution_y = RES_H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.film_transparent = False  # cohesive dark studio, self-contained frames
try: scene.view_settings.view_transform = "AGX"
except Exception: pass

# GPU (Metal) if available, else CPU
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for dt in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):
        try:
            prefs.compute_device_type = dt
            prefs.get_devices()
            if any(d.type == dt for d in prefs.devices):
                for d in prefs.devices:
                    d.use = (d.type == dt or d.type == "CPU")
                scene.cycles.device = "GPU"
                print(f"[tcsen] GPU compute: {dt}")
                break
        except Exception:
            continue
    else:
        scene.cycles.device = "CPU"
        print("[tcsen] CPU render")
except Exception as e:
    print("[tcsen] device setup failed:", e)

# ----------------------------------------------------------------------------- animate + render
win_obj = None; led_obj = None
for o in bpy.data.objects:
    if abs(getattr(o, "location", (0,0,0))[1] + R * 0.92) < 1e-3 and o.name.startswith("Cylinder"):
        win_obj = o
    if o.name.startswith("Sphere"):
        led_obj = o

def set_progress(a):
    for p in parts:
        e = smooth((a - p["w0"]) / (p["w1"] - p["w0"]))
        z = p["z"] + p["dz"] * (1 - e)
        p["obj"].location = (0, 0, z)
    # move window + led with their host part
    if win_obj is not None and sensor_z is not None:
        e = smooth((a - 0.34) / (0.46 - 0.34)); dz = (sensor_z) * 0.46
        win_obj.location = (0, -R * 0.92, sensor_z + dz * (1 - e))
    if led_obj is not None and housing_z is not None:
        e = smooth((a - 0.62) / (0.78 - 0.62)); dz = (housing_z) * 0.46
        led_obj.location = (0, -R * 1.4, (housing_z - 0.1) + dz * (1 - e))
    # LED glow
    glow = smooth((a - 0.86) / 0.14)
    if "Emission Strength" in led_bsdf.inputs:
        led_bsdf.inputs["Emission Strength"].default_value = 9.0 * glow
    # turntable + camera dolly
    group.rotation_euler = (0, 0, lerp(math.radians(-26), math.radians(20), a))
    D = lerp(24.0, 20.0, a)
    cam.location = (0, -D, 0.8)

def render_to(path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

if args.test:
    for a, tag in ((0.0, "test_exploded"), (0.5, "test_mid"), (1.0, "test_assembled")):
        set_progress(a)
        render_to(os.path.join(OUT, tag + ".png"))
        print(f"[tcsen] wrote {tag}")
else:
    N = args.frames
    for i in range(N):
        a = i / (N - 1)
        set_progress(a)
        render_to(os.path.join(OUT, f"tcsen_{i:04d}.png"))
        print(f"[tcsen] frame {i+1}/{N}  (a={a:.3f})")

print("[tcsen] done ->", OUT)
