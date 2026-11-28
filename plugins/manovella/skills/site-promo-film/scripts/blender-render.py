# A hero shot as a PNG sequence with alpha, a frame a file: run by blender.mjs render, in Blender,
#
#   blender -b [scene.blend] -P blender-render.py -t <threads> -- <args.json>
#
# args: { input (a model to import and light; none: the .blend Blender has open, with its own camera,
#         lights and animation), out, frames [first, last] (the scene's own frames), fps (the film's), size
#         [w, h], engine, samples, seed, shutter (degrees), position (START | CENTER | END), pose { yaw,
#         pitch, dist, fov }, turntable (seconds a turn), tint { material: [r, g, b] }, opaque, gpu, resume,
#         hold, report }
#
# Time. The film's fps is set before a model is imported, so its animation lands on the film's frames (a
# glTF clip of one second is sixty frames at 60 fps; imported into the factory scene's 24 fps and switched
# afterwards it played in 0.4 s). A scene at another rate than the film's (a .blend, or what an importer
# left) is not retimed: each film frame is rendered at its own moment of the scene, a fraction of a scene
# frame where it falls between two (frame_set's subframe), so the first film frame is the scene's first
# and N scene frames last N / its fps seconds: 1 to 24 at 24 fps is 60 frames at 60 fps, never 58.
#
# Nothing is written outside `out`: a .blend's compositor File Output nodes, in its tree and in every
# group, are switched off first (they would write where the scene says, over whatever is there), and so
# is its render cache. Each frame is written under a temporary name; blender.mjs gives it its own once
# it is whole.
#
# A model that is not a .blend gets a stage made here: a camera on the orbit the page's SPACE.orbit
# uses (yaw and pitch in degrees, dist in the model's longest sides, a vertical field of view), the
# studio light Blender ships (its own studio.exr, CC0) with one soft key from the upper left, a ground
# that only catches the shadow, and a turntable. The picture is rendered on a clear background, in the
# Khronos PBR Neutral view, which keeps a brand's colours (three.js's NeutralToneMapping is the same curve).
#
# Reproducible: Cycles on the CPU, `samples` for every pixel (no adaptive sampling), a seed per frame
# (seed + frame), OpenImageDenoise on the CPU. Motion blur is Blender's own, over the film's shutter:
# shutter/360 of a frame, opening on the frame's moment (START) as render.mjs's subframes do.
# Between frames it waits while the `hold` file exists: blender.mjs's thermal governor writes it.
import bpy
import json
import os
import sys
import time
from math import cos, pi, radians, sin
from mathutils import Vector

A = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))


def say(**kw):
    print('MANOVELLA ' + json.dumps(kw), flush=True)


def import_model(path, fps):
    ext = os.path.splitext(path)[1].lower()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # the film's rate first: an importer lays a model's animation on the scene's frames as it finds them
    bpy.context.scene.render.fps, bpy.context.scene.render.fps_base = round(fps), round(fps) / fps
    if ext in ('.glb', '.gltf'):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == '.fbx':
        bpy.ops.import_scene.fbx(filepath=path)
    elif ext == '.obj':
        bpy.ops.wm.obj_import(filepath=path)
    elif ext == '.stl':
        bpy.ops.wm.stl_import(filepath=path)
    elif ext == '.ply':
        bpy.ops.wm.ply_import(filepath=path)
    elif ext in ('.usd', '.usda', '.usdc', '.usdz'):
        bpy.ops.wm.usd_import(filepath=path)
    else:
        raise SystemExit(f'render: no importer for {ext} (.blend .glb .gltf .fbx .obj .stl .ply .usd .usda .usdc .usdz)')


def fcurves_of(ob):
    """An object's animation curves: Blender 4.4 and later keep them per slot, earlier ones on the action."""
    act = ob.animation_data.action
    if hasattr(act, 'fcurves'):
        return list(act.fcurves)
    from bpy_extras import anim_utils
    return list(anim_utils.action_get_channelbag_for_slot(act, ob.animation_data.action_slot).fcurves)


def silence_file_outputs():
    """Every compositor File Output node off, wherever it is: in a scene's tree or in a group one uses."""
    trees = [g for g in bpy.data.node_groups if g.bl_idname == 'CompositorNodeTree']
    trees += [sc.node_tree for sc in bpy.data.scenes if getattr(sc, 'node_tree', None)]   # before Blender 5
    off = 0
    for tree in trees:
        for node in tree.nodes:
            if node.bl_idname == 'CompositorNodeOutputFile' and not node.mute:
                node.mute = True
                off += 1
    return off


def clips(fps):
    """The animations the scene holds, in seconds of the scene's own rate: what a render will play."""
    return [{'name': a.name, 'seconds': round((a.frame_range[1] - a.frame_range[0]) / fps, 3), 'from': round(a.frame_range[0], 3)} for a in bpy.data.actions]


