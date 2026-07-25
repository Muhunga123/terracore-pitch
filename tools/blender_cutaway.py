"""
TerraCore TC-SEN — realistic sliced-open CUTAWAY (Blender / Cycles).

Builds the probe with a HOLLOW head, packs in real internal modules
(MCU/LoRa PCB, Li-SOCl2 D-cell, VIS-NIR spectrometer, NDIR CO2 cell),
then makes a perfectly symmetric section cut (removes the +Y half) so you
see straight into it. Rendered on a light studio sweep to match the
industrial-design reference.

Run:
  blender -b -P tools/blender_cutaway.py -- --res 1200x1500 --samples 160 --out assets/cutaway.png
  blender -b -P tools/blender_cutaway.py -- --mode explode --out assets/exploded.png
  blender -b -P tools/blender_cutaway.py -- --test         # quick low-res
"""

import bpy, sys, os, math, argparse

argv = sys.argv; argv = argv[argv.index("--")+1:] if "--" in argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--res", type=str, default="1200x1500")
ap.add_argument("--samples", type=int, default=160)
ap.add_argument("--out", type=str, default="assets/cutaway.png")
ap.add_argument("--mode", type=str, default="cutaway", choices=["cutaway","explode","solid"])
ap.add_argument("--test", action="store_true")
args = ap.parse_args(argv)

if args.test:
    RES_W, RES_H = 560, 700; SAMPLES = 64
else:
    RES_W, RES_H = (int(x) for x in args.res.lower().split("x")); SAMPLES = args.samples

PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(PROJ, args.out)
os.makedirs(os.path.dirname(OUT), exist_ok=True)

# --------------------------------------------------------------------------- helpers
def clear():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete()
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for b in list(coll): coll.remove(b)

def mat(name, base, metallic, rough, emis=None, es=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    def s(k,v):
        if k in b.inputs: b.inputs[k].default_value = v
    s("Base Color", (*base,1)); s("Metallic", metallic); s("Roughness", rough)
    if emis is not None:
        s("Emission Color", (*emis,1)); s("Emission", (*emis,1)); s("Emission Strength", es)
    return m

def cyl(r, h, m, verts=96, z=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=verts, location=(0,0,z))
    o = bpy.context.active_object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o

def cone(r, h, m, verts=96, z=0.0):
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=0, depth=h, vertices=verts, location=(0,0,z))
    o = bpy.context.active_object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o

def box(sx, sy, sz, m, loc):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object; o.scale=(sx/2,sy/2,sz/2); o.data.materials.append(m); return o

def bevel(o, w=0.02, seg=3):
    md=o.modifiers.new("bev","BEVEL"); md.width=w; md.segments=seg; md.limit_method="ANGLE"

def apply_bool(obj, operand, op="DIFFERENCE"):
    md = obj.modifiers.new("bool","BOOLEAN"); md.operation=op
    try: md.solver="EXACT"
    except Exception: pass
    md.object = operand
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=md.name)

def auto_smooth(o, deg=35):
    bpy.context.view_layer.objects.active = o
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(deg))
    except Exception:
        try: bpy.ops.object.shade_smooth(use_auto_smooth=True, auto_smooth_angle=math.radians(deg))
        except Exception: pass

# --------------------------------------------------------------------------- materials
clear()
m_gun   = mat("gun",   (0.055,0.062,0.072), 1.0, 0.34)
m_steel = mat("steel", (0.80,0.82,0.85),    1.0, 0.18)
m_green = mat("green", (0.028,0.11,0.055),  0.55, 0.42)
m_greenI= mat("greenI",(0.05,0.15,0.09),    0.2, 0.6)     # inner wall, matte
m_black = mat("black", (0.02,0.024,0.028),  0.45, 0.5)
m_glass = mat("glass", (0.03,0.09,0.06),    0.1, 0.08)
m_pcb   = mat("pcb",   (0.02,0.16,0.07),    0.0, 0.55)
m_chip  = mat("chip",  (0.02,0.02,0.025),   0.2, 0.45)
m_gold  = mat("gold",  (0.90,0.70,0.28),    1.0, 0.32)
m_copper= mat("copper",(0.72,0.35,0.16),    1.0, 0.3)
m_batt  = mat("batt",  (0.68,0.70,0.73),    1.0, 0.28)
m_battlbl=mat("battlbl",(0.10,0.32,0.20),   0.1, 0.5)
m_led   = mat("led",   (0.4,0.95,0.62),     0.0, 0.35, emis=(0.3,1.0,0.55), es=6.0)

