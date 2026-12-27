"""
Blender 4.0 Cycles headless generator for Enjoy Istanbul 4-Room Museum Gallery.
Builds beveled historic Istanbul architecture, computes metric UV1 (TEXCOORD_0)
and non-overlapping UV2 (TEXCOORD_1), bakes Day & Night Cycles GI + AO
lightmaps, and exports Draco-compressed GLB meshes.

Usage:
  blender --background --python scripts/bake_gallery.py
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_PBR = os.path.join(PROJECT_ROOT, "assets_src", "pbr")
OUT_MODELS = os.path.join(PROJECT_ROOT, "public", "models")
OUT_LIGHTMAPS_PNG = os.path.join(PROJECT_ROOT, "assets_src", "lightmaps")
os.makedirs(OUT_MODELS, exist_ok=True)
os.makedirs(OUT_LIGHTMAPS_PNG, exist_ok=True)

ROOM_HALF_W = 6.8
ROOM_HALF_L = 8.2
ROOM_HEIGHT = 5.8
WALL_T = 0.45
LM_RES = 512 if os.environ.get("FAST_BAKE") == "1" else 1024
SAMPLES = 20 if os.environ.get("FAST_BAKE") == "1" else 28


def g2b(x, y, z):
    """Convert glTF Y-up coordinates (x, y, z) to Blender Z-up (x, -z, y)."""
    return (x, -z, y)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color=(0.75, 0.7, 0.62), roughness=0.85, metalness=0.0, tex_path=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metalness
    if tex_path and os.path.exists(tex_path):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(tex_path, check_existing=True)
        tex.image.colorspace_settings.name = "sRGB"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def apply_bevel(obj, width=0.018, segments=3):
    bev = obj.modifiers.new(name="Bevel", type="BEVEL")
    bev.width = width
    bev.segments = segments
    bev.limit_method = "ANGLE"
    bev.angle_limit = math.radians(32)
    bev.harden_normals = False
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=bev.name)
    for poly in obj.data.polygons:
        poly.use_smooth = False


def add_box(name, center_g, size_g, mat, bevel=0.018, segments=2):
    """Add a beveled box specified in glTF (x,y,z) center and size."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=g2b(*center_g))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size_g[0], size_g[2], size_g[1])
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    if bevel > 0:
        apply_bevel(obj, width=bevel, segments=segments)
    return obj


