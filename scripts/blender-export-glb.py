# SPDX-License-Identifier: Apache-2.0
# Headless Blender glTF 2.0 (.glb) exporter for Character Kit projects.
# Usage: blender --background scene.blend --python scripts/blender-export-glb.py -- --output game/public/vocalrie.glb

import argparse
import os
import sys


def parse_args(argv):
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    parser = argparse.ArgumentParser(
        description="Export a Blender scene to glTF 2.0 Binary (.glb) without Draco compression."
    )
    parser.add_argument(
        "--output",
        default="game/public/vocalrie.glb",
        help="Destination .glb file path",
    )
    parser.add_argument(
        "--selected-only",
        action="store_true",
        help="Export only currently selected objects",
    )
    return parser.parse_args(argv)


def export_glb(output_path, selected_only=False):
    import bpy

    abs_output = os.path.abspath(output_path)
    os.makedirs(os.path.dirname(abs_output), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=abs_output,
        export_format="GLB",
        export_draco_mesh_compression_enable=False,
        export_yup=True,
        export_apply=True,
        use_selection=selected_only,
        export_animations=True,
    )
    return abs_output


def main():
    args = parse_args(sys.argv)
    out = export_glb(args.output, selected_only=args.selected_only)
    print(f"Exported GLB: {out}")


if __name__ == "__main__":
    main()