R = 0.62
EXPLODE = (args.mode == "explode")
CUT     = (args.mode == "cutaway")

# --------------------------------------------------------------------------- geometry (shared stack)
# boundaries bottom->top
segs = [("tip",1.2),("shaft",2.3),("ring",0.26),("ring",0.26),("sensor",0.8),
        ("ring",0.26),("collar",0.85),("housing",2.0),("cap",0.2),("ant",1.15)]
total = sum(h for _,h in segs)
z = -total/2
Z = {}   # name -> (center, h)  (rings collected in a list)
rings=[]
for name,h in segs:
    c = z + h/2
    if name=="ring": rings.append((c,h))
    else: Z[name]=(c,h)
    z += h

shells=[]      # get section-cut
internals=[]   # left whole (already in y<=0)

def ex(dz):  # explode offset per part (only in explode mode)
    return dz if EXPLODE else 0.0

# tip
tipC,tipH = Z["tip"]
o = cone(R, tipH, m_black, z=tipC + ex(tipC*0.5)); o.rotation_euler=(math.pi,0,0); shells.append(o)
# shaft
shC,shH = Z["shaft"]
o = cyl(R, shH, m_gun, z=shC + ex(shC*0.5)); bevel(o); shells.append(o)
# rings
for (rc,rh) in rings:
    o = cyl(R*1.07, rh, m_gun, z=rc + ex(rc*0.5)); bevel(o,0.015,2); shells.append(o)
# sensor block on shaft + window
seC,seH = Z["sensor"]
o = cyl(R, seH, m_gun, z=seC + ex(seC*0.5)); shells.append(o)
win = cyl(R*0.42, 0.2, m_glass, verts=48, z=seC + ex(seC*0.5)); win.rotation_euler=(math.pi/2,0,0); win.location=(0,-R*0.9,seC+ex(seC*0.5)); bevel(win,0.01,2); shells.append(win)
# collar (hollow)
coC,coH = Z["collar"]
collar = cyl(R*1.34, coH, m_steel, z=coC + ex(coC*0.5)); bevel(collar,0.02,3); shells.append(collar)
# housing (hollow)
hoC,hoH = Z["housing"]
housing = cyl(R*1.4, hoH, m_green, z=hoC + ex(hoC*0.5)); bevel(housing,0.03,3); shells.append(housing)
# cap
caC,caH = Z["cap"]
cap = cyl(R*1.42, caH, m_black, z=caC + ex(caC*0.5)); bevel(cap,0.02,2); shells.append(cap)
# antenna
anC,anH = Z["ant"]
ant = cyl(0.05, anH, m_gun, z=anC + ex(anC*0.5)); shells.append(ant)

# LED on the front face (kept only for solid/explode; cut removes the front anyway)
if not CUT:
    led = cyl(0.09, 0.05, m_led, verts=32, z=hoC + ex(hoC*0.5)); led.rotation_euler=(math.pi/2,0,0); led.location=(0,-R*1.4,hoC-0.1+ex(hoC*0.5)); shells.append(led)

# --------------------------------------------------------------------------- internals (only for cutaway/solid, in y<=0)
if not EXPLODE:
    rBore = 0.72
    # hollow the head: subtract a tall inner cylinder from housing + collar
    bore = cyl(rBore, (hoH+coH)+0.6, m_green, z=(coC+hoC)/2)
    bore.hide_render = True
    apply_bool(housing, bore); apply_bool(collar, bore)
    # give the inner walls a matte material by assigning slot 2 is complex — keep single mat
    bpy.data.objects.remove(bore, do_unlink=True)

    # battery (Li-SOCl2 D-cell) in the lower cavity
    batt = cyl(0.5, 1.5, m_batt, z=1.05); auto_smooth(batt)
    lbl = cyl(0.505, 0.5, m_battlbl, z=1.05)
    internals += [batt, lbl]
    # battery cap nub
    internals.append(cyl(0.12, 0.12, m_steel, verts=24, z=1.05+0.81))

    # PCB in the upper cavity, facing +Y (camera), sitting at y just behind cut plane
    pcb = box(0.98, 0.06, 1.5, m_pcb, (0,-0.10,2.42)); internals.append(pcb)
    # components on the PCB face (y a touch toward camera but still < 0)
    internals.append(box(0.34,0.10,0.34, m_chip, (-0.22,-0.02,2.75)))   # MCU (Cortex-M0+)
    internals.append(box(0.30,0.10,0.22, m_chip, ( 0.24,-0.02,2.72)))   # LoRa module
    internals.append(box(0.40,0.12,0.24, m_gold, ( 0.0,-0.02,2.30)))    # VIS-NIR spectrometer
    internals.append(cyl(0.15,0.12, m_gold, verts=32, z=2.02)); internals[-1].rotation_euler=(math.pi/2,0,0); internals[-1].location=(-0.22,-0.02,2.02)  # NDIR cell
    internals.append(box(0.5,0.02,0.9, m_copper, (0,-0.155,2.42)))      # copper ground plane hint (back of board)
    # antenna feed connector
    internals.append(cyl(0.06,0.5, m_gold, verts=16, z=caC-0.1))
    # thin cable down the shaft
    internals.append(cyl(0.04, 2.2, m_copper, verts=12, z=-1.0)); internals[-1].location=(0,-0.28,-1.0)