def stage(scene, first, fps):
    """A camera, a light, a ground and a turntable round the imported model. fps: the scene's own."""
    meshes = [ob for ob in scene.objects if ob.type == 'MESH']
    if not meshes:
        raise SystemExit('render: the model has no mesh')
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = Vector((1e30,) * 3), Vector((-1e30,) * 3)
    for ob in meshes:
        for c in ob.bound_box:
            w = ob.matrix_world @ Vector(c)
            lo, hi = Vector(map(min, lo, w)), Vector(map(max, hi, w))
    side = max(hi - lo)
    centre = (lo + hi) / 2
    turn = bpy.data.objects.new('Turntable', None)
    turn.location = (centre.x, centre.y, lo.z)
    scene.collection.objects.link(turn)
    dg.update()
    for ob in [o for o in scene.objects if o.parent is None and o is not turn]:
        world = ob.matrix_world.copy()
        ob.parent = turn
        ob.matrix_world = world
    T = float(A.get('turntable') or 0)
    if T > 0:
        turn.rotation_euler = (0, 0, 0)
        turn.keyframe_insert('rotation_euler', index=2, frame=first)
        turn.rotation_euler = (0, 0, 2 * pi)
        turn.keyframe_insert('rotation_euler', index=2, frame=first + T * fps)
        for fc in fcurves_of(turn):
            fc.extrapolation = 'LINEAR'
            for k in fc.keyframe_points:
                k.interpolation = 'LINEAR'

    P = {'yaw': 28, 'pitch': 14, 'dist': 2.9, 'fov': 30, **(A.get('pose') or {})}
    yaw, pitch = radians(P['yaw']), radians(P['pitch'])
    cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.angle = radians(P['fov'])
    cam.data.clip_start, cam.data.clip_end = side * 0.01, side * 100
    cam.location = centre + side * P['dist'] * Vector((sin(yaw) * cos(pitch), -cos(yaw) * cos(pitch), sin(pitch)))
    cam.rotation_euler = (centre - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam

    world = bpy.data.worlds.new('Studio')
    if world.node_tree is None:   # before Blender 5 a new world had no nodes until asked
        world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    exr = os.path.join(bpy.utils.system_resource('DATAFILES'), 'studiolights', 'world', 'studio.exr')
    if os.path.exists(exr):
        env = world.node_tree.nodes.new('ShaderNodeTexEnvironment')
        env.image = bpy.data.images.load(exr)
        world.node_tree.links.new(env.outputs['Color'], bg.inputs['Color'])
        bg.inputs['Strength'].default_value = 0.45   # the room: reflections and fill; the key below draws the one shadow
    else:   # a Blender without its studio lights: an even grey sky
        bg.inputs['Color'].default_value = (0.5, 0.5, 0.52, 1)
    scene.world = world
    key = bpy.data.objects.new('Key', bpy.data.lights.new('Key', 'AREA'))
    key.data.size = side * 2.2
    key.data.energy = 340 * side * side
    key.location = centre + side * Vector((-2.2, -1.6, 2.6))
    key.rotation_euler = (centre - key.location).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(key)
    if scene.render.engine == 'CYCLES':   # the ground shows only the shadow it catches
        me = bpy.data.meshes.new('Ground')
        r = side * 30
        me.from_pydata([(-r, -r, 0), (r, -r, 0), (r, r, 0), (-r, r, 0)], [], [(0, 1, 2, 3)])
        ground = bpy.data.objects.new('Ground', me)
        ground.location = (centre.x, centre.y, lo.z)
        ground.is_shadow_catcher = True
        scene.collection.objects.link(ground)
    scene.view_settings.view_transform = 'Khronos PBR Neutral'
    scene.view_settings.look = 'None'


def main():
    made = bool(A.get('input'))
    if made:
        import_model(A['input'], float(A.get('fps') or 60))
    scene = bpy.context.scene
    engine = (A.get('engine') or ('cycles' if made else '')).lower()
    if engine:
        # EEVEE's name: BLENDER_EEVEE_NEXT from 4.2 to 4.5, BLENDER_EEVEE again from 5.0
        eevee = 'BLENDER_EEVEE_NEXT' if bpy.app.version < (5, 0, 0) else 'BLENDER_EEVEE'
        scene.render.engine = {'cycles': 'CYCLES', 'eevee': eevee}[engine]
    r = scene.render
    was = r.fps / r.fps_base                  # the scene's own rate: the film's for a model just imported
    fps = float(A.get('fps') or was)
    step = was / fps                          # scene frames a film frame
    a, b = A.get('frames') or [scene.frame_start, scene.frame_end]
    own = clips(was)
    if made:
        # a model's frames are the film's own, 1 the first, and film frame 1 is the scene's frame 0: an importer
        # puts an animation's time 0 there, so frame n shows the model's clips at (n - 1) / fps, as the page's t does
        first, count = (a - 1) * step, int(b) - int(a) + 1
        stage(scene, 0, was)
    elif A.get('seconds'):
        # so many seconds of the scene from its first frame: the film's frames in them, whatever the scene's rate
        first, count = float(scene.frame_start), max(1, round(float(A['seconds']) * fps))
    else:
        first, count = float(a), max(1, round((int(b) - int(a) + 1) / step))   # the scene's frames, inclusive, as seconds of film
    say(count=count)
    muted = silence_file_outputs()
    if muted:
        say(note=f'{muted} File Output node{"s" if muted > 1 else ""} in the scene\'s compositor switched off: this render writes only into its own folder')
    r.use_render_cache = False
    if not scene.camera:
        raise SystemExit('render: the scene has no camera')
    if A.get('size'):
        r.resolution_x, r.resolution_y = A['size']
    r.resolution_percentage = 100
    r.film_transparent = not A.get('opaque')
    shutter = float(A.get('shutter', 360))
    r.use_motion_blur = shutter > 0
    r.motion_blur_shutter = shutter / 360 * step   # in scene frames: the film's shutter is a share of a film frame
    r.motion_blur_position = A.get('position') or 'START'
    samples, seed, device = int(A.get('samples') or 64), int(A.get('seed') or 1), 'CPU'
    if scene.render.engine == 'CYCLES':
        c = scene.cycles
        c.device = 'CPU'
        if A.get('gpu'):   # a GPU Cycles can use: with factory settings none is switched on, and 'GPU' alone renders on the CPU
            prefs = bpy.context.preferences.addons['cycles'].preferences
            for kind in (['METAL'] if sys.platform == 'darwin' else ['OPTIX', 'CUDA', 'HIP', 'ONEAPI']):
                try:
                    prefs.compute_device_type = kind
                except TypeError:
                    continue
                prefs.get_devices()
                if any(d.type == kind for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = d.type == kind
                    c.device, device = 'GPU', kind
                    break
            else:
                say(note='--gpu: Cycles finds no GPU it can use here: rendered on the CPU')
        c.samples, c.use_adaptive_sampling = samples, False
        c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
        if hasattr(c, 'denoising_use_gpu'):   # the denoiser on the CPU, where it repeats
            c.denoising_use_gpu = False
        c.use_animated_seed = False
    else:
        device = 'GPU'
        scene.eevee.taa_render_samples = samples
        scene.eevee.motion_blur_steps = 8
    for name, rgb in (A.get('tint') or {}).items():
        m = bpy.data.materials.get(name)
        p = m and m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if not p:
            raise SystemExit(f'render: no material "{name}" with a Principled BSDF to tint ({", ".join(x.name for x in bpy.data.materials)})')
        lin = [((v / 255) / 12.92 if v / 255 <= 0.04045 else ((v / 255 + 0.055) / 1.055) ** 2.4) for v in rgb] + [1.0]
        p.inputs['Base Color'].default_value = lin
        p.inputs['Emission Color'].default_value = lin
    r.use_persistent_data = True
    im = r.image_settings
    if hasattr(im, 'media_type'):
        im.media_type = 'IMAGE'
    im.file_format, im.color_mode, im.color_depth, im.compression = 'PNG', 'RGBA', '8', 30
    r.use_file_extension = True
    # no date, host or file name written into the PNGs (blender.mjs takes out what Cycles still writes,
    # its render times): the same frame is then the same file, and carries nothing of where it was made
    for name in dir(r):
        if name.startswith('use_stamp'):
            setattr(r, name, False)

    os.makedirs(A['out'], exist_ok=True)
    took, parent = [], os.getppid()
    for k in range(count):
        name = f'{k + 1:04d}.png'
        if A.get('resume') and os.path.exists(os.path.join(A['out'], name)):
            say(frame=k + 1, reused=True)
            continue
        while A.get('hold') and os.path.exists(A['hold']) and os.getppid() == parent:
            time.sleep(0.5)
        if os.getppid() != parent:   # blender.mjs is gone: nobody takes the hold away, nobody names the frames
            raise SystemExit('render: the blender.mjs that started this render is gone: stopping')
        t0 = time.time()
        at = first + k * step                 # this film frame's moment, in scene frames
        whole = int(at // 1)
        scene.frame_set(whole, subframe=round(at - whole, 6))
        if scene.render.engine == 'CYCLES':   # by the frame's own number, so a range rendered alone is the frames of the whole
            scene.cycles.seed = (seed + (int(a) if made else 1) + k) % 2147483647
        # under a name that is not a frame's: blender.mjs checks the file is whole, then gives it its own
        part = os.path.join(A['out'], f'.{k + 1:04d}.part.png')
        r.filepath = part
        bpy.ops.render.render(write_still=True)
        took.append(time.time() - t0)
        say(frame=k + 1, seconds=round(took[-1], 2), file=part, name=name)
    with open(A['report'], 'w', encoding='utf-8') as fh:
        json.dump({'frames': count, 'first': first, 'fps': fps, 'scene_fps': was, 'size': [r.resolution_x, r.resolution_y],
                   'engine': 'CYCLES' if scene.render.engine == 'CYCLES' else 'EEVEE', 'device': device, 'samples': samples, 'seed': seed, 'shutter': shutter,
                   'position': r.motion_blur_position, 'transparent': r.film_transparent, 'clips': own,
                   'view': scene.view_settings.view_transform, 'seconds': [round(x, 2) for x in took],
                   'blender': bpy.app.version_string}, fh)

main()