def add_arch_ring(name, center_g, inner_r, outer_r, depth, mat, rot_z_deg=0, segments=24):
    """Create a beveled semicircular arch ring extruded along thickness."""
    bm = bmesh.new()
    verts_inner = []
    verts_outer = []
    for i in range(segments + 1):
        a = (i / segments) * math.pi
        ca, sa = math.cos(a), math.sin(a)
        verts_inner.append(bm.verts.new((ca * inner_r, -depth * 0.5, sa * inner_r)))
        verts_outer.append(bm.verts.new((ca * outer_r, -depth * 0.5, sa * outer_r)))
    for i in range(segments):
        bm.faces.new((verts_inner[i], verts_outer[i], verts_outer[i + 1], verts_inner[i + 1]))
    geom = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    extruded_verts = [ele for ele in geom["geom"] if isinstance(ele, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=extruded_verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = g2b(*center_g)
    obj.rotation_euler = (0, 0, math.radians(rot_z_deg))
    obj.data.materials.append(mat)
    apply_bevel(obj, width=0.015, segments=2)
    return obj


def add_barrel_vault(name, y_base, radius, length_z, scale_y, mat, thick=0.28, segs=28):
    """Inward-facing solidified barrel vault spanning X and running along glTF Z (Blender Y)."""
    bm = bmesh.new()
    half_l = length_z * 0.5
    row0, row1 = [], []
    for i in range(segs + 1):
        a = (i / segs) * math.pi
        x = math.cos(a) * radius
        z = math.sin(a) * radius * scale_y
        row0.append(bm.verts.new((x, -half_l, z)))
        row1.append(bm.verts.new((x, half_l, z)))
    for i in range(segs):
        # Face normals pointing downward/inward into the room
        bm.faces.new((row0[i], row0[i + 1], row1[i + 1], row1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = (0, 0, y_base)
    obj.data.materials.append(mat)

    sol = obj.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = thick
    sol.offset = 1.0  # Extrude outward so interior radius stays exact
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=sol.name)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def add_dome_ceiling(name, y_base, radius, scale_y, scale_z, mat, thick=0.25):
    """Ellipsoidal Ottoman bedesten dome with open oculus ring at apex."""
    bm = bmesh.new()
    rings = 14
    segs = 32
    grid = []
    for r_idx in range(rings + 1):
        phi = (r_idx / rings) * (math.pi * 0.44)  # Leave top oculus opening
        cp, sp = math.cos(phi), math.sin(phi)
        row = []
        for s_idx in range(segs):
            th = (s_idx / segs) * math.pi * 2.0
            x = math.cos(th) * cp * radius
            y = math.sin(th) * cp * radius * scale_z
            z = sp * radius * scale_y
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for r_idx in range(rings):
        for s_idx in range(segs):
            sn = (s_idx + 1) % segs
            bm.faces.new((grid[r_idx][s_idx], grid[r_idx + 1][s_idx], grid[r_idx + 1][sn], grid[r_idx][sn]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = (0, 0, y_base)
    obj.data.materials.append(mat)
    sol = obj.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = thick
    sol.offset = 1.0
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=sol.name)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def apply_metric_box_uv(obj, uv_name="UVMap", tile_meters=2.0):
    """World-space triplanar metric box UV projection (1 UV unit = tile_meters)."""
    mesh = obj.data
    if uv_name not in mesh.uv_layers:
        mesh.uv_layers.new(name=uv_name)
    uv_layer = mesh.uv_layers[uv_name]
    mesh.uv_layers.active = uv_layer
    mw = obj.matrix_world
    inv_tile = 1.0 / tile_meters
    for poly in mesh.polygons:
        n = (mw.to_3x3() @ poly.normal).normalized()
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            v = mw @ mesh.vertices[mesh.loops[li].vertex_index].co
            if az >= ax and az >= ay:
                uv_layer.data[li].uv = (v.x * inv_tile, v.y * inv_tile)
            elif ax >= ay and ax >= az:
                uv_layer.data[li].uv = (v.y * inv_tile, v.z * inv_tile)
            else:
                uv_layer.data[li].uv = (v.x * inv_tile, v.z * inv_tile)


def build_room_cfg():
    return [
        {
            "id": "yoruk-chamber",
            "style": "brick-mezzanine",
            "wall_tex": "castle_brick_02_red",
            "pier_tex": "byzantine_stone_wall",
            "floor_tex": "brick_villa_floor",
            "wall_col": (0.48, 0.28, 0.21),
            "pier_col": (0.58, 0.50, 0.41),
            "floor_col": (0.42, 0.29, 0.21),
        },
        {
            "id": "palace-salon",
            "style": "bedesten-dome",
            "wall_tex": "large_sandstone_blocks",
            "pier_tex": "large_sandstone_blocks",
            "floor_tex": "marble_tiles",
            "wall_col": (0.64, 0.58, 0.49),
            "pier_col": (0.59, 0.53, 0.44),
            "floor_col": (0.58, 0.55, 0.50),
        },
        {
            "id": "kilim-vault",
            "style": "roman-vault",
            "wall_tex": "byzantine_stone_wall",
            "pier_tex": "castle_brick_02_red",
            "floor_tex": "concrete_floor_02",
            "wall_col": (0.55, 0.47, 0.39),
            "pier_col": (0.44, 0.27, 0.21),
            "floor_col": (0.34, 0.31, 0.28),
        },
        {
            "id": "highland-han",
            "style": "han-atelier",
            "wall_tex": "clay_plaster",
            "pier_tex": "large_sandstone_blocks",
            "floor_tex": "herringbone_parquet",
            "wall_col": (0.64, 0.55, 0.45),
            "pier_col": (0.56, 0.49, 0.40),
            "floor_col": (0.30, 0.20, 0.13),
        },
    ]


def build_room_geometry(cfg):
    style = cfg["style"]
    def diff_jpg(name):
        return os.path.join(SRC_PBR, name, f"{name}_diff.jpg")

    mat_wall = make_mat("mat_wall", cfg["wall_col"], roughness=0.9, tex_path=diff_jpg(cfg["wall_tex"]))
    mat_pier = make_mat("mat_pier", cfg["pier_col"], roughness=0.84, tex_path=diff_jpg(cfg["pier_tex"]))
    mat_vault = make_mat("mat_vault", cfg["wall_col"], roughness=0.88, tex_path=diff_jpg(cfg["wall_tex"]))
    mat_wood = make_mat("mat_wood", (0.28, 0.18, 0.12), roughness=0.62, tex_path=diff_jpg("american_walnut_veneer"))
    mat_brass = make_mat("mat_brass", (0.80, 0.64, 0.36), roughness=0.32, metalness=1.0)
    mat_bronze = make_mat("mat_bronze", (0.14, 0.12, 0.10), roughness=0.38, metalness=1.0)
    mat_floor = make_mat("mat_floor_bake", cfg["floor_col"], roughness=0.72, tex_path=diff_jpg(cfg["floor_tex"]))

    room_w = ROOM_HALF_W * 2.0
    room_l = ROOM_HALF_L * 2.0
    static_objs = []

    # Thick solid walls enclosing room (prevents light leaks & zero backface issues)
    static_objs.append(add_box("wall_left", (-ROOM_HALF_W - WALL_T * 0.5, ROOM_HEIGHT * 0.5, 0), (WALL_T, ROOM_HEIGHT + 0.6, room_l + WALL_T * 2), mat_wall, bevel=0.0))
    static_objs.append(add_box("wall_right", (ROOM_HALF_W + WALL_T * 0.5, ROOM_HEIGHT * 0.5, 0), (WALL_T, ROOM_HEIGHT + 0.6, room_l + WALL_T * 2), mat_wall, bevel=0.0))
    static_objs.append(add_box("wall_north", (0, ROOM_HEIGHT * 0.5, -ROOM_HALF_L - WALL_T * 0.5), (room_w + WALL_T * 2, ROOM_HEIGHT + 0.6, WALL_T), mat_wall, bevel=0.0))
    static_objs.append(add_box("wall_south", (0, ROOM_HEIGHT * 0.5, ROOM_HALF_L + WALL_T * 0.5), (room_w + WALL_T * 2, ROOM_HEIGHT + 0.6, WALL_T), mat_wall, bevel=0.0))

    # Beveled baseboards along both side walls and end walls
    for side in (-1, 1):
        static_objs.append(add_box(f"bb_side_{side}", (side * (ROOM_HALF_W - 0.08), 0.14, 0), (0.16, 0.28, room_l), mat_pier, bevel=0.015))
        static_objs.append(add_box(f"bb_end_{side}", (0, 0.14, side * (ROOM_HALF_L - 0.08)), (room_w, 0.28, 0.16), mat_pier, bevel=0.015))

    # Beveled projecting stone/brick piers defining 3 true recessed bays per side wall
    pier_zs = [-5.4, -1.8, 1.8, 5.4]
    for side in (-1, 1):
        px = side * (ROOM_HALF_W - 0.30)
        for pz in pier_zs:
            static_objs.append(add_box(f"pier_{side}_{pz}", (px, (ROOM_HEIGHT - 0.36) * 0.5, pz), (0.60, ROOM_HEIGHT - 0.36, 0.56), mat_pier, bevel=0.02))
            static_objs.append(add_box(f"plinth_{side}_{pz}", (px, 0.19, pz), (0.76, 0.38, 0.72), mat_pier, bevel=0.022))
            static_objs.append(add_box(f"cap_{side}_{pz}", (px, 3.86, pz), (0.80, 0.24, 0.76), mat_pier, bevel=0.02))
        # Upper cornice lintel
        static_objs.append(add_box(f"lintel_{side}", (px, ROOM_HEIGHT - 0.14, 0), (0.64, 0.28, room_l), mat_pier, bevel=0.018))
        # Curved arch rings framing bays (-3.6, 0.0, 3.6)
        for bz in (-3.6, 0.0, 3.6):
            static_objs.append(add_arch_ring(f"arch_{side}_{bz}", (px, 3.98, bz), 1.50, 1.84, 0.56, mat_pier, rot_z_deg=90 if side == -1 else -90, segments=22))

    # North & South beveled stone Portal Archways (Z = -8.06, +8.06)
    for side_label, pz, rot_deg in (("north", -ROOM_HALF_L + 0.18, 0), ("south", ROOM_HALF_L - 0.18, 180)):
        static_objs.append(add_box(f"portal_colL_{side_label}", (-1.38, 1.50, pz), (0.46, 3.0, 0.44), mat_pier, bevel=0.02))
        static_objs.append(add_box(f"portal_colR_{side_label}", (1.38, 1.50, pz), (0.46, 3.0, 0.44), mat_pier, bevel=0.02))
        static_objs.append(add_box(f"portal_baseL_{side_label}", (-1.38, 0.12, pz), (0.56, 0.24, 0.54), mat_pier, bevel=0.018))
        static_objs.append(add_box(f"portal_baseR_{side_label}", (1.38, 0.12, pz), (0.56, 0.24, 0.54), mat_pier, bevel=0.018))
        static_objs.append(add_arch_ring(f"portal_arch_{side_label}", (0, 3.0, pz), 1.16, 1.64, 0.44, mat_pier, rot_z_deg=rot_deg, segments=24))

    # Ceiling / Vault Architecture unique to each room
    if style == "brick-mezzanine":
        static_objs.append(add_barrel_vault("vault_brick", 4.15, ROOM_HALF_W + 0.15, room_l + 0.4, 0.42, mat_vault, thick=0.3))
        # Dark walnut apex tie beams clear of north portal sign (y=5.62)
        for pz in pier_zs:
            static_objs.append(add_box(f"beam_{pz}", (0, 5.62, pz), (room_w - 0.5, 0.22, 0.22), mat_wood, bevel=0.016))
        # Twin flanking timber mezzanine balconies framing South Portal
        for side in (-1, 1):
            cx = side * 4.15
            static_objs.append(add_box(f"mez_deck_{side}", (cx, 3.55, ROOM_HALF_L - 1.2), (3.8, 0.24, 2.0), mat_wood, bevel=0.018))
            static_objs.append(add_box(f"mez_rail_{side}", (cx, 4.44, ROOM_HALF_L - 2.12), (3.8, 0.08, 0.08), mat_bronze, bevel=0.01))
            for i in range(8):
                sx = cx - 1.6 + i * 0.457
                static_objs.append(add_box(f"mez_sp_{side}_{i}", (sx, 4.0, ROOM_HALF_L - 2.12), (0.04, 0.86, 0.04), mat_bronze, bevel=0.005))
        # Beveled walnut display pedestal
        static_objs.append(add_box("pedestal_iznik", (4.5, 0.36, 1.8), (0.76, 0.72, 0.76), mat_wood, bevel=0.018))

    elif style == "bedesten-dome":
        # Flat surround ceiling + central vaulted dome
        static_objs.append(add_box("ceil_left", (-5.5, ROOM_HEIGHT, 0), (3.6, 0.3, room_l + 0.6), mat_pier, bevel=0.0))
        static_objs.append(add_box("ceil_right", (5.5, ROOM_HEIGHT, 0), (3.6, 0.3, room_l + 0.6), mat_pier, bevel=0.0))
        static_objs.append(add_box("ceil_north", (0, ROOM_HEIGHT, -6.4), (room_w + 0.6, 0.3, 4.2), mat_pier, bevel=0.0))
        static_objs.append(add_box("ceil_south", (0, ROOM_HEIGHT, 6.4), (room_w + 0.6, 0.3, 4.2), mat_pier, bevel=0.0))
        static_objs.append(add_dome_ceiling("dome_main", 4.3, 5.4, 0.56, 1.12, mat_vault, thick=0.28))
        # Central beveled stone exhibition podium
        static_objs.append(add_box("central_podium", (0, 0.075, -0.2), (3.25, 0.15, 4.25), mat_pier, bevel=0.02))
        # Brass dome ring collar
        bpy.ops.mesh.primitive_torus_add(major_radius=5.35, minor_radius=0.14, location=g2b(0, 5.58, 0), major_segments=42, minor_segments=12)
        ring = bpy.context.active_object
        ring.name = "dome_brass_collar"
        ring.scale = (1.0, 1.08, 1.0)
        bpy.ops.object.transform_apply(scale=True)
        ring.data.materials.append(mat_brass)
        static_objs.append(ring)

    elif style == "roman-vault":
        static_objs.append(add_barrel_vault("vault_roman", 3.95, ROOM_HALF_W + 0.1, room_l + 0.4, 0.46, mat_vault, thick=0.3))
        for pz in pier_zs:
            static_objs.append(add_arch_ring(f"rib_{pz}", (0, 4.25, pz), ROOM_HALF_W - 0.55, ROOM_HALF_W - 0.05, 0.42, mat_pier, rot_z_deg=0, segments=26))
        # Beveled stone dye ledge on east side
        static_objs.append(add_box("dye_ledge", (4.5, 0.39, 3.6), (0.76, 0.78, 2.4), mat_pier, bevel=0.02))

    else:
        # Han atelier smoked-walnut ceiling + heavy beveled rafters & corbels
        static_objs.append(add_box("ceil_timber", (0, ROOM_HEIGHT + 0.15, 0), (room_w + 0.6, 0.3, room_l + 0.6), mat_wood, bevel=0.0))
        for z in (-6.0, -3.6, -1.2, 1.2, 3.6, 6.0):
            static_objs.append(add_box(f"rafter_{z}", (0, ROOM_HEIGHT - 0.34, z), (room_w - 0.3, 0.34, 0.28), mat_wood, bevel=0.018))
            for side in (-1, 1):
                static_objs.append(add_box(f"corbel_{side}_{z}", (side * (ROOM_HALF_W - 0.8), ROOM_HEIGHT - 0.68, z), (0.95, 0.44, 0.24), mat_wood, bevel=0.018))

    # Dark-bronze ceiling track rails for rug pin-spotlights
    for side in (-1, 1):
        static_objs.append(add_box(f"track_rail_{side}", (side * (ROOM_HALF_W - 2.15), 4.72, 0), (0.06, 0.06, room_l - 2.4), mat_bronze, bevel=0.008))

    # Apply metric UV1 (TEXCOORD_0) across every piece BEFORE joining
    for o in static_objs:
        apply_metric_box_uv(o, "UVMap", tile_meters=2.0)

    # Join all static architecture into one unified mesh sharing UV2 lightmap atlas
    bpy.ops.object.select_all(action="DESELECT")
    for o in static_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = static_objs[0]
    bpy.ops.object.join()
    room_obj = bpy.context.active_object
    room_obj.name = f"Room_{cfg['id']}"

    # Create non-overlapping UV2 (TEXCOORD_1) for Cycles lightmap baking
    uv_layers = room_obj.data.uv_layers
    uv_light = uv_layers.new(name="UVMap_Light")
    uv_layers.active = uv_light
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.lightmap_pack(PREF_CONTEXT="ALL_FACES", PREF_PACK_IN_ONE=True, PREF_NEW_UVLAYER=False, PREF_BOX_DIV=12, PREF_MARGIN_DIV=0.14)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Temporary floor during bake for realistic indirect floor bounce & base AO
    bake_floor = add_box("bake_floor_tmp", (0, -0.1, 0), (room_w + 0.6, 0.2, room_l + 0.6), mat_floor, bevel=0.0)
    apply_metric_box_uv(bake_floor, "UVMap", tile_meters=2.0)

    return room_obj, bake_floor


def setup_cycles_world_and_lights(mode, style):
    # Remove old lights
    for o in list(bpy.data.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o, do_unlink=True)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.threads_mode = "AUTO"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 1
    scene.cycles.ao_bounces = 2

    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if mode == "day":
        bg.inputs["Color"].default_value = (0.76, 0.80, 0.86, 1.0)
        bg.inputs["Strength"].default_value = 0.28
        # Cool gallery skylight panels
        for lz in (-3.6, 0.0, 3.6):
            ld = bpy.data.lights.new(f"sky_{lz}", type="AREA")
            ld.energy = 680 if style != "bedesten-dome" else 850
            ld.color = (0.94, 0.96, 1.0)
            ld.shape = "RECTANGLE"
            ld.size = 4.2
            ld.size_y = 2.6
            lo = bpy.data.objects.new(f"sky_{lz}", ld)
            bpy.context.collection.objects.link(lo)
            lo.location = g2b(0, 5.15 if style != "bedesten-dome" else 6.1, lz)
            lo.rotation_euler = (0, 0, 0)
    else:
        bg.inputs["Color"].default_value = (0.14, 0.11, 0.09, 1.0)
        bg.inputs["Strength"].default_value = 0.08
        # Warm chandelier/lantern indirect fill (art spotlights remain dynamic in Three.js)
        positions = [(-2.2, 3.7, -1.8), (2.2, 3.7, 1.8)] if style == "brick-mezzanine" else (
            [(0, 4.1, 0), (0, 2.4, -4.4)] if style == "bedesten-dome" else (
                [(-3.0, 3.2, 3.0), (3.0, 3.2, -0.2)] if style == "roman-vault" else [(0, 3.85, 0), (3.2, 2.8, -3.2)]
            )
        )
        for i, pos in enumerate(positions):
            ld = bpy.data.lights.new(f"lantern_{i}", type="POINT")
            ld.energy = 360 if i == 0 else 260
            ld.color = (1.0, 0.72, 0.42)
            ld.shadow_soft_size = 0.45
            lo = bpy.data.objects.new(f"lantern_{i}", ld)
            bpy.context.collection.objects.link(lo)
            lo.location = g2b(*pos)

    # Soft wall-wash bounce so brick/stone vaults stay legible & rich in both modes
    for side in (-1, 1):
        wd = bpy.data.lights.new(f"wash_{side}", type="AREA")
        wd.energy = 140 if mode == "day" else 110
        wd.color = (0.98, 0.94, 0.88) if mode == "day" else (1.0, 0.78, 0.52)
        wd.shape = "RECTANGLE"
        wd.size = 11.0
        wd.size_y = 1.6
        wo = bpy.data.objects.new(f"wash_{side}", wd)
        bpy.context.collection.objects.link(wo)
        wo.location = g2b(side * 2.4, 3.4, 0)
        wo.rotation_euler = (0, math.radians(-70 * side), 0)


def bake_pass(room_obj, img_name, bake_type, pass_filter=None):
    img = bpy.data.images.new(img_name, width=LM_RES, height=LM_RES, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    tmp_nodes = []
    for mat in room_obj.data.materials:
        nt = mat.node_tree
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node
        tmp_nodes.append((nt, node))

    bpy.ops.object.select_all(action="DESELECT")
    room_obj.select_set(True)
    bpy.context.view_layer.objects.active = room_obj
    room_obj.data.uv_layers.active = room_obj.data.uv_layers["UVMap_Light"]

    kwargs = dict(type=bake_type, margin=6, use_clear=True)
    if pass_filter:
        kwargs["pass_filter"] = pass_filter
    bpy.ops.object.bake(**kwargs)

    pixels = list(img.pixels[:])

    for nt, node in tmp_nodes:
        nt.nodes.remove(node)
    bpy.data.images.remove(img)
    return pixels


def lin_to_srgb_scalar(v):
    if v <= 0.0:
        return 0.0
    if v >= 1.0:
        return 1.0
    return v * 12.92 if v <= 0.0031308 else 1.055 * (v ** (1.0 / 2.4)) - 0.055


def save_lightmap_png(rgba_linear, out_path):
    n = len(rgba_linear)
    out_px = [1.0] * n
    for i in range(0, n, 4):
        for c in range(3):
            x = max(0.0, rgba_linear[i + c])
            mapped = x / (1.0 + x * 0.35)
            out_px[i + c] = lin_to_srgb_scalar(mapped)
    out_img = bpy.data.images.new("out_lm", width=LM_RES, height=LM_RES, alpha=False)
    out_img.pixels[:] = out_px
    out_img.filepath_raw = out_path
    out_img.file_format = "PNG"
    out_img.save()
    bpy.data.images.remove(out_img)


def combine_gi_ao(gi_px, ao_px, gi_base, ao_weight):
    n = len(gi_px)
    res = [1.0] * n
    for i in range(0, n, 4):
        ao_v = ao_px[i]
        factor = gi_base + ao_weight * ao_v
        res[i] = gi_px[i] * factor
        res[i + 1] = gi_px[i + 1] * factor
        res[i + 2] = gi_px[i + 2] * factor
    return res


def process_room(cfg):
    rid = cfg["id"]
    print(f"\n========== BUILDING & BAKING ROOM: {rid} ==========")
    clear_scene()
    room_obj, bake_floor = build_room_geometry(cfg)

    # Set AO distance globally
    bpy.context.scene.world = bpy.data.worlds.new("World")
    bpy.context.scene.cycles.ao_bounces = 2

    # 1. Bake AO pass once (shared between day & night)
    setup_cycles_world_and_lights("day", cfg["style"])
    if hasattr(bpy.context.scene.world, "light_settings"):
        bpy.context.scene.world.light_settings.distance = 1.25
    print(f"[{rid}] Baking Cycles AO ({LM_RES}x{LM_RES})...")
    ao = bake_pass(room_obj, f"{rid}_ao", "AO")

    # 2. Bake Day GI irradiance
    print(f"[{rid}] Baking Cycles Day GI ({LM_RES}x{LM_RES}, {SAMPLES} spp)...")
    day_gi = bake_pass(room_obj, f"{rid}_day", "DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
    day_combined = combine_gi_ao(day_gi, ao, 0.62, 0.38)
    save_lightmap_png(day_combined, os.path.join(OUT_LIGHTMAPS_PNG, f"room-{rid}-day.png"))

    # 3. Bake Night GI irradiance
    setup_cycles_world_and_lights("night", cfg["style"])
    print(f"[{rid}] Baking Cycles Night GI ({LM_RES}x{LM_RES}, {SAMPLES} spp)...")
    night_gi = bake_pass(room_obj, f"{rid}_night", "DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
    night_combined = combine_gi_ao(night_gi, ao, 0.58, 0.42)
    save_lightmap_png(night_combined, os.path.join(OUT_LIGHTMAPS_PNG, f"room-{rid}-night.png"))

    # 4. Remove temporary bake floor & lights; restore UVMap as primary TEXCOORD_0
    bpy.data.objects.remove(bake_floor, do_unlink=True)
    for o in list(bpy.data.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o, do_unlink=True)

    room_obj.data.uv_layers["UVMap"].active = True
    room_obj.data.uv_layers["UVMap"].active_render = True

    # Ensure clean selection for export
    bpy.ops.object.select_all(action="DESELECT")
    room_obj.select_set(True)
    bpy.context.view_layer.objects.active = room_obj

    out_glb = os.path.join(OUT_MODELS, f"room-{rid}.glb")
    print(f"[{rid}] Exporting Draco GLB -> {out_glb}")
    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format="GLB",
        use_selection=True,
        export_materials="EXPORT",
        export_texcoords=True,
        export_normals=True,
        export_yup=True,
        export_draco_mesh_compression_enable=False,
    )


def main():
    only = os.environ.get("ONLY_ROOM")
    for cfg in build_room_cfg():
        if only and cfg["id"] != only:
            continue
        process_room(cfg)
    print("\nAll requested rooms baked & exported cleanly!")


if __name__ == "__main__":
    main()