# --------------------------------------------------------------------------- section cut (perfect symmetry: remove +Y half)
if CUT:
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0,50,0))
    knife = bpy.context.active_object; knife.scale=(60,100,60); knife.hide_render=True
    for o in list(shells):
        apply_bool(o, knife); auto_smooth(o, 34)
    # slice the round internals (battery, label, nub, ndir, cable) so their cross-section reads;
    # leave flat boards + surface chips whole (they already face the camera at y<0)
    for o in list(internals):
        if not o.name.startswith("Cube"):
            apply_bool(o, knife); auto_smooth(o, 34)
    bpy.data.objects.remove(knife, do_unlink=True)

# --------------------------------------------------------------------------- studio (light sweep; shadow-catcher so it drops onto the light page)
bpy.ops.mesh.primitive_plane_add(size=400, location=(0,0,-total/2-0.02))
floor = bpy.context.active_object
floor.data.materials.append(mat("floor",(0.66,0.67,0.69),0.0,0.5))
try: floor.is_shadow_catcher = True
except Exception: pass

world=bpy.data.worlds.new("W"); bpy.context.scene.world=world; world.use_nodes=True
bg=world.node_tree.nodes.get("Background"); bg.inputs[0].default_value=(0.70,0.71,0.73,1); bg.inputs[1].default_value=1.0

def area(name, loc, energy, size, color=(1,1,1)):
    ld=bpy.data.lights.new(name,"AREA"); ld.energy=energy; ld.size=size; ld.color=color
    ob=bpy.data.objects.new(name,ld); bpy.context.collection.objects.link(ob); ob.location=loc
    c=ob.constraints.new("TRACK_TO"); 
    # aim at device center
    tgt=bpy.data.objects.new("t_"+name,None); bpy.context.collection.objects.link(tgt); tgt.location=(0,0,0.3)
    c.target=tgt
    return ob
area("key",  (-7,-9,10), 4200, 8.0)
area("fill", ( 8,-7, 3), 1500, 9.0)
area("top",  ( 0,-2,14), 2600, 10.0)
area("rim",  ( 6, 7, 5), 1600, 6.0, color=(0.85,0.95,1.0))

# --------------------------------------------------------------------------- camera (on +Y axis -> perfect left/right symmetry)
cam_d=bpy.data.cameras.new("cam"); cam_d.sensor_fit="VERTICAL"; cam_d.sensor_height=36; cam_d.lens=95
cam=bpy.data.objects.new("cam",cam_d); bpy.context.collection.objects.link(cam); bpy.context.scene.camera=cam
if EXPLODE:
    cam.location=(0,-30,0.4); cam_d.lens=88
else:
    cam.location=(0,27,0.7)   # +Y: faces the removed half, looks straight into the cavity
ct=cam.constraints.new("TRACK_TO"); tt=bpy.data.objects.new("camtgt",None); bpy.context.collection.objects.link(tt); tt.location=(0,0,0.25); ct.target=tt

# --------------------------------------------------------------------------- render
sc=bpy.context.scene
sc.render.engine="CYCLES"; sc.cycles.samples=SAMPLES; sc.cycles.use_denoising=True
try: sc.cycles.denoiser="OPENIMAGEDENOISE"
except Exception: pass
sc.render.resolution_x=RES_W; sc.render.resolution_y=RES_H; sc.render.resolution_percentage=100
sc.render.image_settings.file_format="PNG"; sc.render.image_settings.color_mode="RGBA"
sc.render.film_transparent=True
try: sc.view_settings.view_transform="AGX"
except Exception: pass
sc.cycles.device="CPU"

sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("[cutaway] wrote", OUT)
